"""Read-only adapter wrapping the authoritative local Emo-AI engine.

This adapter never modifies the underlying Emo-AI engine mathematics and never
fabricates unimplemented capabilities (such as P8 persistence when absent).
A future accepted engine can be connected via EMO_AI_ENGINE_ROOT without
changing the wrapper API or frontend interface.
"""

from __future__ import annotations

from dataclasses import asdict
import math
import os
import pathlib
import sys
from typing import Any
import uuid

import numpy as np


class EngineAdapterError(ValueError):
    """Structured error raised on invalid wrapper inputs or engine failures."""


def _resolve_engine_src() -> pathlib.Path:
    env_root = os.environ.get("EMO_AI_ENGINE_ROOT", "").strip()
    if env_root:
        candidate = pathlib.Path(env_root).resolve()
        if (candidate / "emo_ai").is_dir():
            return candidate
        if (candidate / "src" / "emo_ai").is_dir():
            return candidate / "src"
        raise EngineAdapterError(f"EMO_AI_ENGINE_ROOT does not contain emo_ai package: {candidate}")
    repo_root = pathlib.Path(__file__).resolve().parent.parent
    default_src = repo_root / "emo-ai-chronological" / "src"
    if (default_src / "emo_ai").is_dir():
        return default_src
    fallback_src = repo_root / "emo-ai-lab-p1p4" / "src"
    if (fallback_src / "emo_ai").is_dir():
        return fallback_src
    raise EngineAdapterError("Could not locate Emo-AI engine source directory")


ENGINE_SRC = _resolve_engine_src()
if str(ENGINE_SRC) not in sys.path:
    sys.path.insert(0, str(ENGINE_SRC))

from emo_ai.baselines import BaselineConfig, BaselinePolicy, compute_baseline_derivative
from emo_ai.coordinates import (
    BoundaryPolicy,
    compute_axis_conflict,
    compute_non_destructive_net_summary,
    compute_relative_excursion,
)
from emo_ai.escalation import (
    EscalationConfig,
    ModulationLaw,
    compute_escalation_derivative,
    compute_modulated_primary_params,
    escalation_dim,
    expand_escalation_to_6,
)
from emo_ai.integration import IntegrationMethod
from emo_ai.metrics import compute_trajectory_summary
from emo_ai.primary_dynamics import PrimaryConfig, primary_derivative
from emo_ai.provenance import (
    EvidenceType,
    ObservationEvent,
    ProvenancePolicy,
    SourceType,
    evaluate_provenance_gate,
)
from emo_ai.simulation import (
    SimulationConfig,
    get_reproducibility_metadata,
    run_simulation,
)
from emo_ai.state import (
    AXIS_NAMES,
    AXIS_PAIRS,
    COORD_NAMES,
    AffectSnapshot,
    ArchitectureType,
    EmoState,
)


def _require_finite_float(val: Any, name: str, lo: float | None = None, hi: float | None = None) -> float:
    if isinstance(val, bool) or not isinstance(val, (int, float)):
        raise EngineAdapterError(f"{name} must be a real number")
    fval = float(val)
    if not math.isfinite(fval):
        raise EngineAdapterError(f"{name} must be finite, got {val}")
    if lo is not None and fval < lo:
        raise EngineAdapterError(f"{name} must be >= {lo}, got {fval}")
    if hi is not None and fval > hi:
        raise EngineAdapterError(f"{name} must be <= {hi}, got {fval}")
    return fval


def _require_vec6(val: Any, name: str, lo: float = 0.0, hi: float = 1.0, positive_strict: bool = False) -> np.ndarray:
    if not isinstance(val, (list, tuple)) or len(val) != 6:
        raise EngineAdapterError(f"{name} must be a length-6 array")
    out = np.empty(6, dtype=np.float64)
    for i, item in enumerate(val):
        fval = _require_finite_float(item, f"{name}[{i}]", lo=lo, hi=hi)
        if positive_strict and fval <= 0.0:
            raise EngineAdapterError(f"{name}[{i}] must be > 0, got {fval}")
        out[i] = fval
    return out


def _require_enum(val: Any, enum_cls: type, name: str):
    if isinstance(val, enum_cls):
        return val
    try:
        return enum_cls(str(val))
    except ValueError as exc:
        valid = [m.value for m in enum_cls]
        raise EngineAdapterError(f"Invalid {name} '{val}'. Valid values: {valid}") from exc


def parse_simulation_config(raw: dict[str, Any] | None) -> SimulationConfig:
    data = raw or {}
    arch = _require_enum(data.get("architecture", ArchitectureType.B3.value), ArchitectureType, "architecture")
    method = _require_enum(data.get("integration_method", IntegrationMethod.RK4.value), IntegrationMethod, "integration_method")
    prov_policy = _require_enum(data.get("provenance_policy", ProvenancePolicy.STRICT_CORROBORATED.value), ProvenancePolicy, "provenance_policy")
    dt = _require_finite_float(data.get("dt", 0.5), "dt", lo=1e-4, hi=100.0)
    seed_raw = data.get("seed", 0)
    if isinstance(seed_raw, bool) or not isinstance(seed_raw, int):
        raise EngineAdapterError("seed must be an integer")
    subject_id = str(data.get("subject_id", "observatory_session"))[:64]

    raw_bp = data.get("boundary_policy")
    boundary_policy = None if raw_bp in (None, "") else _require_enum(raw_bp, BoundaryPolicy, "boundary_policy")

    # Primary config
    prim_raw = data.get("primary") or {}
    lam0 = _require_vec6(prim_raw.get("lambda_0", [0.05] * 6), "primary.lambda_0", lo=1e-5, hi=10.0, positive_strict=True)
    kap0 = _require_vec6(prim_raw.get("kappa_0", [0.20] * 6), "primary.kappa_0", lo=0.0, hi=10.0)
    primary_cfg = PrimaryConfig(lambda_0=lam0, kappa_0=kap0)

    # Baseline config
    base_raw = data.get("baseline") or {}
    b_policy = _require_enum(base_raw.get("policy", BaselinePolicy.GATED_SLOW_EMA.value), BaselinePolicy, "baseline.policy")
    tau_b = _require_vec6(base_raw.get("tau_B", [600.0] * 6), "baseline.tau_B", lo=0.1, hi=1e7, positive_strict=True)
    raw_tau_anchor = base_raw.get("tau_anchor", [3600.0] * 6)
    if not isinstance(raw_tau_anchor, (list, tuple)) or len(raw_tau_anchor) != 6:
        raise EngineAdapterError("baseline.tau_anchor must be a length-6 array")
    tau_anchor = np.empty(6, dtype=np.float64)
    for i, item in enumerate(raw_tau_anchor):
        if item == "inf" or item is None:
            tau_anchor[i] = float("inf")
        else:
            tau_anchor[i] = _require_finite_float(item, f"baseline.tau_anchor[{i}]", lo=0.1, hi=1e9, )
    b_anchor = _require_vec6(base_raw.get("B_anchor", [0.25] * 6), "baseline.B_anchor", lo=0.0, hi=1.0)
    min_dwell = _require_finite_float(base_raw.get("min_dwell_time", 30.0), "baseline.min_dwell_time", lo=0.0, hi=1e5)
    min_disp = _require_finite_float(base_raw.get("min_displacement", 0.10), "baseline.min_displacement", lo=0.0, hi=1.0)
    clamp_min = _require_finite_float(base_raw.get("clamp_min", 0.05), "baseline.clamp_min", lo=1e-4, hi=0.98)
    clamp_max = _require_finite_float(base_raw.get("clamp_max", 0.95), "baseline.clamp_max", lo=0.02, hi=1.0 - 1e-4)
    if clamp_min >= clamp_max:
        raise EngineAdapterError("baseline.clamp_min must be < baseline.clamp_max")
    baseline_cfg = BaselineConfig(
        policy=b_policy,
        tau_B=tau_b,
        tau_anchor=tau_anchor,
        B_anchor=b_anchor,
        min_dwell_time=min_dwell,
        min_displacement=min_disp,
        clamp_min=clamp_min,
        clamp_max=clamp_max,
    )

    # Escalation config
    esc_raw = data.get("escalation") or {}
    mod_law = _require_enum(esc_raw.get("modulation_law", ModulationLaw.BOUNDED_HILL.value), ModulationLaw, "escalation.modulation_law")
    esc_cfg = EscalationConfig(
        alpha_up=_require_finite_float(esc_raw.get("alpha_up", 0.08), "escalation.alpha_up", lo=0.0, hi=10.0),
        alpha_down=_require_finite_float(esc_raw.get("alpha_down", 0.005), "escalation.alpha_down", lo=1e-6, hi=10.0),
        alpha_down_mode1=_require_finite_float(esc_raw.get("alpha_down_mode1", 0.003), "escalation.alpha_down_mode1", lo=1e-6, hi=10.0),
        theta_rel=_require_vec6(esc_raw.get("theta_rel", [0.30] * 6), "escalation.theta_rel", lo=0.0, hi=1.0),
        power_p=_require_finite_float(esc_raw.get("power_p", 1.5), "escalation.power_p", lo=1.0, hi=10.0),
        shock_eta=_require_finite_float(esc_raw.get("shock_eta", 0.20), "escalation.shock_eta", lo=0.0, hi=10.0),
        coincidence_gamma=_require_finite_float(esc_raw.get("coincidence_gamma", 0.25), "escalation.coincidence_gamma", lo=0.0, hi=10.0),
        modulation_law=mod_law,
        use_threshold=bool(esc_raw.get("use_threshold", True)),
        use_shock=bool(esc_raw.get("use_shock", True)),
        use_coincidence=bool(esc_raw.get("use_coincidence", True)),
        use_r_feedback=bool(esc_raw.get("use_r_feedback", True)),
        theta_on=_require_finite_float(esc_raw.get("theta_on", 0.50), "escalation.theta_on", lo=0.01, hi=0.99),
        theta_off=_require_finite_float(esc_raw.get("theta_off", 0.20), "escalation.theta_off", lo=0.001, hi=0.98),
        theta_crit=_require_finite_float(esc_raw.get("theta_crit", 0.85), "escalation.theta_crit", lo=0.01, hi=1.0),
        dwell_enter=_require_finite_float(esc_raw.get("dwell_enter", 5.0), "escalation.dwell_enter", lo=0.0, hi=1000.0),
        dwell_exit=_require_finite_float(esc_raw.get("dwell_exit", 10.0), "escalation.dwell_exit", lo=0.0, hi=1000.0),
    )

    try:
        return SimulationConfig(
            architecture=arch,
            primary=primary_cfg,
            baseline=baseline_cfg,
            escalation=esc_cfg,
            boundary_policy=boundary_policy,
            provenance_policy=prov_policy,
            integration_method=method,
            dt=dt,
            seed=seed_raw,
            subject_id=subject_id,
        )
    except ValueError as exc:
        raise EngineAdapterError(str(exc)) from exc


def serialize_config(cfg: SimulationConfig) -> dict[str, Any]:
    return {
        "architecture": cfg.architecture.value,
        "integration_method": cfg.integration_method.value,
        "boundary_policy": cfg.boundary_policy.value if cfg.boundary_policy else None,
        "provenance_policy": cfg.provenance_policy.value,
        "dt": float(cfg.dt),
        "seed": int(cfg.seed),
        "subject_id": cfg.subject_id,
        "primary": {
            "lambda_0": [float(x) for x in cfg.primary.lambda_0],
            "kappa_0": [float(x) for x in cfg.primary.kappa_0],
        },
        "baseline": {
            "policy": cfg.baseline.policy.value,
            "tau_B": [float(x) for x in cfg.baseline.tau_B],
            "tau_anchor": [("inf" if math.isinf(float(x)) else float(x)) for x in cfg.baseline.tau_anchor],
            "B_anchor": [float(x) for x in cfg.baseline.B_anchor],
            "min_dwell_time": float(cfg.baseline.min_dwell_time),
            "min_displacement": float(cfg.baseline.min_displacement),
            "clamp_min": float(cfg.baseline.clamp_min),
            "clamp_max": float(cfg.baseline.clamp_max),
        },
        "escalation": {
            "alpha_up": float(cfg.escalation.alpha_up),
            "alpha_down": float(cfg.escalation.alpha_down),
            "alpha_down_mode1": float(cfg.escalation.alpha_down_mode1),
            "theta_rel": [float(x) for x in cfg.escalation.theta_rel],
            "power_p": float(cfg.escalation.power_p),
            "shock_eta": float(cfg.escalation.shock_eta),
            "coincidence_gamma": float(cfg.escalation.coincidence_gamma),
            "modulation_law": cfg.escalation.modulation_law.value,
            "use_threshold": bool(cfg.escalation.use_threshold),
            "use_shock": bool(cfg.escalation.use_shock),
            "use_coincidence": bool(cfg.escalation.use_coincidence),
            "use_r_feedback": bool(cfg.escalation.use_r_feedback),
            "theta_on": float(cfg.escalation.theta_on),
            "theta_off": float(cfg.escalation.theta_off),
            "theta_crit": float(cfg.escalation.theta_crit),
            "dwell_enter": float(cfg.escalation.dwell_enter),
            "dwell_exit": float(cfg.escalation.dwell_exit),
        },
    }


def parse_event(raw: dict[str, Any], default_t_start: float = 0.0) -> ObservationEvent:
    t_start = _require_finite_float(raw.get("t_start", default_t_start), "event.t_start", lo=0.0, hi=1e7)
    if "t_end" in raw and raw["t_end"] is not None:
        t_end = _require_finite_float(raw["t_end"], "event.t_end", lo=t_start, hi=1e7)
    else:
        dur = _require_finite_float(raw.get("duration", 2.0), "event.duration", lo=0.0, hi=1e6)
        t_end = t_start + dur
    source_type = _require_enum(raw.get("source_type", SourceType.EXTERNAL_OBSERVED.value), SourceType, "event.source_type")
    evidence_type = _require_enum(raw.get("evidence_type", EvidenceType.SENSOR.value), EvidenceType, "event.evidence_type")
    appraisal = _require_vec6(raw.get("raw_appraisal", [0.0] * 6), "event.raw_appraisal", lo=0.0, hi=1.0)
    quality = _require_finite_float(raw.get("quality", 1.0), "event.quality", lo=0.0, hi=1.0)
    confidence = _require_finite_float(raw.get("confidence", 1.0), "event.confidence", lo=0.0, hi=1.0)
    uncertainty = _require_finite_float(raw.get("uncertainty", 0.0), "event.uncertainty", lo=0.0, hi=1.0)
    corroborated = raw.get("corroborated", True)
    if not isinstance(corroborated, bool):
        raise EngineAdapterError("event.corroborated must be a boolean")
    significance = _require_finite_float(raw.get("significance", 0.5), "event.significance", lo=0.0, hi=1.0)
    event_id = str(raw.get("event_id") or f"ev-{uuid.uuid4().hex[:8]}")[:64]

    try:
        return ObservationEvent(
            t_start=t_start,
            t_end=t_end,
            source_type=source_type,
            evidence_type=evidence_type,
            raw_appraisal=tuple(float(x) for x in appraisal),
            quality=quality,
            confidence=confidence,
            uncertainty=uncertainty,
            corroborated=corroborated,
            significance=significance,
            event_id=event_id,
        )
    except ValueError as exc:
        raise EngineAdapterError(str(exc)) from exc


def serialize_event(ev: ObservationEvent, policy: ProvenancePolicy | None = None) -> dict[str, Any]:
    out = {
        "event_id": ev.event_id,
        "t_start": float(ev.t_start),
        "t_end": float(ev.t_end),
        "duration": float(ev.t_end - ev.t_start),
        "source_type": ev.source_type.value,
        "evidence_type": ev.evidence_type.value,
        "raw_appraisal": [float(x) for x in ev.raw_appraisal],
        "quality": float(ev.quality),
        "confidence": float(ev.confidence),
        "uncertainty": float(ev.uncertainty),
        "corroborated": bool(ev.corroborated),
        "significance": float(ev.significance),
    }
    if policy is not None:
        dec = evaluate_provenance_gate(ev, policy=policy)
        out["provenance_decision"] = {
            "policy": policy.value,
            "permitted_for_primary": bool(dec.permitted_for_primary),
            "permitted_for_escalation": bool(dec.permitted_for_escalation),
            "permitted_for_baseline": bool(dec.permitted_for_baseline),
            "effective_impulse": [float(x) for x in dec.effective_impulse],
            "rejection_reason": dec.rejection_reason,
        }
    return out


def _detect_capabilities() -> dict[str, Any]:
    from dataclasses import fields

    state_fields = {f.name for f in fields(EmoState)}
    cfg_fields = {f.name for f in fields(SimulationConfig)}
    has_p8 = ("p8_level" in state_fields) and ("p8" in cfg_fields)
    return {
        "six_coordinate_unipolar": True,
        "independent_opposing_activation": True,
        "adaptive_baselines": True,
        "provenance_gate": True,
        "hybrid_mode_c": True,
        "exact_split_integration": True,
        "coordinate_local_permissions": False,
        "p8_persistence": has_p8,
        "p8_status": (
            "available"
            if has_p8
            else "unavailable_in_local_engine"
        ),
        "p8_note": (
            "P8 persistence fields detected in connected engine."
            if has_p8
            else "Local engine is p1-p4-strict-remediation (3c8a6a4 / d0cd3b7bd3708a5c). "
                 "P5–P7 (5a5ca602) and P8 persistence (d31a5866) are separate external branches; "
                 "P8 is intentionally NOT faked or implemented inside the wrapper."
        ),
    }


def compute_enriched_snapshot(
    state: EmoState,
    u_step: np.ndarray,
    perm_esc: bool,
    perm_base: bool,
    cfg: SimulationConfig,
    accepted_count: int,
    rejected_count: int,
) -> dict[str, Any]:
    """Build a strictly engine-grounded snapshot with live derivatives and parameters."""
    exc = compute_relative_excursion(
        state.E, state.B, policy=cfg.boundary_policy,
        clamp_min=cfg.baseline.clamp_min, clamp_max=cfg.baseline.clamp_max,
    )
    conflict = compute_axis_conflict(state.E)
    net_summary = compute_non_destructive_net_summary(state.E)
    lam_eff, kap_eff, b_override, beta_eff = compute_modulated_primary_params(
        cfg.primary, state.B, state.P, cfg.architecture, state.mode, cfg.escalation
    )
    dE_dt = primary_derivative(
        state.E, state.B, u_step, lam_eff, kap_eff, beta_coupling=beta_eff, B_eff_override=b_override
    )
    dB_dt = compute_baseline_derivative(
        state.E, state.B, perm_base, state.baseline_dwell_time, cfg.baseline
    )
    dP_dt = compute_escalation_derivative(
        state.P, exc.R_pos, u_step, cfg.architecture, state.mode, perm_esc, cfg.escalation
    )
    p6 = expand_escalation_to_6(state.P, cfg.architecture)

    # Actual mathematical relaxation term alone: -lambda_eff * (E - B_target)
    target_B = state.B if b_override is None else b_override
    decay_rate = -lam_eff * (state.E - target_B)

    return {
        "subject_id": cfg.subject_id,
        "architecture": cfg.architecture.value,
        "t": float(state.t),
        "epoch": int(state.epoch),
        "sequence": int(state.sequence),
        "E": [float(x) for x in state.E],
        "B": [float(x) for x in state.B],
        "D": [float(x) for x in exc.D],
        "R_pos": [float(x) for x in exc.R_pos],
        "R_neg": [float(x) for x in exc.R_neg],
        "axis_conflict": [float(x) for x in conflict],
        "non_destructive_net_summary": [float(x) for x in net_summary],
        "P": [float(x) for x in state.P],
        "P_expanded": [float(x) for x in p6],
        "mode": int(state.mode),
        "dwell_on_time": float(state.dwell_on_time),
        "dwell_off_time": float(state.dwell_off_time),
        "baseline_dwell_time": float(state.baseline_dwell_time),
        "zero_pos_headroom": [bool(x) for x in exc.zero_pos_headroom],
        "zero_neg_headroom": [bool(x) for x in exc.zero_neg_headroom],
        "effective_impulse": [float(x) for x in u_step],
        "accepted_evidence_count": int(accepted_count),
        "rejected_uncorroborated_count": int(rejected_count),
        "lambda_eff": [float(x) for x in lam_eff],
        "kappa_eff": [float(x) for x in kap_eff],
        "dE_dt": [float(x) for x in dE_dt],
        "decay_term": [float(x) for x in decay_rate],
        "dB_dt": [float(x) for x in dB_dt],
        "dP_dt": [float(x) for x in dP_dt],
        "has_beta_coupling": bool(np.any(beta_eff != 0.0)),
        "p8_level": None,
        "p8_high_dwell_time": None,
        "spec_version": "0.1-audit-aligned",
    }


def _reconstruct_state(raw: dict[str, Any], arch: ArchitectureType) -> EmoState:
    p_dim = escalation_dim(arch)
    E = _require_vec6(raw.get("E", [0.2] * 6), "state.E", lo=0.0, hi=1.0)
    B = _require_vec6(raw.get("B", [0.2] * 6), "state.B", lo=0.0, hi=1.0)
    t = _require_finite_float(raw.get("t", 0.0), "state.t", lo=0.0, hi=1e8)
    raw_p = raw.get("P", [0.0] * p_dim)
    if isinstance(raw_p, (int, float)):
        p_arr = np.full(p_dim, _require_finite_float(raw_p, "state.P", lo=0.0, hi=1.0), dtype=np.float64)
    elif isinstance(raw_p, (list, tuple)) and len(raw_p) in (1, 3, 6):
        vals = [_require_finite_float(v, f"state.P[{i}]", lo=0.0, hi=1.0) for i, v in enumerate(raw_p)]
        if len(vals) != p_dim:
            p_arr = np.full(p_dim, vals[0], dtype=np.float64) if len(vals) == 1 else np.zeros(p_dim, dtype=np.float64)
        else:
            p_arr = np.array(vals, dtype=np.float64)
    else:
        raise EngineAdapterError("state.P must be a scalar or length 1/3/6 array")
    mode = int(raw.get("mode", 0))
    if mode not in (0, 1):
        raise EngineAdapterError("state.mode must be 0 or 1")
    return EmoState(
        E=E,
        B=B,
        t=t,
        P=p_arr,
        mode=mode if arch == ArchitectureType.C else 0,
        dwell_on_time=_require_finite_float(raw.get("dwell_on_time", 0.0), "state.dwell_on_time", lo=0.0, hi=1e8),
        dwell_off_time=_require_finite_float(raw.get("dwell_off_time", 0.0), "state.dwell_off_time", lo=0.0, hi=1e8),
        baseline_dwell_time=_require_finite_float(raw.get("baseline_dwell_time", 0.0), "state.baseline_dwell_time", lo=0.0, hi=1e8),
        epoch=int(raw.get("epoch", 0)),
        sequence=int(raw.get("sequence", 0)),
    )


def _serialize_state(state: EmoState) -> dict[str, Any]:
    return {
        "E": [float(x) for x in state.E],
        "B": [float(x) for x in state.B],
        "t": float(state.t),
        "P": [float(x) for x in state.P],
        "mode": int(state.mode),
        "dwell_on_time": float(state.dwell_on_time),
        "dwell_off_time": float(state.dwell_off_time),
        "baseline_dwell_time": float(state.baseline_dwell_time),
        "epoch": int(state.epoch),
        "sequence": int(state.sequence),
    }


def _reconstruct_state_from_snapshot(snap: AffectSnapshot, base_state: EmoState, prev_dwell_on: float, prev_dwell_off: float, prev_base_dwell: float) -> EmoState:
    return EmoState(
        E=np.array(snap.E, dtype=np.float64),
        B=np.array(snap.B, dtype=np.float64),
        t=float(snap.t),
        P=np.array(snap.P, dtype=np.float64),
        mode=int(snap.mode),
        dwell_on_time=prev_dwell_on,
        dwell_off_time=prev_dwell_off,
        baseline_dwell_time=prev_base_dwell,
        epoch=int(snap.epoch),
        sequence=int(snap.sequence),
    )


def _run_and_enrich(
    initial_state: EmoState,
    events: list[ObservationEvent],
    duration: float,
    cfg: SimulationConfig,
    t_offset: float = 0.0,
    seq_offset: int = 0,
    accepted_offset: int = 0,
    rejected_offset: int = 0,
) -> tuple[list[dict[str, Any]], dict[str, Any], dict[str, Any], dict[str, Any], float]:
    """Execute authoritative emo_ai.simulation.run_simulation and enrich snapshots with derivatives."""
    res = run_simulation(initial_state, events, duration, cfg)
    enriched: list[dict[str, Any]] = []

    # Reconstruct per-step dwell tracking accurately for intermediate snapshots
    dwell_on = float(initial_state.dwell_on_time)
    dwell_off = float(initial_state.dwell_off_time)
    base_dwell = float(initial_state.baseline_dwell_time)
    prev_t = 0.0
    for idx, snap in enumerate(res.snapshots):
        step_dt = max(0.0, float(snap.t) - prev_t)
        prev_t = float(snap.t)
        u_step = np.array(snap.effective_impulse, dtype=np.float64)
        t_mid = float(snap.t) - 0.5 * step_dt
        perm_esc = False
        perm_base = False
        if idx > 0:
            for ev in events:
                if ev.t_start <= t_mid <= ev.t_end and ev.t_end > ev.t_start:
                    dec = evaluate_provenance_gate(ev, policy=cfg.provenance_policy)
                    perm_esc = perm_esc or dec.permitted_for_escalation
                    perm_base = perm_base or dec.permitted_for_baseline
            disp = np.abs(np.array(snap.E) - np.array(snap.B))
            if perm_base and np.any(disp >= cfg.baseline.min_displacement):
                base_dwell += step_dt
            else:
                base_dwell = 0.0

        s_obj = _reconstruct_state_from_snapshot(snap, initial_state, dwell_on, dwell_off, base_dwell)
        if idx == len(res.snapshots) - 1:
            s_obj = res.final_state
        item = compute_enriched_snapshot(
            s_obj,
            u_step,
            perm_esc,
            perm_base,
            cfg,
            accepted_offset + int(snap.accepted_evidence_count),
            rejected_offset + int(snap.rejected_uncorroborated_count),
        )
        item["t"] = float(t_offset + snap.t)
        item["sequence"] = int(seq_offset + snap.sequence)
        enriched.append(item)

    final_state = EmoState(
        E=res.final_state.E,
        B=res.final_state.B,
        t=float(t_offset + res.final_state.t),
        P=res.final_state.P,
        mode=int(res.final_state.mode),
        dwell_on_time=float(res.final_state.dwell_on_time),
        dwell_off_time=float(res.final_state.dwell_off_time),
        baseline_dwell_time=float(res.final_state.baseline_dwell_time),
        epoch=int(res.final_state.epoch),
        sequence=int(seq_offset + res.final_state.sequence),
    )

    diag = {
        "clip_events": int(res.diagnostics.clip_events),
        "non_finite_events": int(res.diagnostics.non_finite_events),
        "solver_failures": int(res.diagnostics.solver_failures),
        "notes": list(res.diagnostics.notes),
    }
    summary = compute_trajectory_summary(res.E_hist, res.B_hist, res.P_hist)
    return enriched, _serialize_state(final_state), diag, summary, float(res.wall_time_sec)


class EmoEngineAdapter:
    """Stateless RPC-friendly facade over the local Emo-AI Python engine."""

    def info(self) -> dict[str, Any]:
        meta = get_reproducibility_metadata()
        meta["engine_src"] = str(ENGINE_SRC)
        meta["coordinates"] = list(COORD_NAMES)
        meta["axes"] = list(AXIS_NAMES)
        meta["axis_pairs"] = [list(p) for p in AXIS_PAIRS]
        meta["enums"] = {
            "architectures": [m.value for m in ArchitectureType],
            "integration_methods": [m.value for m in IntegrationMethod],
            "baseline_policies": [m.value for m in BaselinePolicy],
            "boundary_policies": [m.value for m in BoundaryPolicy],
            "provenance_policies": [m.value for m in ProvenancePolicy],
            "modulation_laws": [m.value for m in ModulationLaw],
            "source_types": [m.value for m in SourceType],
            "evidence_types": [m.value for m in EvidenceType],
        }
        meta["capabilities"] = _detect_capabilities()
        return meta

    def init_session(self, payload: dict[str, Any]) -> dict[str, Any]:
        cfg = parse_simulation_config(payload.get("config"))
        state_raw = payload.get("initial_state") or {}
        state = _reconstruct_state(state_raw, cfg.architecture)
        snap = compute_enriched_snapshot(
            state, np.zeros(6, dtype=np.float64), False, False, cfg, 0, 0
        )
        return {
            "config": serialize_config(cfg),
            "state": _serialize_state(state),
            "snapshot": snap,
            "diagnostics": {"clip_events": 0, "non_finite_events": 0, "solver_failures": 0, "notes": []},
            "capabilities": _detect_capabilities(),
        }

    def evaluate_event(self, payload: dict[str, Any]) -> dict[str, Any]:
        cfg = parse_simulation_config(payload.get("config"))
        default_t = _require_finite_float(payload.get("current_t", 0.0), "current_t", lo=0.0, hi=1e8)
        ev = parse_event(payload.get("event") or {}, default_t_start=default_t)
        return {"event": serialize_event(ev, policy=cfg.provenance_policy)}

    def step(self, payload: dict[str, Any]) -> dict[str, Any]:
        cfg = parse_simulation_config(payload.get("config"))
        state = _reconstruct_state(payload.get("state") or {}, cfg.architecture)
        duration = _require_finite_float(payload.get("duration", cfg.dt), "duration", lo=1e-4, hi=500.0)
        t_offset = float(state.t)
        seq_offset = int(state.sequence)
        accepted_offset = int(payload.get("accepted_count", 0))
        rejected_offset = int(payload.get("rejected_count", 0))

        raw_events = payload.get("events") or []
        shifted_events: list[ObservationEvent] = []
        for raw_ev in raw_events:
            ev = parse_event(raw_ev, default_t_start=t_offset)
            # Keep only events overlapping [t_offset, t_offset + duration]
            if ev.t_end <= t_offset or ev.t_start >= t_offset + duration:
                continue
            shifted_events.append(
                ObservationEvent(
                    t_start=max(0.0, ev.t_start - t_offset),
                    t_end=min(duration, ev.t_end - t_offset),
                    source_type=ev.source_type,
                    evidence_type=ev.evidence_type,
                    raw_appraisal=ev.raw_appraisal,
                    quality=ev.quality,
                    confidence=ev.confidence,
                    uncertainty=ev.uncertainty,
                    corroborated=ev.corroborated,
                    significance=ev.significance,
                    event_id=ev.event_id,
                )
            )

        snapshots, next_state, diag, summary, wall = _run_and_enrich(
            state,
            shifted_events,
            duration,
            cfg,
            t_offset=t_offset,
            seq_offset=seq_offset,
            accepted_offset=accepted_offset,
            rejected_offset=rejected_offset,
        )
        # Drop the duplicate t0 snapshot when stitching onto existing timeline
        delta_snaps = snapshots[1:] if len(snapshots) > 1 else snapshots
        return {
            "config": serialize_config(cfg),
            "state": next_state,
            "snapshots": delta_snaps,
            "latest_snapshot": snapshots[-1],
            "diagnostics": diag,
            "summary": summary,
            "wall_time_sec": wall,
        }

    def simulate(self, payload: dict[str, Any]) -> dict[str, Any]:
        cfg = parse_simulation_config(payload.get("config"))
        state = _reconstruct_state(payload.get("initial_state") or {}, cfg.architecture)
        duration = _require_finite_float(payload.get("duration", 20.0), "duration", lo=0.01, hi=2000.0)
        raw_events = payload.get("events") or []
        events = [parse_event(raw_ev, default_t_start=0.0) for raw_ev in raw_events]
        # Shift state.t to 0 for clean run_simulation invocation
        zero_state = EmoState(
            E=state.E, B=state.B, t=0.0, P=state.P, mode=state.mode,
            dwell_on_time=state.dwell_on_time, dwell_off_time=state.dwell_off_time,
            baseline_dwell_time=state.baseline_dwell_time, epoch=state.epoch, sequence=0,
        )
        snapshots, final_state, diag, summary, wall = _run_and_enrich(
            zero_state, events, duration, cfg, t_offset=0.0, seq_offset=0,
        )
        return {
            "id": str(payload.get("id") or f"sim-{uuid.uuid4().hex[:10]}")[:64],
            "kind": "simulation",
            "title": str(payload.get("title") or f"{cfg.architecture.value} · {cfg.integration_method.value} · {duration}s")[:120],
            "config": serialize_config(cfg),
            "initial_state": _serialize_state(zero_state),
            "events": [serialize_event(ev, policy=cfg.provenance_policy) for ev in events],
            "duration": duration,
            "snapshots": snapshots,
            "final_state": final_state,
            "diagnostics": diag,
            "summary": summary,
            "wall_time_sec": wall,
            "engine_metadata": get_reproducibility_metadata(),
            "capabilities": _detect_capabilities(),
        }
