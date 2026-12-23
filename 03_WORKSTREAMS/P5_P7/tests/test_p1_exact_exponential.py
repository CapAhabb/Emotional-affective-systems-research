"""P1 regression tests: closed-form frozen-coefficient exponential updates in IntegrationMethod.EXACT."""

from __future__ import annotations

import numpy as np
import pytest

from emo_ai.baselines import BaselineConfig, BaselinePolicy
from emo_ai.coordinates import BoundaryPolicy
from emo_ai.escalation import EscalationConfig
from emo_ai.integration import IntegrationDiagnostics, IntegrationMethod, integrate_step
from emo_ai.primary_dynamics import PrimaryConfig
from emo_ai.state import ArchitectureType


def test_p1_large_dt_P_decay_exact() -> None:
    """Large dt with alpha_down*dt = 25 must decay exponentially without stalling or clipping."""
    E = np.full(6, 0.2, dtype=np.float64)
    B = np.full(6, 0.2, dtype=np.float64)
    P = np.array([0.9], dtype=np.float64)
    diag = IntegrationDiagnostics()

    _, _, P_next = integrate_step(
        E, B, P, 500.0, np.zeros(6),
        ArchitectureType.B1, 0, False, False, 0.0,
        PrimaryConfig(), BaselineConfig(policy=BaselinePolicy.FROZEN),
        EscalationConfig(alpha_down=0.05),
        BoundaryPolicy.STRICT_EXACT, IntegrationMethod.EXACT, diag,
    )
    assert diag.clip_events == 0
    assert P_next[0] == pytest.approx(0.9 * np.exp(-25.0), abs=1e-15, rel=1e-12)


def test_p1_large_dt_B_migration_exact_and_no_self_closing_gate() -> None:
    """Large dt gated migration moves B analytically toward E_mid and does not self-close via B_mid."""
    # Hold E nearly fixed via ultra-slow lambda_0 so E_mid == 0.8 matches analytical check
    E = np.array([0.8, 0.2, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B = np.full(6, 0.2, dtype=np.float64)
    P = np.array([0.0], dtype=np.float64)
    base_cfg = BaselineConfig(
        policy=BaselinePolicy.GATED_SLOW_EMA,
        tau_B=np.full(6, 10.0),
        min_dwell_time=0.0,
        min_displacement=0.10,
    )
    diag = IntegrationDiagnostics()
    E_next, B_next, _ = integrate_step(
        E, B, P, 50.0, np.zeros(6),
        ArchitectureType.A, 0, False, True, 10.0,
        PrimaryConfig(lambda_0=np.full(6, 1e-12)), base_cfg, EscalationConfig(),
        BoundaryPolicy.STRICT_EXACT, IntegrationMethod.EXACT, diag,
    )
    e_mid0 = 0.5 * (E[0] + E_next[0])
    expected_b0 = e_mid0 + (B[0] - e_mid0) * np.exp(-50.0 / 10.0)
    assert diag.clip_events == 0
    assert B_next[0] == pytest.approx(expected_b0, abs=1e-14, rel=1e-12)
    assert B_next[1] == pytest.approx(0.2, abs=0.0)


def test_p1_bounded_anchor_closed_gate_restoration() -> None:
    """With migration gate closed (permitted_base=False), BOUNDED_ANCHOR restores analytically."""
    E = np.full(6, 0.8, dtype=np.float64)
    B = np.full(6, 0.65, dtype=np.float64)
    P = np.array([0.0], dtype=np.float64)
    base_cfg = BaselineConfig(
        policy=BaselinePolicy.BOUNDED_ANCHOR,
        tau_B=np.full(6, 100.0),
        tau_anchor=np.full(6, 20.0),
        B_anchor=np.full(6, 0.25),
        min_dwell_time=30.0,
    )
    diag = IntegrationDiagnostics()
    _, B_next, _ = integrate_step(
        E, B, P, 100.0, np.zeros(6),
        ArchitectureType.A, 0, False, False, 0.0,
        PrimaryConfig(), base_cfg, EscalationConfig(),
        BoundaryPolicy.STRICT_EXACT, IntegrationMethod.EXACT, diag,
    )
    expected = 0.25 + (0.65 - 0.25) * np.exp(-100.0 / 20.0)
    assert diag.clip_events == 0
    assert np.allclose(B_next, expected, atol=1e-15, rtol=1e-12)


def test_p1_frozen_baseline_invariance_and_alpha_up_zero() -> None:
    """FROZEN baseline stays bit-identical; alpha_up=0 decays cleanly without division errors."""
    E = np.array([0.7, 0.3, 0.2, 0.2, 0.2, 0.2], dtype=np.float64)
    B = np.full(6, 0.2, dtype=np.float64)
    P = np.array([0.6], dtype=np.float64)
    diag = IntegrationDiagnostics()
    _, B_next, P_next = integrate_step(
        E, B, P, 25.0, np.array([0.9, 0.0, 0.0, 0.0, 0.0, 0.0]),
        ArchitectureType.C, 1, True, True, 999.0,
        PrimaryConfig(), BaselineConfig(policy=BaselinePolicy.FROZEN),
        EscalationConfig(alpha_up=0.0, alpha_down=0.05, alpha_down_mode1=0.02),
        BoundaryPolicy.STRICT_EXACT, IntegrationMethod.EXACT, diag,
    )
    assert np.array_equal(B_next, B)
    assert P_next[0] == pytest.approx(0.6 * np.exp(-0.02 * 25.0), abs=1e-15, rel=1e-12)


def test_p1_b2_b3_vector_decay_and_small_dt_rk45_convergence() -> None:
    """B2 (3D) and B3 (6D) decay analytically at large dt and agree closely with RK45 at small dt."""
    E = np.full(6, 0.25, dtype=np.float64)
    B = np.full(6, 0.20, dtype=np.float64)
    u = np.array([0.4, 0.1, 0.0, 0.2, 0.0, 0.0], dtype=np.float64)
    for arch, dim in ((ArchitectureType.B2, 3), (ArchitectureType.B3, 6)):
        P0 = np.linspace(0.2, 0.8, dim)
        # B3 requires explicit coordinate-local escalation and baseline permission masks.
        permitted_esc = np.ones(6, dtype=bool) if arch == ArchitectureType.B3 else False
        permitted_base = np.zeros(6, dtype=bool) if arch == ArchitectureType.B3 else False
        base_dwell = np.zeros(6, dtype=np.float64) if arch == ArchitectureType.B3 else 0.0
        diag_big = IntegrationDiagnostics()
        _, _, P_big = integrate_step(
            E, B, P0, 100.0, np.zeros(6), arch, 0, permitted_esc, permitted_base, base_dwell,
            PrimaryConfig(), BaselineConfig(policy=BaselinePolicy.FROZEN),
            EscalationConfig(alpha_down=0.03),
            BoundaryPolicy.STRICT_EXACT, IntegrationMethod.EXACT, diag_big,
        )
        assert diag_big.clip_events == 0
        assert np.allclose(P_big, P0 * np.exp(-3.0), atol=1e-15, rtol=1e-12)

        diag_ex = IntegrationDiagnostics()
        diag_rk = IntegrationDiagnostics()
        out_ex = integrate_step(
            E, B, P0, 0.05, u, arch, 0, permitted_esc, permitted_base, base_dwell,
            PrimaryConfig(), BaselineConfig(policy=BaselinePolicy.FROZEN), EscalationConfig(),
            BoundaryPolicy.STRICT_EXACT, IntegrationMethod.EXACT, diag_ex,
        )
        out_rk = integrate_step(
            E, B, P0, 0.05, u, arch, 0, permitted_esc, permitted_base, base_dwell,
            PrimaryConfig(), BaselineConfig(policy=BaselinePolicy.FROZEN), EscalationConfig(),
            BoundaryPolicy.STRICT_EXACT, IntegrationMethod.RK45, diag_rk,
        )
        for a, b in zip(out_ex, out_rk):
            assert np.allclose(a, b, atol=1e-5)
