"""Real randomized neural-state fuzzing executed directly against Emo-AI."""

from __future__ import annotations

import math
from typing import Any
import uuid

import numpy as np

from .engine_adapter import (
    EngineAdapterError,
    _detect_capabilities,
    _require_finite_float,
    _run_and_enrich,
    _serialize_state,
    parse_simulation_config,
    serialize_config,
    serialize_event,
)
from emo_ai.coordinates import BoundaryPolicy
from emo_ai.integration import IntegrationMethod
from emo_ai.provenance import EvidenceType, ObservationEvent, ProvenancePolicy, SourceType
from emo_ai.simulation import SimulationConfig, get_reproducibility_metadata
from emo_ai.state import ArchitectureType, EmoState


FUZZ_SCENARIOS = (
    "random_impulses",
    "opposing_activation",
    "multi_coord_simultaneous",
    "repeated_reinforcement",
    "long_duration",
    "sudden_changes",
    "baseline_migration",
    "decay_recovery",
    "provenance_mix",
    "timestep_comparison",
    "boundary_conditions",
)


def _generate_scenario(
    scenario: str,
    rng: np.random.Generator,
    duration: float,
    cfg: SimulationConfig,
) -> tuple[EmoState, list[ObservationEvent], SimulationConfig]:
    E0 = np.full(6, 0.2, dtype=np.float64)
    B0 = np.full(6, 0.2, dtype=np.float64)
    events: list[ObservationEvent] = []
    run_cfg = cfg

    if scenario == "random_impulses":
        n_ev = int(rng.integers(3, 10))
        for k in range(n_ev):
            t0 = float(rng.uniform(0.0, max(0.5, duration * 0.75)))
            dur = float(rng.uniform(0.5, max(1.0, duration * 0.25)))
            vec = np.zeros(6, dtype=np.float64)
            active = rng.choice(6, size=int(rng.integers(1, 4)), replace=False)
            vec[active] = rng.uniform(0.15, 0.95, size=active.shape[0])
            events.append(ObservationEvent(
                t_start=round(t0, 3),
                t_end=round(min(duration, t0 + dur), 3),
                source_type=SourceType.EXTERNAL_OBSERVED,
                evidence_type=EvidenceType.SENSOR,
                raw_appraisal=tuple(float(x) for x in vec),
                quality=float(rng.uniform(0.6, 1.0)),
                confidence=float(rng.uniform(0.6, 1.0)),
                uncertainty=float(rng.uniform(0.0, 0.3)),
                corroborated=True,
                event_id=f"fz-rand-{k}",
            ))

    elif scenario == "opposing_activation":
        axis = int(rng.integers(0, 3))
        pos_i, neg_i = axis * 2, axis * 2 + 1
        vec = np.zeros(6, dtype=np.float64)
        vec[pos_i] = float(rng.uniform(0.75, 1.0))
        vec[neg_i] = float(rng.uniform(0.65, 0.95))
        events.append(ObservationEvent(
            t_start=0.0,
            t_end=round(duration * 0.6, 3),
            source_type=SourceType.EXTERNAL_OBSERVED,
            evidence_type=EvidenceType.SENSOR,
            raw_appraisal=tuple(float(x) for x in vec),
            corroborated=True,
            event_id=f"fz-opp-axis{axis}",
        ))

    elif scenario == "multi_coord_simultaneous":
        vec = rng.uniform(0.45, 0.95, size=6)
        events.append(ObservationEvent(
            t_start=0.0,
            t_end=round(duration * 0.55, 3),
            source_type=SourceType.EXTERNAL_OBSERVED,
            evidence_type=EvidenceType.HUMAN_CORROBORATED,
            raw_appraisal=tuple(float(x) for x in vec),
            corroborated=True,
            event_id="fz-multi-all",
        ))

    elif scenario == "repeated_reinforcement":
        coord = int(rng.integers(0, 6))
        vec = np.zeros(6, dtype=np.float64)
        vec[coord] = float(rng.uniform(0.65, 0.95))
        stride = max(1.5, duration / 6.0)
        k = 0
        t = 0.0
        while t < duration - 0.5:
            events.append(ObservationEvent(
                t_start=round(t, 3),
                t_end=round(min(duration, t + stride * 0.6), 3),
                source_type=SourceType.EXTERNAL_OBSERVED,
                evidence_type=EvidenceType.SENSOR,
                raw_appraisal=tuple(float(x) for x in vec),
                corroborated=True,
                event_id=f"fz-reinf-{k}",
            ))
            t += stride
            k += 1

    elif scenario == "long_duration":
        vec = np.zeros(6, dtype=np.float64)
        chosen = rng.choice(6, size=2, replace=False)
        vec[chosen] = rng.uniform(0.6, 0.9, size=2)
        events.append(ObservationEvent(
            t_start=0.0,
            t_end=round(duration * 0.85, 3),
            source_type=SourceType.EXTERNAL_OBSERVED,
            evidence_type=EvidenceType.TOOL_LOG,
            raw_appraisal=tuple(float(x) for x in vec),
            corroborated=True,
            event_id="fz-long",
        ))

    elif scenario == "sudden_changes":
        seg = max(1.0, duration / 5.0)
        for k in range(5):
            vec = np.zeros(6, dtype=np.float64)
            vec[int((k * 2 + rng.integers(0, 2)) % 6)] = float(rng.uniform(0.8, 1.0))
            events.append(ObservationEvent(
                t_start=round(k * seg, 3),
                t_end=round(min(duration, (k + 0.7) * seg), 3),
                source_type=SourceType.EXTERNAL_OBSERVED,
                evidence_type=EvidenceType.SENSOR,
                raw_appraisal=tuple(float(x) for x in vec),
                corroborated=True,
                event_id=f"fz-sudden-{k}",
            ))

    elif scenario == "baseline_migration":
        coord = int(rng.integers(0, 6))
        vec = np.zeros(6, dtype=np.float64)
        vec[coord] = 0.95
        events.append(ObservationEvent(
            t_start=0.0,
            t_end=round(duration, 3),
            source_type=SourceType.EXTERNAL_OBSERVED,
            evidence_type=EvidenceType.HUMAN_CORROBORATED,
            raw_appraisal=tuple(float(x) for x in vec),
            quality=0.95,
            confidence=0.95,
            uncertainty=0.05,
            corroborated=True,
            event_id="fz-baseline-mig",
        ))
        from emo_ai.baselines import BaselineConfig, BaselinePolicy
        run_cfg = SimulationConfig(
            architecture=cfg.architecture,
            primary=cfg.primary,
            baseline=BaselineConfig(
                policy=BaselinePolicy.GATED_SLOW_EMA,
                tau_B=np.full(6, 40.0),
                min_dwell_time=2.0,
                min_displacement=0.10,
                clamp_min=cfg.baseline.clamp_min,
                clamp_max=cfg.baseline.clamp_max,
            ),
            escalation=cfg.escalation,
            boundary_policy=cfg.boundary_policy,
            provenance_policy=cfg.provenance_policy,
            integration_method=cfg.integration_method,
            dt=cfg.dt,
            seed=cfg.seed,
            subject_id=cfg.subject_id,
        )

    elif scenario == "decay_recovery":
        E0 = rng.uniform(0.75, 0.98, size=6)
        B0 = np.full(6, 0.15, dtype=np.float64)
        # Zero events -> pure mathematical decay to baseline

    elif scenario == "provenance_mix":
        for k in range(6):
            vec = np.zeros(6, dtype=np.float64)
            vec[k] = float(rng.uniform(0.7, 1.0))
            is_model = (k % 2 == 1)
            t0 = round((k / 6.0) * duration * 0.75, 3)
            events.append(ObservationEvent(
                t_start=t0,
                t_end=round(min(duration, t0 + max(1.0, duration * 0.2)), 3),
                source_type=SourceType.MODEL_GENERATED if is_model else SourceType.EXTERNAL_OBSERVED,
                evidence_type=EvidenceType.SYNTHETIC if is_model else EvidenceType.SENSOR,
                raw_appraisal=tuple(float(x) for x in vec),
                quality=0.9,
                confidence=0.9,
                uncertainty=0.05,
                corroborated=not is_model,
                event_id=f"fz-prov-{k}-{'uncorr' if is_model else 'corr'}",
            ))

    elif scenario == "timestep_comparison":
        vec = np.array([0.9, 0.2, 0.7, 0.0, 0.4, 0.1], dtype=np.float64)
        events.append(ObservationEvent(
            t_start=0.0,
            t_end=round(duration * 0.5, 3),
            source_type=SourceType.EXTERNAL_OBSERVED,
            evidence_type=EvidenceType.SENSOR,
            raw_appraisal=tuple(float(x) for x in vec),
            corroborated=True,
            event_id="fz-dt-cmp",
        ))

    elif scenario == "boundary_conditions":
        mode_choice = int(rng.integers(0, 3))
        if mode_choice == 0:
            E0 = np.array([1.0, 0.0, 1.0, 0.0, 0.5, 0.5])
            B0 = np.array([1.0, 0.0, 0.95, 0.05, 0.0, 1.0])
            bp = BoundaryPolicy.STRICT_EXACT
        elif mode_choice == 1:
            E0 = np.array([0.99, 0.01, 0.95, 0.05, 0.8, 0.2])
            B0 = np.array([0.95, 0.05, 0.95, 0.05, 0.5, 0.5])
            bp = BoundaryPolicy.CLAMPED_BASELINE
        else:
            E0 = np.array([1.0, 0.0, 0.9, 0.1, 1.0, 0.0])
            B0 = np.array([0.9999, 0.0001, 0.5, 0.5, 1.0, 0.0])
            bp = BoundaryPolicy.EPSILON_REGULARIZED
        vec = rng.uniform(0.0, 1.0, size=6)
        events.append(ObservationEvent(
            t_start=0.0,
            t_end=round(duration * 0.5, 3),
            source_type=SourceType.EXTERNAL_OBSERVED,
            evidence_type=EvidenceType.SENSOR,
            raw_appraisal=tuple(float(x) for x in vec),
            corroborated=True,
            event_id="fz-boundary",
        ))
        run_cfg = SimulationConfig(
            architecture=cfg.architecture,
            primary=cfg.primary,
            baseline=cfg.baseline,
            escalation=cfg.escalation,
            boundary_policy=bp,
            provenance_policy=cfg.provenance_policy,
            integration_method=cfg.integration_method,
            dt=cfg.dt,
            seed=cfg.seed,
            subject_id=cfg.subject_id,
        )
    else:
        raise EngineAdapterError(f"Unknown fuzz scenario '{scenario}'. Valid: {list(FUZZ_SCENARIOS)}")

    state = EmoState(E=E0, B=B0, t=0.0, P=np.zeros(1 if cfg.architecture in (ArchitectureType.A, ArchitectureType.B1, ArchitectureType.C) else (3 if cfg.architecture == ArchitectureType.B2 else 6)))
    return state, events, run_cfg


def _analyze_anomalies(
    scenario: str,
    snapshots: list[dict[str, Any]],
    events: list[ObservationEvent],
    diag: dict[str, Any],
    cfg: SimulationConfig,
) -> list[dict[str, Any]]:
    anomalies: list[dict[str, Any]] = []
    if diag["non_finite_events"] > 0:
        anomalies.append({"severity": "critical", "code": "NON_FINITE", "message": f"{diag['non_finite_events']} non-finite event(s) logged."})
    if diag["solver_failures"] > 0:
        anomalies.append({"severity": "critical", "code": "SOLVER_FAILURE", "message": f"{diag['solver_failures']} solver failure(s) logged."})
    if diag["clip_events"] > 0:
        anomalies.append({"severity": "warning", "code": "CLIP_EVENT", "message": f"{diag['clip_events']} overshoot clip event(s) occurred."})

    all_uncorr = len(events) > 0 and all(not ev.corroborated for ev in events)
    for snap in snapshots:
        for arr_name in ("E", "B", "P"):
            for v in snap[arr_name]:
                if not math.isfinite(v) or v < -1e-9 or v > 1.0 + 1e-9:
                    anomalies.append({
                        "severity": "critical",
                        "code": "OUT_OF_BOUNDS",
                        "message": f"{arr_name} out of [0,1] at t={snap['t']:.3f}: {v}",
                    })
                    break
        if all_uncorr and cfg.provenance_policy != ProvenancePolicy.UNFILTERED_CONTROL and max(snap["P"]) > 1e-6:
            anomalies.append({
                "severity": "critical",
                "code": "UNCORROBORATED_ESCALATION",
                "message": f"Escalation P climbed to {max(snap['P']):.4f} under uncorroborated-only input at t={snap['t']:.3f}.",
            })
            break

    # Detect simultaneous high opposing-pole conflict (informational invariant confirmation)
    max_conflict = max(max(s["axis_conflict"]) for s in snapshots) if snapshots else 0.0
    if max_conflict > 0.5:
        anomalies.append({
            "severity": "info",
            "code": "OPPOSING_COACTIVATION",
            "message": f"Peak simultaneous opposing-pole conflict = {max_conflict:.4f} (both poles preserved independently).",
        })

    # Detect baseline migration
    b_start = np.array(snapshots[0]["B"])
    b_end = np.array(snapshots[-1]["B"])
    b_shift = float(np.max(np.abs(b_end - b_start)))
    if b_shift > 0.02:
        anomalies.append({
            "severity": "info",
            "code": "BASELINE_MIGRATED",
            "message": f"Max adaptive baseline shift = {b_shift:.4f} over run.",
        })

    # Detect zero headroom boundary hit
    if any(any(s["zero_pos_headroom"]) or any(s["zero_neg_headroom"]) for s in snapshots):
        anomalies.append({
            "severity": "info",
            "code": "ZERO_HEADROOM_BOUNDARY",
            "message": "Encountered zero headroom boundary (B_i in {0,1}); handled safely without NaN/Inf.",
        })

    return anomalies


def run_fuzz_experiment(payload: dict[str, Any]) -> dict[str, Any]:
    scenario = str(payload.get("scenario", "random_impulses"))
    if scenario not in FUZZ_SCENARIOS:
        raise EngineAdapterError(f"Unknown fuzz scenario '{scenario}'. Valid: {list(FUZZ_SCENARIOS)}")

    seed_raw = payload.get("seed", 42)
    if isinstance(seed_raw, bool) or not isinstance(seed_raw, int):
        raise EngineAdapterError("seed must be an integer")
    n_runs = int(payload.get("n_runs", 1))
    if isinstance(payload.get("n_runs"), bool) or n_runs < 1 or n_runs > 12:
        raise EngineAdapterError("n_runs must be an integer between 1 and 12")
    duration = _require_finite_float(payload.get("duration", 20.0), "duration", lo=1.0, hi=500.0)
    cfg = parse_simulation_config(payload.get("config"))
    rng = np.random.default_rng(seed_raw)

    runs_summary: list[dict[str, Any]] = []
    all_anomalies: list[dict[str, Any]] = []
    featured_run: dict[str, Any] | None = None
    comparison: list[dict[str, Any]] | None = None

    if scenario == "timestep_comparison":
        init_state, events, run_cfg = _generate_scenario(scenario, rng, duration, cfg)
        dts = [0.25, 0.5, 1.0, 2.0]
        dt_results: list[dict[str, Any]] = []
        ref_E = None
        for dt_val in dts:
            dt_cfg = SimulationConfig(
                architecture=run_cfg.architecture,
                primary=run_cfg.primary,
                baseline=run_cfg.baseline,
                escalation=run_cfg.escalation,
                boundary_policy=run_cfg.boundary_policy,
                provenance_policy=run_cfg.provenance_policy,
                integration_method=run_cfg.integration_method,
                dt=dt_val,
                seed=seed_raw,
                subject_id=f"fuzz_dt_{dt_val}",
            )
            snaps, final_s, diag, summary, wall = _run_and_enrich(init_state, events, duration, dt_cfg)
            anoms = _analyze_anomalies(scenario, snaps, events, diag, dt_cfg)
            final_E = np.array(final_s["E"])
            if ref_E is None:
                ref_E = final_E
            max_diff = float(np.max(np.abs(final_E - ref_E)))
            dt_results.append({
                "dt": dt_val,
                "max_E_diff_vs_ref": max_diff,
                "final_E": final_s["E"],
                "final_P": final_s["P"],
                "diagnostics": diag,
                "anomaly_count": len([a for a in anoms if a["severity"] != "info"]),
                "wall_time_sec": wall,
            })
            if dt_val == 0.5:
                featured_run = {
                    "config": serialize_config(dt_cfg),
                    "initial_state": _serialize_state(init_state),
                    "events": [serialize_event(ev, policy=dt_cfg.provenance_policy) for ev in events],
                    "snapshots": snaps,
                    "final_state": final_s,
                    "diagnostics": diag,
                    "summary": summary,
                }
            all_anomalies.extend([{**a, "run_index": int(dt_val * 100)} for a in anoms])
        comparison = dt_results
        runs_summary = dt_results
    else:
        for r_idx in range(n_runs):
            init_state, events, run_cfg = _generate_scenario(scenario, rng, duration, cfg)
            snaps, final_s, diag, summary, wall = _run_and_enrich(init_state, events, duration, run_cfg)
            anoms = _analyze_anomalies(scenario, snaps, events, diag, run_cfg)
            all_anomalies.extend([{**a, "run_index": r_idx} for a in anoms])
            runs_summary.append({
                "run_index": r_idx,
                "n_events": len(events),
                "n_steps": len(snaps),
                "max_E": summary["max_E"],
                "max_P": summary["max_P"],
                "final_E": final_s["E"],
                "final_B": final_s["B"],
                "final_P": final_s["P"],
                "clip_events": diag["clip_events"],
                "non_finite_events": diag["non_finite_events"],
                "solver_failures": diag["solver_failures"],
                "warning_or_critical": len([a for a in anoms if a["severity"] in ("warning", "critical")]),
                "wall_time_sec": wall,
            })
            if featured_run is None or len([a for a in anoms if a["severity"] != "info"]) > 0:
                featured_run = {
                    "config": serialize_config(run_cfg),
                    "initial_state": _serialize_state(init_state),
                    "events": [serialize_event(ev, policy=run_cfg.provenance_policy) for ev in events],
                    "snapshots": snaps,
                    "final_state": final_s,
                    "diagnostics": diag,
                    "summary": summary,
                }

    assert featured_run is not None
    return {
        "id": str(payload.get("id") or f"fuzz-{uuid.uuid4().hex[:10]}")[:64],
        "kind": "fuzz",
        "scenario": scenario,
        "title": f"Fuzz: {scenario.replace('_', ' ')} (seed={seed_raw}, n={len(runs_summary)})",
        "seed": seed_raw,
        "n_runs": n_runs,
        "duration": duration,
        "config": featured_run["config"],
        "initial_state": featured_run["initial_state"],
        "events": featured_run["events"],
        "snapshots": featured_run["snapshots"],
        "final_state": featured_run["final_state"],
        "diagnostics": featured_run["diagnostics"],
        "summary": featured_run["summary"],
        "runs": runs_summary,
        "timestep_comparison": comparison,
        "anomalies": all_anomalies,
        "engine_metadata": get_reproducibility_metadata(),
        "capabilities": _detect_capabilities(),
    }
