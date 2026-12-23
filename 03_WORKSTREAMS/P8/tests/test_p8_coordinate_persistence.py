import numpy as np
import pytest

from emo_ai.integration import IntegrationDiagnostics, IntegrationMethod, integrate_step
from emo_ai.primary_dynamics import PrimaryConfig
from emo_ai.baselines import BaselineConfig, BaselinePolicy
from emo_ai.escalation import EscalationConfig
from emo_ai.coordinates import BoundaryPolicy
from emo_ai.provenance import EvidenceType, ObservationEvent, SourceType
from emo_ai.simulation import P8Config, SimulationConfig, run_simulation
from emo_ai.state import ArchitectureType, EmoState


def ev(coord, start, end, magnitude=0.8):
    impulse = np.zeros(6); impulse[coord] = magnitude
    return ObservationEvent(start, end, SourceType.EXTERNAL_OBSERVED, EvidenceType.SENSOR,
                            tuple(impulse), corroborated=True, event_id=f"p8-{coord}-{start}")


def cfg(method=IntegrationMethod.RK4, **kwargs):
    return SimulationConfig(
        architecture=ArchitectureType.B3, integration_method=method, dt=0.25,
        baseline=BaselineConfig(policy=BaselinePolicy.FROZEN),
        require_coordinate_independence=True, **kwargs)


@pytest.mark.parametrize("method", list(IntegrationMethod))
def test_p8_changes_cooldown_only_and_not_active_input_peak(method):
    base = PrimaryConfig()
    args = (np.full(6, 0.7), np.full(6, 0.2), np.zeros(6), 0.2,
            np.array([0.5, 0.0, 0.0, 0.0, 0.0, 0.0]), ArchitectureType.B3, 0,
            np.zeros(6, dtype=bool), np.zeros(6, dtype=bool), np.zeros(6), base,
            BaselineConfig(policy=BaselinePolicy.FROZEN), EscalationConfig(),
            BoundaryPolicy.CLAMPED_BASELINE, method, IntegrationDiagnostics())
    control = integrate_step(*args, p8_level=np.zeros(6, dtype=int))
    p8 = integrate_step(*args, p8_level=np.array([2, 2, 2, 2, 2, 2]))
    # Active coordinate is unchanged; inactive coordinates recover more slowly.
    assert p8[0][0] == pytest.approx(control[0][0], abs=1e-8)
    assert p8[0][1] > control[0][1]


def test_p8_level_hysteresis_is_coordinate_local_and_bounded():
    state = EmoState.create(E=[0.8, 0.2, 0.2, 0.2, 0.2, 0.2], B=[0.2] * 6)
    p8 = P8Config(enabled=True, high_mark=np.full(6, 0.7), low_mark=np.full(6, 0.4), high_dwell_time=1.0)
    result = run_simulation(state, [], 3.0, cfg(p8=p8))
    assert result.final_state.p8_level.tolist() == [2, 0, 0, 0, 0, 0]
    assert np.all(result.final_state.p8_level <= 2)


def test_p8_level_steps_down_below_low_mark():
    state = EmoState.create(E=[0.2] * 6, B=[0.2] * 6, p8_level=[2, 1, 0, 0, 0, 0])
    p8 = P8Config(enabled=True)
    result = run_simulation(state, [], 0.5, cfg(p8=p8))
    assert result.final_state.p8_level.tolist() == [0, 0, 0, 0, 0, 0]


def test_p8_disabled_preserves_legacy_trajectory():
    state = EmoState.create(E=[0.8, 0.2, 0.2, 0.2, 0.2, 0.2], B=[0.2] * 6)
    off = run_simulation(state, [], 5.0, cfg())
    explicit_off = run_simulation(state, [], 5.0, cfg(p8=P8Config(enabled=False)))
    np.testing.assert_array_equal(off.E_hist, explicit_off.E_hist)


def test_p8_config_rejects_overlapping_or_invalid_thresholds():
    with pytest.raises(ValueError, match="thresholds"):
        P8Config(low_mark=np.full(6, 0.8), high_mark=np.full(6, 0.7))


def test_state_rejects_p8_levels_outside_integer_0_to_2():
    with pytest.raises(ValueError, match="p8_level"):
        EmoState.create(E=[0.2] * 6, B=[0.2] * 6, p8_level=[0, 1, 2, 3, 0, 0])


def test_p8_does_not_create_cross_coordinate_coupling():
    state = EmoState.create(E=[0.8, 0.2, 0.2, 0.2, 0.2, 0.2], B=[0.2] * 6)
    enabled = run_simulation(state, [], 3.0, cfg(p8=P8Config(enabled=True, high_dwell_time=0.5)))
    disabled = run_simulation(state, [], 3.0, cfg())
    assert enabled.final_state.p8_level.tolist() == [2, 0, 0, 0, 0, 0]
    np.testing.assert_allclose(enabled.E_hist[:, 1:], disabled.E_hist[:, 1:], atol=1e-12, rtol=0)
    np.testing.assert_allclose(enabled.P_hist, disabled.P_hist, atol=1e-12, rtol=0)


def test_p8_level_two_eventually_cools_and_returns_to_level_zero():
    state = EmoState.create(E=[0.8] + [0.2] * 5, B=[0.2] * 6, p8_level=[2, 0, 0, 0, 0, 0])
    result = run_simulation(state, [], 1000.0, cfg(p8=P8Config(enabled=True)))
    assert result.final_state.E[0] < 0.4
    assert result.final_state.p8_level[0] == 0
    assert result.final_state.E[0] >= result.final_state.B[0]


def test_p8_level_history_is_recorded_per_coordinate():
    state = EmoState.create(E=[0.8, 0.2, 0.2, 0.2, 0.2, 0.2], B=[0.2] * 6)
    result = run_simulation(state, [], 2.0, cfg(p8=P8Config(enabled=True, high_dwell_time=0.5)))
    assert result.p8_level_hist.shape == (len(result.t_hist), 6)
    assert result.p8_level_hist[-1].tolist() == [2, 0, 0, 0, 0, 0]
    assert result.snapshots[-1].p8_level == (2, 0, 0, 0, 0, 0)
    assert len(result.snapshots[-1].p8_high_dwell_time) == 6
