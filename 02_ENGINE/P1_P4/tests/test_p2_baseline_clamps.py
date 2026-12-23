"""P2 regression tests: hard adaptive baseline clamping and bounded headroom defaults."""

from __future__ import annotations

import numpy as np
import pytest

from emo_ai.baselines import BaselineConfig, BaselinePolicy
from emo_ai.coordinates import BoundaryPolicy, compute_relative_excursion
from emo_ai.escalation import EscalationConfig
from emo_ai.integration import IntegrationDiagnostics, IntegrationMethod, integrate_step
from emo_ai.primary_dynamics import PrimaryConfig
from emo_ai.simulation import SimulationConfig, run_simulation
from emo_ai.state import ArchitectureType, EmoState


@pytest.mark.parametrize(
    "bad_pair",
    [(0.0, 0.95), (0.05, 1.0), (0.6, 0.4), (0.5, 0.5), (-0.1, 0.9), (float("nan"), 0.9)],
)
def test_p2_invalid_clamp_interval_rejected(bad_pair: tuple[float, float]) -> None:
    """BaselineConfig enforces finite 0 < clamp_min < clamp_max < 1."""
    with pytest.raises(ValueError, match="clamp"):
        BaselineConfig(clamp_min=bad_pair[0], clamp_max=bad_pair[1])


@pytest.mark.parametrize("method", [IntegrationMethod.EULER, IntegrationMethod.EXACT, IntegrationMethod.RK45])
def test_p2_hard_clamp_enforced_for_adaptive_policies(method: IntegrationMethod) -> None:
    """All adaptive solvers clamp B_next to [clamp_min, clamp_max] and record overshoot if exceeded."""
    base_cfg = BaselineConfig(
        policy=BaselinePolicy.GATED_SLOW_EMA,
        tau_B=np.full(6, 5.0),
        min_dwell_time=0.0,
        min_displacement=0.05,
        clamp_min=0.10,
        clamp_max=0.90,
    )
    E_hi = np.array([0.99, 0.01, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B_start = np.array([0.85, 0.15, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    P = np.array([0.0], dtype=np.float64)
    diag = IntegrationDiagnostics()
    _, B_next, _ = integrate_step(
        E_hi, B_start, P, 40.0, np.zeros(6),
        ArchitectureType.A, 0, False, True, 10.0,
        PrimaryConfig(lambda_0=np.full(6, 1e-12)), base_cfg, EscalationConfig(),
        BoundaryPolicy.CLAMPED_BASELINE, method, diag,
    )
    assert np.all(B_next >= 0.10)
    assert np.all(B_next <= 0.90)
    if method == IntegrationMethod.EULER:
        assert diag.clip_events == 1
        assert "clamp=[0.1000, 0.9000]" in diag.notes[0]


def test_p2_frozen_exempt_from_hard_clamp() -> None:
    """FROZEN policy remains exempt so strict boundary diagnostics (B=0.0 or B=1.0) still work."""
    B_ext = np.array([0.0, 1.0, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    E = np.full(6, 0.5, dtype=np.float64)
    diag = IntegrationDiagnostics()
    _, B_next, _ = integrate_step(
        E, B_ext, np.array([0.0]), 1.0, np.zeros(6),
        ArchitectureType.A, 0, False, True, 100.0,
        PrimaryConfig(), BaselineConfig(policy=BaselinePolicy.FROZEN, clamp_min=0.05, clamp_max=0.95),
        EscalationConfig(), BoundaryPolicy.STRICT_EXACT, IntegrationMethod.EXACT, diag,
    )
    assert B_next[0] == 0.0
    assert B_next[1] == 1.0
    assert diag.clip_events == 0


def test_p2_bounded_headroom_caps_gain_at_20x() -> None:
    """Under CLAMPED_BASELINE([0.05, 0.95]), headroom denominator >= 0.05 caps sensitivity at 20x."""
    E_pos = np.array([0.995, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B_hi = np.array([0.99, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    exc = compute_relative_excursion(E_pos, B_hi, policy=BoundaryPolicy.CLAMPED_BASELINE, clamp_min=0.05, clamp_max=0.95)
    assert exc.effective_B[0] == pytest.approx(0.95)
    assert exc.R_pos[0] == pytest.approx((0.995 - 0.95) / 0.05, abs=1e-12)
    assert exc.R_pos[0] < 1.0
    assert not bool(exc.zero_pos_headroom[0])

    E_neg = np.array([0.005, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B_lo = np.array([0.01, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    exc_neg = compute_relative_excursion(E_neg, B_lo, policy=BoundaryPolicy.CLAMPED_BASELINE, clamp_min=0.05, clamp_max=0.95)
    assert exc_neg.effective_B[0] == pytest.approx(0.05)
    assert exc_neg.R_neg[0] == pytest.approx((0.05 - 0.005) / 0.05, abs=1e-12)
    assert not bool(exc_neg.zero_neg_headroom[0])


def test_p2_architecture_default_boundary_policy_and_override() -> None:
    """Arch A defaults to STRICT_EXACT; B1/B2/B3/C default to CLAMPED_BASELINE; explicit override respected."""
    assert SimulationConfig(architecture=ArchitectureType.A).boundary_policy == BoundaryPolicy.STRICT_EXACT
    for arch in (ArchitectureType.B1, ArchitectureType.B2, ArchitectureType.B3, ArchitectureType.C):
        assert SimulationConfig(architecture=arch).boundary_policy == BoundaryPolicy.CLAMPED_BASELINE
        assert (
            SimulationConfig(architecture=arch, boundary_policy=BoundaryPolicy.STRICT_EXACT).boundary_policy
            == BoundaryPolicy.STRICT_EXACT
        )


def test_p2_snapshot_headroom_matches_configured_clamp_interval() -> None:
    """Snapshot R_pos/R_neg uses BaselineConfig.clamp_min/clamp_max rather than hardcoded 0.05/0.95."""
    init = EmoState.create(E=[0.95, 0.2, 0.2, 0.2, 0.2, 0.2], B=[0.99, 0.2, 0.2, 0.2, 0.2, 0.2])
    cfg = SimulationConfig(
        architecture=ArchitectureType.B1,
        baseline=BaselineConfig(policy=BaselinePolicy.FROZEN, clamp_min=0.10, clamp_max=0.90),
    )
    res = run_simulation(init, [], duration=1.0, cfg=cfg)
    assert res.snapshots[0].R_pos[0] == pytest.approx((0.95 - 0.90) / 0.10, abs=1e-12)
