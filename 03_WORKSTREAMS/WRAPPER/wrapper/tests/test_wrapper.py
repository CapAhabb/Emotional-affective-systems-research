"""Integration tests for the read-only Emo-AI Observatory Python wrapper."""

from __future__ import annotations

import json
import subprocess
import sys

import numpy as np
import pytest

from wrapper.engine_adapter import EmoEngineAdapter, EngineAdapterError
from wrapper.fuzzing import FUZZ_SCENARIOS, run_fuzz_experiment


def _cli(op: str, payload: dict | None = None) -> dict:
    proc = subprocess.run(
        [sys.executable, "-m", "wrapper.cli"],
        input=json.dumps({"op": op, "payload": payload or {}}),
        text=True,
        capture_output=True,
        check=True,
    )
    return json.loads(proc.stdout)


def test_info_and_p8_capability_detection() -> None:
    adapter = EmoEngineAdapter()
    info = adapter.info()
    assert len(info["coordinates"]) == 6
    assert info["capabilities"]["six_coordinate_unipolar"] is True
    assert info["capabilities"]["independent_opposing_activation"] is True
    assert info["capabilities"]["p8_persistence"] is False
    assert info["capabilities"]["p8_status"] == "unavailable_in_local_engine"
    assert info["git_commit"]
    assert info["engine_sha256"]


def test_init_session_and_baseline_retrieval() -> None:
    adapter = EmoEngineAdapter()
    res = adapter.init_session({
        "config": {"architecture": "B2", "integration_method": "exact", "dt": 0.25},
        "initial_state": {"E": [0.2, 0.2, 0.2, 0.2, 0.2, 0.2], "B": [0.15, 0.25, 0.2, 0.2, 0.3, 0.1]},
    })
    assert res["snapshot"]["B"] == pytest.approx([0.15, 0.25, 0.2, 0.2, 0.3, 0.1])
    assert res["snapshot"]["p8_level"] is None
    assert res["snapshot"]["p8_high_dwell_time"] is None
    assert len(res["snapshot"]["lambda_eff"]) == 6
    assert len(res["snapshot"]["decay_term"]) == 6


def test_event_validation_errors() -> None:
    adapter = EmoEngineAdapter()
    with pytest.raises(EngineAdapterError):
        adapter.evaluate_event({"event": {"raw_appraisal": [1.5, 0, 0, 0, 0, 0]}})
    with pytest.raises(EngineAdapterError):
        adapter.evaluate_event({"event": {"raw_appraisal": [0.2, 0.2, 0.2]}})
    with pytest.raises(EngineAdapterError):
        adapter.init_session({"config": {"architecture": "INVALID_ARCH"}})
    with pytest.raises(EngineAdapterError):
        adapter.step({"duration": -1.0})


def test_opposing_activation_never_cancels() -> None:
    adapter = EmoEngineAdapter()
    res = adapter.simulate({
        "config": {"architecture": "B2", "integration_method": "exact", "dt": 0.25},
        "initial_state": {"E": [0.2, 0.2, 0.2, 0.2, 0.2, 0.2], "B": [0.2, 0.2, 0.2, 0.2, 0.2, 0.2]},
        "events": [{
            "t_start": 0.0,
            "t_end": 5.0,
            "source_type": "external_observed",
            "evidence_type": "sensor",
            "raw_appraisal": [0.85, 0.75, 0.0, 0.0, 0.0, 0.0],
            "corroborated": True,
        }],
        "duration": 6.0,
    })
    peak_pos = max(s["E"][0] for s in res["snapshots"])
    peak_neg = max(s["E"][1] for s in res["snapshots"])
    peak_conflict = max(s["axis_conflict"][0] for s in res["snapshots"])
    assert peak_pos > 0.5
    assert peak_neg > 0.45
    assert peak_conflict > 0.45
    # Verify non-canceling preservation vs net summary
    for snap in res["snapshots"]:
        assert snap["axis_conflict"][0] == pytest.approx(min(snap["E"][0], snap["E"][1]), abs=1e-9)
        assert snap["non_destructive_net_summary"][0] == pytest.approx(snap["E"][0] - snap["E"][1], abs=1e-9)


def test_step_continuity_and_provenance_gate() -> None:
    adapter = EmoEngineAdapter()
    init = adapter.init_session({
        "config": {"architecture": "B2", "integration_method": "exact", "provenance_policy": "strict_corroborated", "dt": 0.5},
        "initial_state": {"E": [0.2] * 6, "B": [0.2] * 6},
    })
    uncorr_ev = {
        "t_start": 0.0,
        "t_end": 4.0,
        "source_type": "model_generated",
        "evidence_type": "synthetic",
        "raw_appraisal": [0.95, 0.0, 0.85, 0.0, 0.0, 0.0],
        "corroborated": False,
    }
    eval_res = adapter.evaluate_event({"config": init["config"], "event": uncorr_ev})
    assert eval_res["event"]["provenance_decision"]["permitted_for_escalation"] is False

    step1 = adapter.step({
        "config": init["config"],
        "state": init["state"],
        "events": [uncorr_ev],
        "duration": 2.0,
    })
    assert step1["state"]["t"] == pytest.approx(2.0)
    assert step1["state"]["sequence"] > 0
    assert max(step1["latest_snapshot"]["P_expanded"]) == pytest.approx(0.0, abs=1e-9)

    step2 = adapter.step({
        "config": init["config"],
        "state": step1["state"],
        "events": [],
        "duration": 2.0,
    })
    assert step2["state"]["t"] == pytest.approx(4.0)
    assert step2["state"]["sequence"] > step1["state"]["sequence"]


def test_fuzz_reproducibility_and_scenarios() -> None:
    assert len(FUZZ_SCENARIOS) == 11
    a = run_fuzz_experiment({"scenario": "opposing_activation", "seed": 123, "n_runs": 2, "duration": 10.0})
    b = run_fuzz_experiment({"scenario": "opposing_activation", "seed": 123, "n_runs": 2, "duration": 10.0})
    assert a["final_state"]["E"] == pytest.approx(b["final_state"]["E"], abs=1e-12)
    assert a["final_state"]["B"] == pytest.approx(b["final_state"]["B"], abs=1e-12)
    assert a["final_state"]["P"] == pytest.approx(b["final_state"]["P"], abs=1e-12)

    dt_cmp = run_fuzz_experiment({"scenario": "timestep_comparison", "seed": 7, "n_runs": 1, "duration": 8.0})
    assert dt_cmp["timestep_comparison"] is not None
    assert len(dt_cmp["timestep_comparison"]) == 4

    bnd = run_fuzz_experiment({"scenario": "boundary_conditions", "seed": 99, "n_runs": 3, "duration": 8.0})
    for anom in bnd["anomalies"]:
        assert anom["code"] not in ("NON_FINITE", "SOLVER_FAILURE", "OUT_OF_BOUNDS")


def test_cli_bridge_and_replay_determinism() -> None:
    out_info = _cli("info")
    assert out_info["ok"] is True
    assert len(out_info["data"]["fuzz_scenarios"]) == 11

    sim_payload = {
        "config": {"architecture": "B3", "integration_method": "rk4", "dt": 0.5},
        "initial_state": {"E": [0.1, 0.3, 0.2, 0.2, 0.4, 0.1], "B": [0.2] * 6},
        "events": [{"t_start": 0.0, "t_end": 2.0, "raw_appraisal": [0.7, 0.6, 0.0, 0.5, 0.0, 0.2], "corroborated": True}],
        "duration": 5.0,
    }
    r1 = _cli("simulate", sim_payload)
    r2 = _cli("simulate", sim_payload)
    assert r1["ok"] is True and r2["ok"] is True
    assert np.allclose(r1["data"]["final_state"]["E"], r2["data"]["final_state"]["E"], atol=1e-12)
    assert np.allclose(r1["data"]["final_state"]["P"], r2["data"]["final_state"]["P"], atol=1e-12)

    bad = _cli("nonexistent_op")
    assert bad["ok"] is False
    assert bad["kind"] == "validation"


def test_adapter_read_only_on_engine_state() -> None:
    """Visual/wrapper metadata never writes back into engine state vectors."""
    adapter = EmoEngineAdapter()
    init = adapter.init_session({"config": {"architecture": "B2", "integration_method": "exact", "dt": 0.5}})
    res_plain = adapter.simulate({
        "config": init["config"],
        "initial_state": init["state"],
        "events": [{"t_start": 0.0, "t_end": 3.0, "raw_appraisal": [0.8, 0.0, 0.0, 0.0, 0.0, 0.0], "corroborated": True}],
        "duration": 6.0,
    })
    res_labeled = adapter.simulate({
        "title": "with visual tracer overrides",
        "config": init["config"],
        "initial_state": init["state"],
        "events": [{"t_start": 0.0, "t_end": 3.0, "raw_appraisal": [0.8, 0.0, 0.0, 0.0, 0.0, 0.0], "corroborated": True}],
        "duration": 6.0,
    })
    assert res_plain["final_state"]["E"] == pytest.approx(res_labeled["final_state"]["E"], abs=1e-12)
    assert res_plain["final_state"]["B"] == pytest.approx(res_labeled["final_state"]["B"], abs=1e-12)
    assert res_plain["final_state"]["P"] == pytest.approx(res_labeled["final_state"]["P"], abs=1e-12)
