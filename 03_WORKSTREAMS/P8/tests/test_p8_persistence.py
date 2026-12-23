"""P8 coordinate-local persistence gates and cooldown invariants."""

import numpy as np
import pytest

from emo_ai.baselines import BaselineConfig, BaselinePolicy
from emo_ai.integration import IntegrationDiagnostics, IntegrationMethod, integrate_step
from emo_ai.primary_dynamics import PrimaryConfig
from emo_ai.simulation import P8Config, SimulationConfig, run_simulation
from emo_ai.state import ArchitectureType, EmoState
from emo_ai.provenance import EvidenceType, ObservationEvent, SourceType


def p8_config(method=IntegrationMethod.EXACT, p8=None, **kwargs):
    return SimulationConfig(
        architecture=ArchitectureType.B3,
        integration_method=method,
        dt=1.0,
        primary=PrimaryConfig(lambda_0=np.full(6, 0.05), kappa_0=np.full(6, 0.20)),
        baseline=BaselineConfig(policy=BaselinePolicy.FROZEN),
        require_coordinate_independence=True,
        p8=p8 or P8Config(enabled=True, high_mark=np.full(6, 0.70),
                          low_mark=np.full(6, 0.40), high_dwell_time=2.0),
        **kwargs,
    )


@pytest.mark.parametrize("method", list(IntegrationMethod))
def test_p8_does_not_change_active_input_response(method):
    E = np.full(6, 0.9)
    B = np.full(6, 0.2)
    P = np.zeros(6)
    u = np.array([0.8, 0, 0, 0, 0, 0], dtype=float)
    common = (E, B, P, 1.0, u, ArchitectureType.B3, 0,
              np.zeros(6, dtype=bool), np.zeros(6, dtype=bool),
              np.zeros(6), PrimaryConfig(), BaselineConfig(policy=BaselinePolicy.FROZEN),
              p8_config().escalation, p8_config().boundary_policy, method)
    baseline = integrate_step(*common, IntegrationDiagnostics())
    persisted = integrate_step(*common, IntegrationDiagnostics(),
                               p8_level=np.full(6, 2, dtype=np.int64))
    assert persisted[0][0] == pytest.approx(baseline[0][0], abs=1e-8)
    # Other coordinates have no supporting input and therefore cool more slowly.
    assert persisted[0][1] > baseline[0][1]


def test_p8_hysteresis_escalates_locally_after_continuous_high_dwell():
    initial = EmoState.create(
        E=[0.9, 0.2, 0.2, 0.2, 0.2, 0.2],
        B=[0.9, 0.2, 0.2, 0.2, 0.2, 0.2],
    )
    cfg = p8_config()
    result = run_simulation(initial, [], duration=2.0, cfg=cfg)
    assert result.final_state.p8_level.tolist() == [1, 0, 0, 0, 0, 0]
    assert result.final_state.p8_high_dwell_time[0] == pytest.approx(0.0)


def test_p8_level_steps_down_below_low_mark_and_is_bounded():
    initial = EmoState.create(
        E=[0.2] * 6, B=[0.2] * 6, p8_level=[2, 1, 0, 2, 1, 0]
    )
    result = run_simulation(initial, [], duration=1.0, cfg=p8_config())
    assert result.final_state.p8_level.tolist() == [1, 0, 0, 1, 0, 0]


def test_p8_cooldown_multiplier_is_1x_2x_4x_and_coordinate_local():
    E = np.full(6, 0.9)
    B = np.full(6, 0.2)
    levels = np.array([0, 1, 2, 0, 1, 2], dtype=np.int64)
    cfg = p8_config()
    result = run_simulation(
        EmoState.create(E=E, B=B, p8_level=levels), [], duration=10.0, cfg=cfg
    )
    assert result.final_state.E[0] < result.final_state.E[1] < result.final_state.E[2]
    assert result.final_state.E[3] == pytest.approx(result.final_state.E[0])
    assert result.final_state.E[4] == pytest.approx(result.final_state.E[1])
    assert result.final_state.E[5] == pytest.approx(result.final_state.E[2])


def test_p8_level_two_eventually_recovers_under_zero_input():
    initial = EmoState.create(
        E=[0.9] * 6, B=[0.2] * 6, p8_level=[2] * 6
    )
    cfg = p8_config()
    result = run_simulation(initial, [], duration=1000.0, cfg=cfg)
    assert np.all(result.final_state.E < initial.E)
    assert np.all(result.final_state.E >= initial.B)
    assert np.all(result.final_state.E - initial.B < 0.01)


def test_p8_config_rejects_overlapping_or_reversed_hysteresis_marks():
    with pytest.raises(ValueError, match="thresholds"):
        P8Config(high_mark=np.full(6, 0.4), low_mark=np.full(6, 0.4))


def test_p8_levels_are_integer_and_clamped_to_supported_domain():
    with pytest.raises(ValueError, match="p8_level"):
        EmoState.create(E=[0.2] * 6, B=[0.2] * 6, p8_level=[3] * 6)
    with pytest.raises(ValueError, match="p8_level"):
        EmoState.create(E=[0.2] * 6, B=[0.2] * 6, p8_level=[0.5] * 6)


@pytest.mark.parametrize("level", [0, 1, 2])
def test_exact_cooldown_matches_p8_decay_multiplier(level):
    from emo_ai.escalation import EscalationConfig
    from emo_ai.coordinates import BoundaryPolicy

    E = np.full(6, 0.9)
    B = np.full(6, 0.2)
    lam = 0.05
    primary = PrimaryConfig(lambda_0=np.full(6, lam), kappa_0=np.zeros(6))
    baseline = BaselineConfig(policy=BaselinePolicy.FROZEN)
    result = integrate_step(
        E, B, np.zeros(6), 10.0, np.zeros(6), ArchitectureType.B3, 0,
        np.zeros(6, dtype=bool), np.zeros(6, dtype=bool), np.zeros(6),
        primary, baseline, EscalationConfig(), BoundaryPolicy.CLAMPED_BASELINE,
        IntegrationMethod.EXACT, IntegrationDiagnostics(),
        p8_level=np.full(6, level, dtype=np.int64),
    )
    expected = B + (E - B) * np.exp(-lam * (0.5 ** level) * 10.0)
    np.testing.assert_allclose(result[0], expected, atol=1e-12, rtol=0)
