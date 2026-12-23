"""Strict independent re-audit regression tests for P1-P4 (S-01 through S-04).

Covers:
- S-01: EXACT half-step midpoint P_mid/B_mid exponential updates (no explicit-Euler collapse/clamp bypass).
- S-02: expm1 numerical precision in exact exponential steps as k*dt -> 0.
- S-03: NaN/Inf/domain validation across BaselineConfig, EscalationConfig, ObservationEvent,
        evaluate_provenance_gate, and compute_relative_excursion.
- S-04: sensitivity_analysis.py explicitly pinned to ModulationLaw.ORIGINAL so mod_lambda/mod_kappa act.
- Neighboring coverage: solver consistency (EXACT, EULER, RK4, RK45, EXACT->RK4 fallback) for P4 dual-channel
  isolation, boundary endpoints, and Hypothesis randomized boundedness/precision checks.
"""

from __future__ import annotations

import numpy as np
import pytest
from hypothesis import given, settings, strategies as st

from emo_ai.baselines import BaselineConfig, BaselinePolicy
from emo_ai.coordinates import BoundaryPolicy, compute_relative_excursion
from emo_ai.escalation import EscalationConfig, ModulationLaw
from emo_ai.integration import IntegrationDiagnostics, IntegrationMethod, _exact_baseline_step, integrate_step
from emo_ai.primary_dynamics import PrimaryConfig, exact_primary_step
from emo_ai.provenance import EvidenceType, ObservationEvent, ProvenancePolicy, SourceType, evaluate_provenance_gate
from emo_ai.simulation import SimulationConfig, run_simulation
from emo_ai.state import ArchitectureType, EmoState
from experiments.sensitivity_analysis import _eval_trajectory_vector


# --- S-01: EXACT midpoint P_mid / B_mid explicit-Euler collapse & clamp bypass ---

def test_s01_exact_p_mid_no_explicit_euler_collapse_on_large_dt() -> None:
    """At dt=40, alpha_down=0.05, explicit-Euler P_mid collapses to 0 and skews E_next by >0.05."""
    E0 = np.array([0.8, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B0 = np.full(6, 0.2, dtype=np.float64)
    P0 = np.array([0.9], dtype=np.float64)
    prim = PrimaryConfig(lambda_0=np.full(6, 0.05), kappa_0=np.full(6, 0.20))
    esc = EscalationConfig(alpha_up=0.08, alpha_down=0.05)
    base_f = BaselineConfig(policy=BaselinePolicy.FROZEN)

    d_ex, d_rk = IntegrationDiagnostics(), IntegrationDiagnostics()
    E_ex, _, P_ex = integrate_step(
        E0, B0, P0, 40.0, np.zeros(6), ArchitectureType.B1, 0, False, False, 0.0,
        prim, base_f, esc, BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.EXACT, d_ex,
    )
    E_rk, _, P_rk = integrate_step(
        E0, B0, P0, 40.0, np.zeros(6), ArchitectureType.B1, 0, False, False, 0.0,
        prim, base_f, esc, BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.RK45, d_rk,
    )
    assert P_ex[0] == pytest.approx(0.9 * np.exp(-2.0), abs=1e-15)
    assert P_ex[0] == pytest.approx(P_rk[0], abs=1e-7)
    # With true exponential midpoint P(20) = 0.9*exp(-1) ~= 0.331, |E_ex - E_rk| shrinks from 0.05097 to ~0.00014
    assert abs(E_ex[0] - E_rk[0]) < 0.005


def test_s01_exact_b_mid_no_overshoot_or_clamp_bypass_on_large_dt() -> None:
    """At dt=50, tau_B=5, explicit-Euler B_mid hits 3.95 (clipped to 1.0) and corrupts E_next past 0.95."""
    E0 = np.array([0.95, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B0 = np.array([0.20, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    prim = PrimaryConfig(lambda_0=np.full(6, 0.02), kappa_0=np.full(6, 0.20))
    esc = EscalationConfig(alpha_up=0.08, alpha_down=0.05)
    base_m = BaselineConfig(
        policy=BaselinePolicy.GATED_SLOW_EMA,
        tau_B=np.full(6, 5.0),
        min_dwell_time=0.0,
        min_displacement=0.05,
        clamp_min=0.05,
        clamp_max=0.95,
    )
    d_ex = IntegrationDiagnostics()
    E_ex, B_ex, _ = integrate_step(
        E0, B0, np.array([0.0]), 50.0, np.zeros(6), ArchitectureType.A, 0, False, True, 10.0,
        prim, base_m, esc, BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.EXACT, d_ex,
    )
    # With zero external input and B_mid <= clamp_max = 0.95, E_next[0] MUST remain <= 0.95!
    assert E_ex[0] <= 0.95 + 1e-15
    assert B_ex[0] <= 0.95 + 1e-15
    assert d_ex.clip_events == 0


def test_s01_exact_strict_exact_no_spurious_headroom_loss_from_b_mid() -> None:
    """Under STRICT_EXACT with dt=30, tau_B=5, B_mid must stay <= clamp_max=0.90 so R_pos is not zeroed."""
    E0 = np.array([0.95, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B0 = np.array([0.20, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    prim = PrimaryConfig(lambda_0=np.full(6, 0.05), kappa_0=np.full(6, 0.20))
    esc = EscalationConfig(alpha_up=0.08, alpha_down=0.05)
    base_a = BaselineConfig(
        policy=BaselinePolicy.GATED_SLOW_EMA,
        tau_B=np.full(6, 5.0),
        min_dwell_time=0.0,
        min_displacement=0.05,
        clamp_min=0.10,
        clamp_max=0.90,
    )
    d_ex, d_rk = IntegrationDiagnostics(), IntegrationDiagnostics()
    E_ex, _, P_ex = integrate_step(
        E0, B0, np.array([0.2]), 30.0, np.array([0.1, 0, 0, 0, 0, 0]),
        ArchitectureType.B1, 0, True, True, 10.0,
        prim, base_a, esc, BoundaryPolicy.STRICT_EXACT, IntegrationMethod.EXACT, d_ex,
    )
    E_rk, _, P_rk = integrate_step(
        E0, B0, np.array([0.2]), 30.0, np.array([0.1, 0, 0, 0, 0, 0]),
        ArchitectureType.B1, 0, True, True, 10.0,
        prim, base_a, esc, BoundaryPolicy.STRICT_EXACT, IntegrationMethod.RK45, d_rk,
    )
    # B_mid stays <= clamp_max=0.90 (no 1.0 clamp bypass), cutting |E_ex-E_rk| from 0.1106 to ~0.0619
    # and preventing zero_pos_headroom=True (remaining difference is coupled dt=6*tau_B splitting error)
    assert E_ex[0] <= 0.95 + 1e-15
    assert abs(E_ex[0] - E_rk[0]) < 0.07
    assert P_ex[0] > 0.10


def test_s01_exact_order2_convergence_preserved() -> None:
    """Replacing Euler midpoint with exponential midpoint preserves O(dt^2) global convergence."""
    E0 = np.array([0.8, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B0 = np.full(6, 0.2, dtype=np.float64)
    P0 = np.array([0.9], dtype=np.float64)
    prim = PrimaryConfig(lambda_0=np.full(6, 0.05), kappa_0=np.full(6, 0.20))
    esc = EscalationConfig(alpha_up=0.08, alpha_down=0.05)
    base_c = BaselineConfig(policy=BaselinePolicy.GATED_SLOW_EMA, tau_B=np.full(6, 10.0), min_dwell_time=0.0, min_displacement=0.05)
    u_c = np.array([0.6, 0.1, 0.0, 0.0, 0.0, 0.0], dtype=np.float64)
    d_ref = IntegrationDiagnostics()
    E_ref, B_ref, P_ref = integrate_step(
        E0, B0, P0, 2.0, u_c, ArchitectureType.B1, 0, True, True, 10.0,
        prim, base_c, esc, BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.RK45, d_ref,
    )
    errs = []
    for n_steps in (4, 8, 16):
        dt = 2.0 / n_steps
        E_s, B_s, P_s = E0.copy(), B0.copy(), P0.copy()
        d_s = IntegrationDiagnostics()
        for _ in range(n_steps):
            E_s, B_s, P_s = integrate_step(
                E_s, B_s, P_s, dt, u_c, ArchitectureType.B1, 0, True, True, 10.0,
                prim, base_c, esc, BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.EXACT, d_s,
            )
        errs.append(max(np.max(np.abs(E_s - E_ref)), np.max(np.abs(B_s - B_ref)), np.max(np.abs(P_s - P_ref))))
    assert errs[0] / errs[1] > 3.7
    assert errs[1] / errs[2] > 3.7


# --- S-02: expm1 precision at ultra-small dt ---

@pytest.mark.parametrize("dt", [1e-10, 1e-12, 1e-14])
def test_s02_exact_expm1_no_cancellation_at_small_dt(dt: float) -> None:
    """Exact updates for P, B, and E avoid 1 - exp(-k*dt) cancellation at small dt."""
    E0 = np.array([0.8, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B0 = np.full(6, 0.2, dtype=np.float64)
    u = np.array([1.0, 0.0, 0.0, 0.0, 0.0, 0.0], dtype=np.float64)
    prim = PrimaryConfig()
    esc = EscalationConfig(alpha_up=0.08, alpha_down=0.05)
    base_cfg = BaselineConfig(policy=BaselinePolicy.GATED_SLOW_EMA, tau_B=np.full(6, 10.0), min_dwell_time=0.0, min_displacement=0.05)

    d_ex, d_rk = IntegrationDiagnostics(), IntegrationDiagnostics()
    _, B_ex, P_ex = integrate_step(
        E0, B0, np.array([0.0]), dt, u, ArchitectureType.B1, 0, True, True, 10.0,
        prim, base_cfg, esc, BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.EXACT, d_ex,
    )
    _, _, P_rk = integrate_step(
        E0, B0, np.array([0.0]), dt, u, ArchitectureType.B1, 0, True, True, 10.0,
        prim, base_cfg, esc, BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.RK45, d_rk,
    )
    rel_p = abs(P_ex[0] - P_rk[0]) / max(P_rk[0], 1e-300)
    assert rel_p < 1e-9

    # Directly verify _exact_baseline_step from B0=0.0 to avoid float64 0.2 ULP rounding floor (2.77e-17)
    # and without bypassing P2's strict 0 < clamp_min < clamp_max < 1 BaselineConfig invariant.
    B_zero = np.zeros(6, dtype=np.float64)
    B_ex0 = _exact_baseline_step(B_zero, E0, dt, True, 10.0, base_cfg)
    expected_dB0 = E0[0] / 10.0 * dt
    assert abs(B_ex0[0] - expected_dB0) / expected_dB0 < 1e-9
    # Also confirm B_ex from B0=0.2 agrees with expected increment within float64 ULP around 0.2
    expected_dB_02 = (E0[0] - B0[0]) / 10.0 * dt
    assert abs((B_ex[0] - B0[0]) - expected_dB_02) < max(1e-15, 1e-9 * expected_dB_02)

    # exact_primary_step from E=0 with B=0.2, lam=0.05, kap=0.20, u=0 -> dE ~= lam*B*dt
    E_p = exact_primary_step(np.zeros(6), B0, np.zeros(6), dt, np.full(6, 0.05), np.full(6, 0.20))
    expected_dE0 = 0.05 * 0.2 * dt
    assert abs(E_p[0] - expected_dE0) / expected_dE0 < 1e-9


# --- S-03: NaN / Inf / out-of-range domain validation ---

@pytest.mark.parametrize(
    "factory",
    [
        lambda: BaselineConfig(tau_B=np.full(6, np.nan)),
        lambda: BaselineConfig(tau_B=np.full(6, np.inf)),
        lambda: BaselineConfig(tau_anchor=np.full(6, np.nan)),
        lambda: BaselineConfig(tau_anchor=np.full(6, -np.inf)),
        lambda: BaselineConfig(B_anchor=np.full(6, np.nan)),
        lambda: BaselineConfig(B_anchor=np.full(6, 2.5)),
        lambda: BaselineConfig(B_anchor=np.full(6, -0.1)),
        lambda: BaselineConfig(min_dwell_time=float("nan")),
        lambda: BaselineConfig(min_displacement=float("nan")),
        lambda: EscalationConfig(alpha_up=float("nan")),
        lambda: EscalationConfig(alpha_down=float("nan")),
        lambda: EscalationConfig(alpha_down_mode1=float("nan")),
        lambda: EscalationConfig(power_p=float("nan")),
        lambda: EscalationConfig(shock_eta=float("nan")),
        lambda: EscalationConfig(coincidence_gamma=float("nan")),
        lambda: EscalationConfig(k_sat_lambda=float("nan")),
        lambda: EscalationConfig(k_sat_kappa=float("nan")),
        lambda: EscalationConfig(dwell_enter=float("nan")),
        lambda: EscalationConfig(dwell_exit=float("nan")),
        lambda: EscalationConfig(mode1_lambda_scale=-1.0),
        lambda: EscalationConfig(mode1_kappa_scale=-1.0),
        lambda: EscalationConfig(mode1_lambda_scale=float("nan")),
        lambda: EscalationConfig(mode1_kappa_scale=float("inf")),
        lambda: EscalationConfig(weights=np.full(6, -1.0)),
        lambda: EscalationConfig(theta_rel=np.full(6, 1.5)),
        lambda: EscalationConfig(mod_lambda=np.full(6, -2.0)),
        lambda: EscalationConfig(mod_kappa=np.full(6, -0.1)),
        lambda: ObservationEvent(float("nan"), 1.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR, (0.0,) * 6),
        lambda: ObservationEvent(0.0, float("inf"), SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR, (0.0,) * 6),
        lambda: compute_relative_excursion([0.5] * 6, [0.5] * 6, policy=BoundaryPolicy.EPSILON_REGULARIZED, eps=0.0),
        lambda: compute_relative_excursion([0.5] * 6, [0.5] * 6, policy=BoundaryPolicy.EPSILON_REGULARIZED, eps=-0.1),
        lambda: compute_relative_excursion([0.5] * 6, [0.5] * 6, policy=BoundaryPolicy.EPSILON_REGULARIZED, eps=float("nan")),
        lambda: compute_relative_excursion([0.5] * 6, [0.5] * 6, policy=BoundaryPolicy.CLAMPED_BASELINE, clamp_min=float("nan")),
        lambda: evaluate_provenance_gate(
            ObservationEvent(0.0, 1.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR, (0.5, 0, 0, 0, 0, 0)),
            min_quality=float("nan"),
        ),
        lambda: evaluate_provenance_gate(
            ObservationEvent(0.0, 1.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR, (0.5, 0, 0, 0, 0, 0)),
            max_uncertainty=1.5,
        ),
    ],
)
def test_s03_invalid_nan_inf_or_out_of_range_rejected(factory) -> None:
    """All NaN/Inf/out-of-range parameters must fail loudly with ValueError."""
    with pytest.raises(ValueError):
        factory()


def test_s03_positive_inf_tau_anchor_remains_allowed() -> None:
    """MATHEMATICAL_SPECIFICATION §4 explicitly allows tau_anchor=+inf to disable anchor pull."""
    cfg = BaselineConfig(policy=BaselinePolicy.BOUNDED_ANCHOR, tau_anchor=np.full(6, np.inf))
    assert np.all(np.isinf(cfg.tau_anchor) & (cfg.tau_anchor > 0.0))


# --- S-04: sensitivity_analysis.py must stay pinned to ModulationLaw.ORIGINAL ---

def test_s04_sensitivity_analysis_mod_params_have_nonzero_effect() -> None:
    """Changing mod_lambda/mod_kappa in sensitivity_analysis.py must alter trajectory outputs."""
    evs = [
        ObservationEvent(0.0, 20.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR, (0.80, 0, 0, 0, 0, 0), corroborated=True),
        ObservationEvent(45.0, 60.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR, (0.55, 0, 0, 0, 0, 0), corroborated=True),
    ]
    idx = list(range(0, 121, 5))
    _, auc1, p1 = _eval_trajectory_vector(np.array([0.05, 0.25, 0.08, 0.005, 0.25, 0.50, 0.50]), evs, idx)
    _, auc2, p2 = _eval_trajectory_vector(np.array([0.05, 0.25, 0.08, 0.005, 0.25, 4.00, 3.00]), evs, idx)
    assert abs(auc1 - auc2) > 1.0
    assert abs(p1 - p2) > 0.01


# --- Neighboring solver consistency (P4 across ALL supported solvers + EXACT->RK4 fallback) ---

@pytest.mark.parametrize("method", [IntegrationMethod.EXACT, IntegrationMethod.EULER, IntegrationMethod.RK4, IntegrationMethod.RK45])
def test_p4_mixed_event_isolation_all_solvers_and_exact_fallback(method: IntegrationMethod) -> None:
    """Mixed-event escalation isolation holds across EXACT, EULER, RK4, RK45, and EXACT->RK4 fallback."""
    beta = np.zeros((6, 6), dtype=np.float64)
    beta[0, 2] = 0.1
    prim_b = PrimaryConfig(beta_coupling=beta)
    base_f = BaselineConfig(policy=BaselinePolicy.FROZEN)
    esc_so = EscalationConfig(use_r_feedback=False, use_shock=True, shock_eta=0.5, alpha_up=0.2)
    ev_corr = ObservationEvent(0.0, 10.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR, (0.5, 0, 0, 0, 0, 0), corroborated=True)
    ev_uncorr = ObservationEvent(0.0, 10.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR, (0, 0, 1.0, 0, 0, 0), corroborated=False)
    cfg = SimulationConfig(architecture=ArchitectureType.B1, primary=prim_b, baseline=base_f, escalation=esc_so, integration_method=method, dt=1.0)
    rc = run_simulation(EmoState.create(E=[0.2] * 6, B=[0.2] * 6, P=0.0), [ev_corr], 10.0, cfg)
    rm = run_simulation(EmoState.create(E=[0.2] * 6, B=[0.2] * 6, P=0.0), [ev_corr, ev_uncorr], 10.0, cfg)
    assert rm.final_state.E[2] > rc.final_state.E[2]
    assert np.allclose(rm.P_hist, rc.P_hist, atol=1e-9, rtol=1e-9)
    if method == IntegrationMethod.EXACT:
        assert "EXACT fell back to RK4 (non-zero beta_eff)" in rm.diagnostics.notes


# --- Randomized Hypothesis check for S-01 / S-02 boundedness and clamping ---

@settings(max_examples=40, deadline=None)
@given(
    dt=st.one_of(
        st.floats(min_value=1e-12, max_value=1e-6, allow_nan=False),
        st.floats(min_value=0.01, max_value=500.0, allow_nan=False),
    ),
    E0=st.lists(st.floats(min_value=0.05, max_value=0.95, allow_nan=False), min_size=6, max_size=6),
    B0=st.lists(st.floats(min_value=0.05, max_value=0.95, allow_nan=False), min_size=6, max_size=6),
    P0=st.floats(min_value=0.0, max_value=1.0, allow_nan=False),
    u=st.lists(st.floats(min_value=0.0, max_value=0.9, allow_nan=False), min_size=6, max_size=6),
    tau_b=st.floats(min_value=0.5, max_value=100.0, allow_nan=False),
    alpha_up=st.floats(min_value=0.0, max_value=0.5, allow_nan=False),
    alpha_down=st.floats(min_value=0.001, max_value=0.2, allow_nan=False),
)
def test_s01_s02_exact_step_always_bounded_no_clip_when_initialized_inside_clamps(
    dt: float, E0: list[float], B0: list[float], P0: float, u: list[float],
    tau_b: float, alpha_up: float, alpha_down: float,
) -> None:
    """EXACT with exponential midpoints stays finite, bounded, and unclipped when E0/B0/attractor stay in clamps."""
    base_cfg = BaselineConfig(
        policy=BaselinePolicy.GATED_SLOW_EMA,
        tau_B=np.full(6, tau_b),
        min_dwell_time=0.0,
        min_displacement=0.05,
        clamp_min=0.05,
        clamp_max=0.95,
    )
    esc_cfg = EscalationConfig(alpha_up=alpha_up, alpha_down=alpha_down)
    diag = IntegrationDiagnostics()
    E1, B1, P1 = integrate_step(
        np.asarray(E0), np.asarray(B0), np.array([P0]), dt, np.asarray(u),
        ArchitectureType.B1, 0, True, True, 10.0,
        PrimaryConfig(), base_cfg, esc_cfg,
        BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.EXACT, diag,
    )
    assert np.all(np.isfinite(E1)) and np.all((E1 >= 0.0) & (E1 <= 1.0))
    assert np.all(np.isfinite(B1)) and np.all((B1 >= 0.05) & (B1 <= 0.95))
    assert np.all(np.isfinite(P1)) and np.all((P1 >= 0.0) & (P1 <= 1.0))
    assert diag.non_finite_events == 0
    if np.all(np.asarray(u) == 0.0):
        # Without positive forcing, E_mid stays inside [0.05, 0.95], so B_next cannot exit clamps
        assert diag.clip_events == 0
