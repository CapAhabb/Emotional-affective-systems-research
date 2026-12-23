"""Simulation runner preserving atomic snapshots and full reproducibility metadata."""

from __future__ import annotations

from dataclasses import dataclass, field
import hashlib
import importlib.metadata
import pathlib
import platform
import subprocess
import time
import numpy as np
from numpy.typing import NDArray

from .state import AffectSnapshot, ArchitectureType, EmoState
from .coordinates import BoundaryPolicy, compute_axis_conflict, compute_relative_excursion
from .provenance import ObservationEvent, ProvenancePolicy, evaluate_provenance_gate
from .baselines import BaselineConfig
from .primary_dynamics import PrimaryConfig
from .escalation import EscalationConfig, escalation_dim, update_hybrid_mode
from .integration import IntegrationDiagnostics, IntegrationMethod, integrate_step


@dataclass(frozen=True)
class P8Config:
    """Coordinate-local persistence hysteresis; levels slow cooldown only."""
    enabled: bool = False
    high_mark: NDArray[np.float64] = field(default_factory=lambda: np.full(6, 0.70))
    low_mark: NDArray[np.float64] = field(default_factory=lambda: np.full(6, 0.40))
    high_dwell_time: float = 5.0
    max_level: int = 2

    def __post_init__(self) -> None:
        high = np.asarray(self.high_mark, dtype=np.float64).copy()
        low = np.asarray(self.low_mark, dtype=np.float64).copy()
        if high.shape != (6,) or low.shape != (6,) or not np.all(np.isfinite(high)) or not np.all(np.isfinite(low)):
            raise ValueError("P8 high_mark and low_mark must be finite shape (6,) vectors")
        if np.any(low < 0.0) or np.any(high > 1.0) or np.any(low >= high):
            raise ValueError("P8 thresholds require 0 <= low_mark < high_mark <= 1")
        if not np.isfinite(self.high_dwell_time) or self.high_dwell_time <= 0.0:
            raise ValueError("P8 high_dwell_time must be finite and > 0")
        if self.max_level != 2:
            raise ValueError("P8 v1 max_level is fixed at 2")
        object.__setattr__(self, "high_mark", high)
        object.__setattr__(self, "low_mark", low)


@dataclass(frozen=True)
class SimulationConfig:
    architecture: ArchitectureType = ArchitectureType.A
    primary: PrimaryConfig = field(default_factory=PrimaryConfig)
    baseline: BaselineConfig = field(default_factory=BaselineConfig)
    escalation: EscalationConfig = field(default_factory=EscalationConfig)
    boundary_policy: BoundaryPolicy | None = None
    provenance_policy: ProvenancePolicy = ProvenancePolicy.STRICT_CORROBORATED
    integration_method: IntegrationMethod = IntegrationMethod.RK4
    dt: float = 1.0
    seed: int = 0
    subject_id: str = "subject_0"
    require_coordinate_independence: bool = False
    p8: P8Config = field(default_factory=P8Config)

    def __post_init__(self) -> None:
        if self.boundary_policy is None:
            default_bp = (
                BoundaryPolicy.STRICT_EXACT
                if self.architecture == ArchitectureType.A
                else BoundaryPolicy.CLAMPED_BASELINE
            )
            object.__setattr__(self, "boundary_policy", default_bp)
        if self.require_coordinate_independence:
            if self.architecture != ArchitectureType.B3:
                raise ValueError("coordinate independence requires ArchitectureType.B3")
            if np.any(self.primary.beta_coupling != 0.0):
                raise ValueError("coordinate independence requires primary.beta_coupling == 0")
            if np.any(self.escalation.mode1_coupling != 0.0):
                raise ValueError("coordinate independence requires escalation.mode1_coupling == 0")


@dataclass
class SimulationResult:
    snapshots: list[AffectSnapshot]
    E_hist: NDArray[np.float64]
    B_hist: NDArray[np.float64]
    P_hist: NDArray[np.float64]
    p8_level_hist: NDArray[np.int64]
    mode_hist: NDArray[np.int64]
    t_hist: NDArray[np.float64]
    diagnostics: IntegrationDiagnostics
    wall_time_sec: float
    final_state: EmoState


def get_reproducibility_metadata() -> dict:
    src_dir = pathlib.Path(__file__).resolve().parent
    hasher = hashlib.sha256()
    for p in sorted(src_dir.glob("*.py")):
        hasher.update(p.name.encode())
        hasher.update(p.read_bytes())

    git_commit = "no_git_repo"
    try:
        res = subprocess.run(
            ["git", "rev-parse", "HEAD"],
            cwd=str(src_dir.parent.parent),
            capture_output=True,
            text=True,
            timeout=2,
        )
        if res.returncode == 0:
            git_commit = res.stdout.strip()
    except Exception:
        pass

    deps = {}
    for pkg in ("numpy", "scipy", "hypothesis", "pytest", "SALib", "PyYAML", "matplotlib"):
        try:
            deps[pkg] = importlib.metadata.version(pkg)
        except importlib.metadata.PackageNotFoundError:
            deps[pkg] = "not_installed"

    return {
        "python_version": platform.python_version(),
        "git_commit": git_commit,
        "engine_sha256": hasher.hexdigest()[:16],
        "spec_version": "0.1-audit-aligned",
        "dependencies": deps,
    }


def _make_snapshot(
    subject_id: str,
    arch: ArchitectureType,
    state: EmoState,
    u: NDArray[np.float64],
    boundary_policy: BoundaryPolicy,
    accepted_count: int,
    rejected_count: int,
    clamp_min: float = 0.05,
    clamp_max: float = 0.95,
) -> AffectSnapshot:
    exc = compute_relative_excursion(
        state.E, state.B, policy=boundary_policy,
        clamp_min=clamp_min, clamp_max=clamp_max,
    )
    conflict = compute_axis_conflict(state.E)
    return AffectSnapshot(
        subject_id=subject_id,
        architecture=arch.value,
        t=state.t,
        epoch=state.epoch,
        sequence=state.sequence,
        E=tuple(float(x) for x in state.E),
        B=tuple(float(x) for x in state.B),
        D=tuple(float(x) for x in exc.D),
        R_pos=tuple(float(x) for x in exc.R_pos),
        R_neg=tuple(float(x) for x in exc.R_neg),
        axis_conflict=tuple(float(x) for x in conflict),
        P=tuple(float(x) for x in state.P),
        mode=state.mode,
        p8_level=tuple(int(x) for x in state.p8_level),
        p8_high_dwell_time=tuple(float(x) for x in state.p8_high_dwell_time),
        zero_pos_headroom=tuple(bool(x) for x in exc.zero_pos_headroom),
        zero_neg_headroom=tuple(bool(x) for x in exc.zero_neg_headroom),
        effective_impulse=tuple(float(x) for x in u),
        accepted_evidence_count=accepted_count,
        rejected_uncorroborated_count=rejected_count,
    )


def build_time_grid(duration: float, dt: float, events: list[ObservationEvent], custom_times: list[float] | None = None) -> list[float]:
    if custom_times is not None:
        grid = {0.0, *[float(t) for t in custom_times if 0.0 <= t <= duration], float(duration)}
    else:
        n_steps = max(1, int(np.ceil(duration / dt)))
        grid = {round(min(k * dt, duration), 10) for k in range(n_steps + 1)}
        grid.add(round(duration, 10))
    for ev in events:
        if 0.0 <= ev.t_start <= duration:
            grid.add(round(ev.t_start, 10))
        if 0.0 <= ev.t_end <= duration:
            grid.add(round(ev.t_end, 10))
    return sorted(grid)


def run_simulation(
    initial_state: EmoState,
    events: list[ObservationEvent],
    duration: float,
    cfg: SimulationConfig,
    custom_times: list[float] | None = None,
) -> SimulationResult:
    """Run deterministic simulation over [0, duration] preserving atomic snapshots."""
    t_wall_start = time.perf_counter()
    p_dim = escalation_dim(cfg.architecture)
    if initial_state.P.shape[0] != p_dim:
        P_init = np.zeros(p_dim, dtype=np.float64)
        if initial_state.P.shape[0] == 1:
            P_init[:] = initial_state.P[0]
    else:
        P_init = initial_state.P.copy()

    state = EmoState(
        E=initial_state.E,
        B=initial_state.B,
        t=0.0,
        P=P_init,
        mode=initial_state.mode if cfg.architecture == ArchitectureType.C else 0,
        dwell_on_time=initial_state.dwell_on_time,
        dwell_off_time=initial_state.dwell_off_time,
        baseline_dwell_time=initial_state.baseline_dwell_time,
        p8_level=initial_state.p8_level,
        p8_high_dwell_time=initial_state.p8_high_dwell_time,
        epoch=initial_state.epoch,
        sequence=0,
    )

    times = build_time_grid(duration, cfg.dt, events, custom_times=custom_times)
    diag = IntegrationDiagnostics()

    accepted_count = 0
    rejected_count = 0
    snapshots: list[AffectSnapshot] = [
        _make_snapshot(
            cfg.subject_id, cfg.architecture, state, np.zeros(6), cfg.boundary_policy, 0, 0,
            clamp_min=cfg.baseline.clamp_min, clamp_max=cfg.baseline.clamp_max,
        )
    ]

    E_list = [state.E.copy()]
    B_list = [state.B.copy()]
    P_list = [state.P.copy()]
    p8_level_list = [state.p8_level.copy()]
    m_list = [state.mode]
    t_list = [0.0]

    for idx in range(len(times) - 1):
        t0, t1 = times[idx], times[idx + 1]
        step_dt = t1 - t0
        if step_dt <= 1e-12:
            continue

        # Aggregate active events covering midpoint of [t0, t1]
        t_mid = 0.5 * (t0 + t1)
        u_step = np.zeros(6, dtype=np.float64)
        u_esc_step = np.zeros(6, dtype=np.float64)
        perm_esc = np.zeros(6, dtype=bool)
        perm_base = np.zeros(6, dtype=bool)
        for ev in events:
            if ev.t_start <= t_mid <= ev.t_end and ev.t_end > ev.t_start:
                dec = evaluate_provenance_gate(ev, policy=cfg.provenance_policy)
                if dec.permitted_for_primary:
                    u_step += dec.effective_impulse
                    accepted_count += 1
                else:
                    rejected_count += 1
                if dec.permitted_for_escalation:
                    u_esc_step += dec.effective_impulse
                    perm_esc |= dec.effective_impulse > 0.0
                if dec.permitted_for_baseline:
                    perm_base |= dec.effective_impulse > 0.0

        # Each coordinate's baseline dwell advances only under trusted evidence
        # carrying positive impulse on that coordinate and sustained local displacement.
        disp = np.abs(state.E - state.B)
        dwell_active = perm_base & (disp >= cfg.baseline.min_displacement)
        new_base_dwell = np.where(dwell_active, state.baseline_dwell_time + step_dt, 0.0)

        # P8 discrete hysteresis: high threshold requires continuous dwell; low threshold steps down.
        p8_level_next = state.p8_level.copy()
        p8_dwell_next = state.p8_high_dwell_time.copy()
        if cfg.p8.enabled:
            for i in range(6):
                if state.E[i] >= cfg.p8.high_mark[i]:
                    p8_dwell_next[i] += step_dt
                    while p8_dwell_next[i] >= cfg.p8.high_dwell_time and p8_level_next[i] < cfg.p8.max_level:
                        p8_level_next[i] += 1
                        p8_dwell_next[i] -= cfg.p8.high_dwell_time
                    if p8_level_next[i] >= cfg.p8.max_level:
                        p8_dwell_next[i] = 0.0
                else:
                    p8_dwell_next[i] = 0.0
                if state.E[i] < cfg.p8.low_mark[i] and p8_level_next[i] > 0:
                    p8_level_next[i] -= 1
                    p8_dwell_next[i] = 0.0

        E_next, B_next, P_next = integrate_step(
            state.E, state.B, state.P, step_dt, u_step,
            cfg.architecture, state.mode, perm_esc, perm_base, new_base_dwell,
            cfg.primary, cfg.baseline, cfg.escalation, cfg.boundary_policy,
            cfg.integration_method, diag, u_escalation=u_esc_step, p8_level=(state.p8_level if cfg.p8.enabled else None),
        )

        new_mode = state.mode
        new_dwell_on = state.dwell_on_time
        new_dwell_off = state.dwell_off_time
        if cfg.architecture == ArchitectureType.C:
            new_mode, new_dwell_on, new_dwell_off = update_hybrid_mode(
                state.mode, state.dwell_on_time, state.dwell_off_time,
                float(P_next[0]), step_dt, bool(np.any(perm_esc)), cfg.escalation,
            )

        state = EmoState(
            E=E_next,
            B=B_next,
            t=t1,
            P=P_next,
            mode=new_mode,
            dwell_on_time=new_dwell_on,
            dwell_off_time=new_dwell_off,
            baseline_dwell_time=new_base_dwell,
            p8_level=p8_level_next,
            p8_high_dwell_time=p8_dwell_next,
            epoch=state.epoch + (1 if new_mode != state.mode else 0),
            sequence=state.sequence + 1,
        )
        snapshots.append(
            _make_snapshot(
                cfg.subject_id, cfg.architecture, state, u_step, cfg.boundary_policy,
                accepted_count, rejected_count,
                clamp_min=cfg.baseline.clamp_min, clamp_max=cfg.baseline.clamp_max,
            )
        )
        E_list.append(state.E.copy())
        B_list.append(state.B.copy())
        P_list.append(state.P.copy())
        p8_level_list.append(state.p8_level.copy())
        m_list.append(state.mode)
        t_list.append(t1)

    wall = time.perf_counter() - t_wall_start
    return SimulationResult(
        snapshots=snapshots,
        E_hist=np.vstack(E_list),
        B_hist=np.vstack(B_list),
        P_hist=np.vstack(P_list),
        p8_level_hist=np.vstack(p8_level_list),
        mode_hist=np.array(m_list, dtype=np.int64),
        t_hist=np.array(t_list, dtype=np.float64),
        diagnostics=diag,
        wall_time_sec=wall,
        final_state=state,
    )
