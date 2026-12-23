"""Coordinate-local provenance, dwell, and strict B3 independence contract."""

import numpy as np
import pytest

from emo_ai.baselines import BaselineConfig, BaselinePolicy
from emo_ai.escalation import EscalationConfig, compute_escalation_derivative
from emo_ai.integration import IntegrationDiagnostics, IntegrationMethod, integrate_step
from emo_ai.primary_dynamics import PrimaryConfig
from emo_ai.coordinates import BoundaryPolicy
from emo_ai.provenance import EvidenceType, ObservationEvent, SourceType
from emo_ai.simulation import SimulationConfig, run_simulation
from emo_ai.state import ArchitectureType, EmoState


def event(coord, value, event_id, *, corroborated=True):
    a = np.zeros(6); a[coord] = value
    return ObservationEvent(
        0.0, 12.0, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR,
        tuple(a), corroborated=corroborated, event_id=event_id,
    )


def config(method=IntegrationMethod.RK4, **kwargs):
    kwargs.setdefault("escalation", EscalationConfig(use_r_feedback=True, use_shock=True, use_coincidence=True))
    return SimulationConfig(
        architecture=ArchitectureType.B3, integration_method=method, dt=0.5,
        require_coordinate_independence=True, **kwargs,
    )


@pytest.mark.parametrize("method", list(IntegrationMethod))
@pytest.mark.parametrize("coord", range(6))
def test_single_coordinate_input_leaves_other_five_E_B_P_trajectories_unchanged(method, coord):
    state = EmoState.create(E=[0.2] * 6, B=[0.2] * 6, P=[0.15] * 6)
    cfg = config(method)
    changed = run_simulation(state, [event(coord, 0.9, f"only-{coord}")], 12.0, cfg)
    control = run_simulation(state, [], 12.0, cfg)
    other = [i for i in range(6) if i != coord]
    np.testing.assert_allclose(changed.E_hist[:, other], control.E_hist[:, other], atol=1e-12, rtol=0)
    np.testing.assert_allclose(changed.B_hist[:, other], control.B_hist[:, other], atol=1e-12, rtol=0)
    np.testing.assert_allclose(changed.P_hist[:, other], control.P_hist[:, other], atol=1e-12, rtol=0)


@pytest.mark.parametrize("architecture,initial_p", [
    (ArchitectureType.B1, 0.0), (ArchitectureType.B2, [0.0, 0.0, 0.0]),
    (ArchitectureType.B3, [0.0] * 6), (ArchitectureType.C, 0.0),
])
def test_trusted_event_on_one_coordinate_cannot_unlock_untrusted_R_feedback_elsewhere(architecture, initial_p):
    state = EmoState.create(E=[0.2] * 6, B=[0.2] * 6, P=initial_p)
    cfg = SimulationConfig(architecture=architecture, dt=0.5,
        baseline=BaselineConfig(policy=BaselinePolicy.FROZEN),
        escalation=EscalationConfig(use_r_feedback=True, use_shock=True, shock_eta=0.5))
    trusted_x = event(0, 0.8, "trusted-x", corroborated=True)
    untrusted_minus_z = event(5, 0.95, "untrusted-minus-z", corroborated=False)
    mixed = run_simulation(state, [trusted_x, untrusted_minus_z], 12.0, cfg)
    trusted_only = run_simulation(state, [trusted_x], 12.0, cfg)
    np.testing.assert_allclose(mixed.P_hist, trusted_only.P_hist, atol=1e-12, rtol=0)
    assert np.max(mixed.E_hist[:, 5]) > np.max(trusted_only.E_hist[:, 5])


def test_baseline_dwell_is_coordinate_local():
    state = EmoState.create(E=[0.8, 0.2, 0.2, 0.2, 0.2, 0.8], B=[0.2] * 6)
    cfg = SimulationConfig(architecture=ArchitectureType.A, dt=1.0,
        baseline=BaselineConfig(policy=BaselinePolicy.GATED_SLOW_EMA, min_dwell_time=2.0,
            min_displacement=0.1, tau_B=np.full(6, 10.0)))
    result = run_simulation(state, [event(0, 0.8, "trusted-plus-x")], 5.0, cfg)
    assert result.final_state.baseline_dwell_time[0] == pytest.approx(5.0)
    assert result.final_state.baseline_dwell_time[5] == 0.0
    assert result.final_state.B[0] > state.B[0]
    assert result.final_state.B[5] == pytest.approx(state.B[5])


def test_b3_rejects_scalar_escalation_permission():
    with pytest.raises(ValueError, match="coordinate-local"):
        compute_escalation_derivative(
            np.zeros(6), np.ones(6), np.ones(6), ArchitectureType.B3, 0, True,
            EscalationConfig(use_r_feedback=True),
        )


def test_b3_integrator_rejects_scalar_baseline_permission():
    with pytest.raises(ValueError, match="permitted_base.*coordinate-local"):
        integrate_step(
            np.full(6, 0.5), np.full(6, 0.2), np.zeros(6), 1.0, np.zeros(6),
            ArchitectureType.B3, 0, np.zeros(6, dtype=bool), True, np.zeros(6),
            PrimaryConfig(), BaselineConfig(), EscalationConfig(), BoundaryPolicy.CLAMPED_BASELINE,
            IntegrationMethod.RK4, IntegrationDiagnostics(),
        )


def test_independence_contract_rejects_shared_architectures():
    for arch in (ArchitectureType.A, ArchitectureType.B1, ArchitectureType.B2, ArchitectureType.C):
        with pytest.raises(ValueError, match="requires ArchitectureType.B3"):
            SimulationConfig(architecture=arch, require_coordinate_independence=True)


def test_independence_contract_rejects_nonzero_primary_coupling():
    beta = np.zeros((6, 6)); beta[0, 5] = 0.01
    with pytest.raises(ValueError, match="beta_coupling"):
        config(primary=PrimaryConfig(beta_coupling=beta))


def test_independence_contract_rejects_nonzero_mode1_coupling():
    W = np.zeros((6, 6)); W[0, 5] = 0.01
    with pytest.raises(ValueError, match="mode1_coupling"):
        config(escalation=EscalationConfig(mode1_coupling=W))
