"""P4 regression tests: active corroborated-event gate and dual-channel impulse isolation."""

from __future__ import annotations

import numpy as np
import pytest

from emo_ai.baselines import BaselineConfig, BaselinePolicy
from emo_ai.coordinates import BoundaryPolicy
from emo_ai.escalation import EscalationConfig
from emo_ai.integration import IntegrationDiagnostics, IntegrationMethod, integrate_step
from emo_ai.primary_dynamics import PrimaryConfig
from emo_ai.provenance import EvidenceType, ObservationEvent, ProvenancePolicy, SourceType
from emo_ai.simulation import SimulationConfig, run_simulation
from emo_ai.state import ArchitectureType, EmoState


def test_p4_residual_high_excursion_decays_without_active_event() -> None:
    """High E and R_pos > theta_rel cannot replenish P when no corroborated event is active."""
    init = EmoState.create(E=[0.95, 0.2, 0.2, 0.2, 0.2, 0.2], B=[0.2] * 6, P=0.5)
    for theta in (0.0, 0.1, 0.8):
        cfg = SimulationConfig(
            architecture=ArchitectureType.B1,
            baseline=BaselineConfig(policy=BaselinePolicy.FROZEN),
            escalation=EscalationConfig(alpha_down=0.05, theta_rel=np.full(6, theta)),
            integration_method=IntegrationMethod.EXACT,
            dt=2.0,
        )
        res = run_simulation(init, [], duration=10.0, cfg=cfg)
        assert np.all(np.diff(res.P_hist[:, 0]) < 0.0)
        assert res.final_state.P[0] == pytest.approx(0.5 * np.exp(-0.05 * 10.0), abs=1e-14)


def test_p4_active_event_shutoff_and_mode1_pure_decay() -> None:
    """After active corroborated event ends, P follows pure exponential decay (alpha_down_mode1 in C mode=1)."""
    init = EmoState.create(E=[0.2] * 6, B=[0.2] * 6, P=0.0)
    ev = [
        ObservationEvent(
            0.0, 10.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR,
            (0.9, 0.0, 0.0, 0.0, 0.0, 0.0), corroborated=True,
        )
    ]
    cfg = SimulationConfig(
        architecture=ArchitectureType.B1,
        baseline=BaselineConfig(policy=BaselinePolicy.FROZEN),
        escalation=EscalationConfig(alpha_up=0.08, alpha_down=0.04),
        integration_method=IntegrationMethod.EXACT,
        dt=2.0,
    )
    res = run_simulation(init, ev, duration=20.0, cfg=cfg)
    idx_10 = int(np.argmin(np.abs(res.t_hist - 10.0)))
    p_at_10 = float(res.P_hist[idx_10, 0])
    assert p_at_10 > 0.05
    assert res.final_state.P[0] == pytest.approx(p_at_10 * np.exp(-0.04 * 10.0), abs=1e-14)

    # Architecture C mode=1 pure decay
    init_c = EmoState.create(E=[0.9] * 6, B=[0.2] * 6, P=0.7, mode=1)
    cfg_c = SimulationConfig(
        architecture=ArchitectureType.C,
        baseline=BaselineConfig(policy=BaselinePolicy.FROZEN),
        escalation=EscalationConfig(alpha_down=0.05, alpha_down_mode1=0.02, theta_off=0.10, dwell_exit=100.0),
        integration_method=IntegrationMethod.EXACT,
        dt=5.0,
    )
    res_c = run_simulation(init_c, [], duration=15.0, cfg=cfg_c)
    assert res_c.final_state.P[0] == pytest.approx(0.7 * np.exp(-0.02 * 15.0), abs=1e-14)


def test_p4_uncorroborated_external_drives_primary_only() -> None:
    """Accepted uncorroborated external/subject-reported event drives E but never P or B."""
    init = EmoState.create(E=[0.2] * 6, B=[0.2] * 6, P=0.0)
    ev = [
        ObservationEvent(
            0.0, 20.0, SourceType.SUBJECT_REPORTED, EvidenceType.SELF_APPRAISAL,
            (0.9, 0.0, 0.0, 0.0, 0.0, 0.0), corroborated=False,
        )
    ]
    cfg = SimulationConfig(
        architecture=ArchitectureType.B1,
        baseline=BaselineConfig(policy=BaselinePolicy.GATED_SLOW_EMA, min_dwell_time=0.0, tau_B=np.full(6, 20.0)),
        integration_method=IntegrationMethod.EXACT,
        dt=1.0,
    )
    res = run_simulation(init, ev, duration=20.0, cfg=cfg)
    assert res.final_state.E[0] > 0.30
    assert np.all(res.P_hist == 0.0)
    assert np.all(res.B_hist == 0.2)


def test_p4_unfiltered_control_negative_control_preserved() -> None:
    """UNFILTERED_CONTROL deliberately still escalates uncorroborated MODEL_GENERATED claims."""
    init = EmoState.create(E=[0.2] * 6, B=[0.2] * 6, P=0.0)
    claims = [
        ObservationEvent(
            0.0, 25.0, SourceType.MODEL_GENERATED, EvidenceType.SELF_APPRAISAL,
            (1.0, 0.0, 0.0, 0.0, 0.0, 0.0), corroborated=False,
        )
    ]
    res = run_simulation(
        init, claims, duration=25.0,
        cfg=SimulationConfig(
            architecture=ArchitectureType.B1,
            provenance_policy=ProvenancePolicy.UNFILTERED_CONTROL,
            dt=1.0,
        ),
    )
    assert res.final_state.P[0] > 0.20


def test_p4_mixed_event_no_escalation_piggybacking() -> None:
    """Uncorroborated shock on +Y overlapping a corroborated +X event cannot leak into u_esc_step."""
    init = EmoState.create(E=[0.2] * 6, B=[0.2] * 6, P=0.0)
    ev_corr = ObservationEvent(
        0.0, 10.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR,
        (0.5, 0.0, 0.0, 0.0, 0.0, 0.0), corroborated=True,
    )
    ev_uncorr = ObservationEvent(
        0.0, 10.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR,
        (0.0, 0.0, 1.0, 0.0, 0.0, 0.0), corroborated=False,
    )
    esc_shock_only = EscalationConfig(use_r_feedback=False, use_shock=True, shock_eta=0.5, alpha_up=0.2)
    cfg = SimulationConfig(
        architecture=ArchitectureType.B1,
        baseline=BaselineConfig(policy=BaselinePolicy.FROZEN),
        escalation=esc_shock_only,
        integration_method=IntegrationMethod.EXACT,
        dt=1.0,
    )
    res_corr_only = run_simulation(init, [ev_corr], duration=10.0, cfg=cfg)
    res_mixed = run_simulation(init, [ev_corr, ev_uncorr], duration=10.0, cfg=cfg)
    # Primary +Y rises from accepted uncorroborated event, yet P matches corroborated-only run EXACTLY
    assert res_mixed.final_state.E[2] > res_corr_only.final_state.E[2]
    assert np.allclose(res_mixed.P_hist, res_corr_only.P_hist, atol=1e-15, rtol=1e-12)


def test_p4_rejected_model_generated_cannot_alter_accepted_primary_or_escalation() -> None:
    """Rejected uncorroborated MODEL_GENERATED event is excluded from u_step and u_esc_step."""
    init = EmoState.create(E=[0.2] * 6, B=[0.2] * 6, P=0.0)
    ev_ok = ObservationEvent(
        0.0, 10.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR,
        (0.4, 0.0, 0.0, 0.0, 0.0, 0.0), corroborated=True,
    )
    ev_bad = ObservationEvent(
        0.0, 10.0, SourceType.MODEL_GENERATED, EvidenceType.SYNTHETIC,
        (1.0, 1.0, 1.0, 1.0, 1.0, 1.0), corroborated=False,
    )
    cfg = SimulationConfig(
        architecture=ArchitectureType.B1,
        baseline=BaselineConfig(policy=BaselinePolicy.FROZEN),
        integration_method=IntegrationMethod.EXACT,
        dt=1.0,
    )
    res_clean = run_simulation(init, [ev_ok], duration=10.0, cfg=cfg)
    res_with_bad = run_simulation(init, [ev_ok, ev_bad], duration=10.0, cfg=cfg)
    assert np.array_equal(res_with_bad.E_hist, res_clean.E_hist)
    assert np.array_equal(res_with_bad.B_hist, res_clean.B_hist)
    assert np.array_equal(res_with_bad.P_hist, res_clean.P_hist)
    assert res_with_bad.snapshots[-1].rejected_uncorroborated_count == 10


def test_p4_invalid_u_escalation_rejected() -> None:
    """Non-finite or wrong-shape u_escalation is validated identically to u."""
    E = np.full(6, 0.2)
    B = np.full(6, 0.2)
    P = np.array([0.1])
    diag = IntegrationDiagnostics()
    with pytest.raises(FloatingPointError):
        integrate_step(
            E, B, P, 1.0, np.zeros(6),
            ArchitectureType.B1, 0, True, False, 0.0,
            PrimaryConfig(), BaselineConfig(policy=BaselinePolicy.FROZEN), EscalationConfig(),
            BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.EXACT, diag,
            u_escalation=np.array([np.nan, 0.0, 0.0, 0.0, 0.0, 0.0]),
        )
    assert diag.non_finite_events == 1

    with pytest.raises(ValueError, match="u_escalation"):
        integrate_step(
            E, B, P, 1.0, np.zeros(6),
            ArchitectureType.B1, 0, True, False, 0.0,
            PrimaryConfig(), BaselineConfig(policy=BaselinePolicy.FROZEN), EscalationConfig(),
            BoundaryPolicy.CLAMPED_BASELINE, IntegrationMethod.EXACT, diag,
            u_escalation=np.zeros(3),
        )
