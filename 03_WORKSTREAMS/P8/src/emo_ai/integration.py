"""Controlled numerical integration methods (Euler, RK4, RK45, Exact/Split) with failure logging."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
import numpy as np
from numpy.typing import NDArray
from scipy.integrate import solve_ivp

from .state import AXIS_PAIRS, ArchitectureType
from .coordinates import BoundaryPolicy, compute_relative_excursion
from .baselines import BaselineConfig, BaselinePolicy, compute_baseline_derivative
from .primary_dynamics import PrimaryConfig, exact_primary_step, primary_derivative
from .escalation import (
    EscalationConfig,
    _subset_drive,
    compute_escalation_derivative,
    compute_modulated_primary_params,
)


class IntegrationMethod(str, Enum):
    EXACT = "exact"   # Analytical exponential for A (beta==0); frozen-coefficient split exponential for B1/B2/B3/C
    EULER = "euler"
    RK4 = "rk4"
    RK45 = "rk45"


@dataclass
class IntegrationDiagnostics:
    clip_events: int = 0
    non_finite_events: int = 0
    solver_failures: int = 0
    notes: list[str] = field(default_factory=list)


def _exact_escalation_step(
    P: NDArray[np.float64],
    R_pos: NDArray[np.float64],
    u_esc: NDArray[np.float64],
    dt: float,
    arch: ArchitectureType,
    mode: int,
    permitted_esc: bool | NDArray[np.bool_],
    esc_cfg: EscalationConfig,
) -> NDArray[np.float64]:
    """Closed-form solution to dP/dt = alpha_up*F*(1-P) - alpha_down*P with frozen (R_pos, u_esc)."""
    if arch == ArchitectureType.A:
        return P.copy()

    alpha_down = esc_cfg.alpha_down_mode1 if (arch == ArchitectureType.C and mode == 1) else esc_cfg.alpha_down
    if arch in (ArchitectureType.B1, ArchitectureType.C):
        subsets: tuple[tuple[int, ...], ...] = ((0, 1, 2, 3, 4, 5),)
    elif arch == ArchitectureType.B2:
        subsets = AXIS_PAIRS
    elif arch == ArchitectureType.B3:
        subsets = ((0,), (1,), (2,), (3,), (4,), (5,))
    else:
        raise ValueError(f"Unsupported architecture {arch}")

    P_next = np.empty_like(P, dtype=np.float64)
    permission = np.asarray(permitted_esc, dtype=bool)
    if permission.ndim == 0:
        permission = np.full(6, bool(permission), dtype=bool)
    if permission.shape != (6,):
        raise ValueError("permitted_esc must be scalar or coordinate-local shape (6,)")
    for k, indices in enumerate(subsets):
        allowed = tuple(i for i in indices if permission[i])
        drive = _subset_drive(allowed, R_pos, u_esc, esc_cfg) if allowed else 0.0
        k_p = esc_cfg.alpha_up * drive + alpha_down
        p_star = (esc_cfg.alpha_up * drive) / k_p
        P_next[k] = P[k] + (p_star - P[k]) * (-np.expm1(-k_p * dt))
    return P_next


def _exact_baseline_step(
    B_start: NDArray[np.float64],
    E_mid: NDArray[np.float64],
    dt: float,
    permitted_base: bool | NDArray[np.bool_],
    base_dwell: float | NDArray[np.float64],
    base_cfg: BaselineConfig,
) -> NDArray[np.float64]:
    """Closed-form solution to dB_i/dt with frozen E_mid and step-start B displacement gate."""
    if base_cfg.policy == BaselinePolicy.FROZEN:
        return B_start.copy()

    disp_start = np.abs(E_mid - B_start)
    permission = np.asarray(permitted_base, dtype=bool)
    if permission.ndim == 0:
        permission = np.full(6, bool(permission), dtype=bool)
    dwell = np.asarray(base_dwell, dtype=np.float64)
    if dwell.ndim == 0:
        dwell = np.full(6, float(dwell), dtype=np.float64)
    if permission.shape != (6,) or dwell.shape != (6,):
        raise ValueError("baseline permission and dwell must be scalar or coordinate-local shape (6,)")
    B_next = np.empty(6, dtype=np.float64)
    for i in range(6):
        g_i = 1.0 if (permission[i] and dwell[i] >= base_cfg.min_dwell_time and disp_start[i] >= base_cfg.min_displacement) else 0.0
        a_i = (1.0 / base_cfg.tau_anchor[i]) if base_cfg.policy == BaselinePolicy.BOUNDED_ANCHOR else 0.0
        k_b = (g_i / base_cfg.tau_B[i]) + a_i
        if k_b == 0.0:
            B_next[i] = B_start[i]
        else:
            b_star = ((g_i / base_cfg.tau_B[i]) * E_mid[i] + a_i * base_cfg.B_anchor[i]) / k_b
            B_next[i] = B_start[i] + (b_star - B_start[i]) * (-np.expm1(-k_b * dt))
    return B_next


def _rhs(
    E: NDArray[np.float64],
    B: NDArray[np.float64],
    P: NDArray[np.float64],
    u: NDArray[np.float64],
    arch: ArchitectureType,
    mode: int,
    permitted_esc: bool | NDArray[np.bool_],
    permitted_base: bool | NDArray[np.bool_],
    base_dwell: float | NDArray[np.float64],
    primary_cfg: PrimaryConfig,
    base_cfg: BaselineConfig,
    esc_cfg: EscalationConfig,
    boundary_policy: BoundaryPolicy,
    u_escalation: NDArray[np.float64] | None = None,
    p8_level: NDArray[np.int64] | None = None,
) -> tuple[NDArray[np.float64], NDArray[np.float64], NDArray[np.float64]]:
    E_safe = np.clip(E, 0.0, 1.0)
    B_safe = np.clip(B, 0.0, 1.0)
    P_safe = np.clip(P, 0.0, 1.0)
    u_esc = u if u_escalation is None else u_escalation

    exc = compute_relative_excursion(
        E_safe, B_safe, policy=boundary_policy,
        clamp_min=base_cfg.clamp_min, clamp_max=base_cfg.clamp_max,
    )
    lam, kap, b_override, beta_eff = compute_modulated_primary_params(
        primary_cfg, B_safe, P_safe, arch, mode, esc_cfg
    )
    if p8_level is not None:
        levels = np.asarray(p8_level, dtype=np.int64)
        if levels.shape != (6,) or np.any(levels < 0) or np.any(levels > 2):
            raise ValueError("p8_level must be shape (6,) with values in {0, 1, 2}")
        # Apply persistence only to coordinates without active supporting primary input.
        lam = lam * np.where(u <= 0.0, np.power(0.5, levels), 1.0)
    dE = primary_derivative(E_safe, B_safe, u, lam, kap, beta_coupling=beta_eff, B_eff_override=b_override)
    dB = compute_baseline_derivative(E_safe, B_safe, permitted_base, base_dwell, base_cfg)
    dP = compute_escalation_derivative(P_safe, exc.R_pos, u_esc, arch, mode, permitted_esc, esc_cfg)
    return dE, dB, dP


def integrate_step(
    E: NDArray[np.float64],
    B: NDArray[np.float64],
    P: NDArray[np.float64],
    dt: float,
    u: NDArray[np.float64],
    arch: ArchitectureType,
    mode: int,
    permitted_esc: bool | NDArray[np.bool_],
    permitted_base: bool | NDArray[np.bool_],
    base_dwell: float | NDArray[np.float64],
    primary_cfg: PrimaryConfig,
    base_cfg: BaselineConfig,
    esc_cfg: EscalationConfig,
    boundary_policy: BoundaryPolicy,
    method: IntegrationMethod,
    diag: IntegrationDiagnostics,
    u_escalation: NDArray[np.float64] | None = None,
    p8_level: NDArray[np.int64] | None = None,
) -> tuple[NDArray[np.float64], NDArray[np.float64], NDArray[np.float64]]:
    """Advance (E, B, P) by dt under constant (u, u_escalation, mode, permissions) over this step."""
    if not np.isfinite(dt) or dt < 0.0:
        raise ValueError(f"dt must be finite and >= 0.0, got {dt}")
    if dt == 0.0:
        return E.copy(), B.copy(), P.copy()

    def _validate_u(vec: object, label: str) -> NDArray[np.float64]:
        if np.iscomplexobj(vec):
            raise ValueError(f"{label} must be real-valued with shape (6,), got dtype {np.asarray(vec).dtype}")
        try:
            arr = np.asarray(vec, dtype=np.float64)
        except (TypeError, ValueError) as exc:
            raise ValueError(f"{label} must be a real numeric vector of shape (6,), got {type(vec).__name__}") from exc
        if arr.shape != (6,):
            raise ValueError(f"{label} must have shape (6,), got {arr.shape}")
        if not np.all(np.isfinite(arr)):
            diag.non_finite_events += 1
            raise FloatingPointError(f"Non-finite input vector {label} encountered under {method.value}: {arr}")
        return arr

    u_arr = _validate_u(u, "u")
    u_esc_arr = u_arr if u_escalation is None else _validate_u(u_escalation, "u_escalation")
    esc_permission = np.asarray(permitted_esc, dtype=bool)
    if esc_permission.ndim == 0:
        if arch == ArchitectureType.B3:
            raise ValueError("B3 permitted_esc must be a coordinate-local shape (6,) mask")
        esc_permission = np.full(6, bool(esc_permission), dtype=bool)
    if esc_permission.shape != (6,):
        raise ValueError("permitted_esc must be scalar or coordinate-local shape (6,)")
    base_permission = np.asarray(permitted_base, dtype=bool)
    if base_permission.ndim == 0:
        if arch == ArchitectureType.B3:
            raise ValueError("B3 permitted_base must be a coordinate-local shape (6,) mask")
        base_permission = np.full(6, bool(base_permission), dtype=bool)
    base_dwell_vec = np.asarray(base_dwell, dtype=np.float64)
    if base_dwell_vec.ndim == 0:
        base_dwell_vec = np.full(6, float(base_dwell_vec), dtype=np.float64)
    if base_permission.shape != (6,) or base_dwell_vec.shape != (6,):
        raise ValueError("baseline permission and dwell must be scalar or coordinate-local shape (6,)")

    p_dim = P.shape[0]

    if method == IntegrationMethod.EXACT:
        # Exact analytical step for uncoupled E when beta == 0; frozen-coefficient exponential split for P & B
        b_low = base_cfg.clamp_min if base_cfg.policy != BaselinePolicy.FROZEN else 0.0
        b_high = base_cfg.clamp_max if base_cfg.policy != BaselinePolicy.FROZEN else 1.0
        E_safe0 = np.clip(E, 0.0, 1.0)
        B_safe0 = np.clip(B, 0.0, 1.0)
        P_safe0 = np.clip(P, 0.0, 1.0)
        exc0 = compute_relative_excursion(
            E_safe0, B_safe0, policy=boundary_policy,
            clamp_min=base_cfg.clamp_min, clamp_max=base_cfg.clamp_max,
        )
        # Half-step closed-form exponentials prevent explicit-Euler P_mid/B_mid collapse or clamp bypass on large dt
        P_mid = np.clip(
            _exact_escalation_step(P_safe0, exc0.R_pos, u_esc_arr, 0.5 * dt, arch, mode, esc_permission, esc_cfg),
            0.0, 1.0,
        )
        B_mid = np.clip(
            _exact_baseline_step(B_safe0, E_safe0, 0.5 * dt, base_permission, base_dwell_vec, base_cfg),
            b_low, b_high,
        )
        lam, kap, b_override, beta_eff = compute_modulated_primary_params(
            primary_cfg, B_mid, P_mid, arch, mode, esc_cfg
        )
        if p8_level is not None:
            levels = np.asarray(p8_level, dtype=np.int64)
            if levels.shape != (6,) or np.any(levels < 0) or np.any(levels > 2):
                raise ValueError("p8_level must be shape (6,) with values in {0, 1, 2}")
            lam = lam * np.where(u_arr <= 0.0, np.power(0.5, levels), 1.0)
        if np.any(beta_eff != 0.0):
            # Coupled primary matrix -> fall back cleanly to RK4 and log note once
            fallback_note = "EXACT fell back to RK4 (non-zero beta_eff)"
            if fallback_note not in diag.notes:
                diag.notes.append(fallback_note)
            return integrate_step(
                E, B, P, dt, u_arr, arch, mode, esc_permission, base_permission, base_dwell_vec,
                primary_cfg, base_cfg, esc_cfg, boundary_policy, IntegrationMethod.RK4, diag,
                u_escalation=u_esc_arr, p8_level=p8_level,
            )
        E_next = exact_primary_step(E, B_mid, u_arr, dt, lam, kap, B_eff_override=b_override)
        # Closed-form frozen-coefficient exponential updates for P & B (holding E_mid, R_pos, u_esc_arr fixed).
        # NOTE: Not an exact solution to the continuously coupled nonlinear ODE when coefficients vary within dt.
        # Displacement gate uses step-start B so a provisional midpoint B_mid cannot close its own gate on large dt.
        E_mid = 0.5 * (E + E_next)
        exc_mid = compute_relative_excursion(
            E_mid, B_mid, policy=boundary_policy,
            clamp_min=base_cfg.clamp_min, clamp_max=base_cfg.clamp_max,
        )
        P_next = _exact_escalation_step(P, exc_mid.R_pos, u_esc_arr, dt, arch, mode, esc_permission, esc_cfg)
        B_next = _exact_baseline_step(B, E_mid, dt, base_permission, base_dwell_vec, base_cfg)

    elif method == IntegrationMethod.EULER:
        dE, dB, dP = _rhs(
            E, B, P, u_arr, arch, mode, esc_permission, base_permission, base_dwell_vec,
            primary_cfg, base_cfg, esc_cfg, boundary_policy, u_escalation=u_esc_arr, p8_level=p8_level,
        )
        E_next = E + dt * dE
        B_next = B + dt * dB
        P_next = P + dt * dP

    elif method == IntegrationMethod.RK4:
        k1E, k1B, k1P = _rhs(
            E, B, P, u_arr, arch, mode, esc_permission, base_permission, base_dwell_vec,
            primary_cfg, base_cfg, esc_cfg, boundary_policy, u_escalation=u_esc_arr, p8_level=p8_level,
        )
        k2E, k2B, k2P = _rhs(
            E + 0.5 * dt * k1E, B + 0.5 * dt * k1B, P + 0.5 * dt * k1P,
            u_arr, arch, mode, esc_permission, base_permission, base_dwell_vec,
            primary_cfg, base_cfg, esc_cfg, boundary_policy, u_escalation=u_esc_arr, p8_level=p8_level,
        )
        k3E, k3B, k3P = _rhs(
            E + 0.5 * dt * k2E, B + 0.5 * dt * k2B, P + 0.5 * dt * k2P,
            u_arr, arch, mode, esc_permission, base_permission, base_dwell_vec,
            primary_cfg, base_cfg, esc_cfg, boundary_policy, u_escalation=u_esc_arr, p8_level=p8_level,
        )
        k4E, k4B, k4P = _rhs(
            E + dt * k3E, B + dt * k3B, P + dt * k3P,
            u_arr, arch, mode, esc_permission, base_permission, base_dwell_vec,
            primary_cfg, base_cfg, esc_cfg, boundary_policy, u_escalation=u_esc_arr, p8_level=p8_level,
        )
        E_next = E + (dt / 6.0) * (k1E + 2.0 * k2E + 2.0 * k3E + k4E)
        B_next = B + (dt / 6.0) * (k1B + 2.0 * k2B + 2.0 * k3B + k4B)
        P_next = P + (dt / 6.0) * (k1P + 2.0 * k2P + 2.0 * k3P + k4P)

    elif method == IntegrationMethod.RK45:
        y0 = np.concatenate([E, B, P])

        def ivp_fun(_t_local: float, y: NDArray[np.float64]) -> NDArray[np.float64]:
            dE, dB, dP = _rhs(
                y[:6], y[6:12], y[12:12 + p_dim], u_arr, arch, mode,
                esc_permission, base_permission, base_dwell_vec,
                primary_cfg, base_cfg, esc_cfg, boundary_policy, u_escalation=u_esc_arr, p8_level=p8_level,
            )
            return np.concatenate([dE, dB, dP])

        sol = solve_ivp(ivp_fun, (0.0, dt), y0, method="RK45", rtol=1e-8, atol=1e-10)
        if not sol.success:
            diag.solver_failures += 1
            diag.notes.append(f"RK45 failed at dt={dt}: {sol.message}")
            raise RuntimeError(f"RK45 integration failed: {sol.message}")
        y1 = sol.y[:, -1]
        E_next, B_next, P_next = y1[:6], y1[6:12], y1[12:12 + p_dim]
    else:
        raise ValueError(f"Unknown integration method {method}")

    for arr in (E_next, B_next, P_next):
        if not np.all(np.isfinite(arr)):
            diag.non_finite_events += 1
            raise FloatingPointError(f"Non-finite state encountered under {method.value}: {arr}")

    # Track domain boundary clips and adaptive baseline hard clamps explicitly
    b_low = base_cfg.clamp_min if base_cfg.policy != BaselinePolicy.FROZEN else 0.0
    b_high = base_cfg.clamp_max if base_cfg.policy != BaselinePolicy.FROZEN else 1.0
    if (
        np.any(E_next < -1e-12)
        or np.any(E_next > 1.0 + 1e-12)
        or np.any(B_next < b_low - 1e-12)
        or np.any(B_next > b_high + 1e-12)
        or np.any(P_next < -1e-12)
        or np.any(P_next > 1.0 + 1e-12)
    ):
        diag.clip_events += 1
        diag.notes.append(
            f"Overshoot clipped under {method.value} (dt={dt}, clamp=[{b_low:.4f}, {b_high:.4f}]): "
            f"max_E={np.max(E_next):.6f}, min_E={np.min(E_next):.6f}, "
            f"max_B={np.max(B_next):.6f}, min_B={np.min(B_next):.6f}, "
            f"max_P={np.max(P_next):.6f}, min_P={np.min(P_next):.6f}"
        )

    return np.clip(E_next, 0.0, 1.0), np.clip(B_next, b_low, b_high), np.clip(P_next, 0.0, 1.0)
