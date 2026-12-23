"""P3 regression tests: BOUNDED_HILL default, 3.2x gain ceiling, and historical ORIGINAL pinning."""

from __future__ import annotations

import pathlib
import numpy as np
import pytest

from emo_ai.escalation import EscalationConfig, ModulationLaw, compute_modulated_primary_params
from emo_ai.primary_dynamics import PrimaryConfig
from emo_ai.state import ArchitectureType


LAB_ROOT = pathlib.Path(__file__).resolve().parent.parent


def test_p3_default_modulation_law_and_parameters() -> None:
    """Default EscalationConfig selects BOUNDED_HILL with stabilized reference parameters."""
    cfg = EscalationConfig()
    assert cfg.modulation_law == ModulationLaw.BOUNDED_HILL
    assert cfg.k_sat_lambda == pytest.approx(0.35)
    assert cfg.k_sat_kappa == pytest.approx(0.25)
    assert cfg.hill_n == pytest.approx(1.0)
    assert np.allclose(cfg.delta_lambda_max, 0.50)
    assert np.allclose(cfg.delta_kappa_max, 0.60)


def test_p3_bounded_hill_monotonic_positive_and_gain_ceiling() -> None:
    """Over P in [0, 1], lambda decreases positively, kappa increases, and gain ratio stays <= 3.2x."""
    primary = PrimaryConfig(lambda_0=np.full(6, 0.05), kappa_0=np.full(6, 0.20))
    B = np.full(6, 0.20)
    esc = EscalationConfig()
    base_ratio = 0.20 / 0.05

    prev_lam = float("inf")
    prev_kap = 0.0
    for p_val in np.linspace(0.0, 1.0, 21):
        lam, kap, _, _ = compute_modulated_primary_params(
            primary, B, np.array([p_val]), ArchitectureType.B1, 0, esc
        )
        lam0, kap0 = float(lam[0]), float(kap[0])
        assert lam0 >= 0.05 * 0.50 - 1e-15
        assert lam0 <= prev_lam + 1e-15
        assert kap0 >= prev_kap - 1e-15
        assert (kap0 / lam0) / base_ratio <= 3.20 + 1e-12
        prev_lam, prev_kap = lam0, kap0

    # At P = 1.0 with K_lambda=0.35, K_kappa=0.25, n=1.0
    lam1, kap1, _, _ = compute_modulated_primary_params(
        primary, B, np.array([1.0]), ArchitectureType.B1, 0, esc
    )
    assert lam1[0] == pytest.approx(0.05 * (1.0 - 0.50 * (1.0 / 1.35)), abs=1e-15)
    assert kap1[0] == pytest.approx(0.20 * (1.0 + 0.60 * (1.0 / 1.25)), abs=1e-15)


def test_p3_original_and_all_four_laws_selectable() -> None:
    """All four modulation laws remain explicitly selectable and ORIGINAL formula reproduces exactly."""
    primary = PrimaryConfig(lambda_0=np.full(6, 0.05), kappa_0=np.full(6, 0.20))
    B = np.full(6, 0.20)
    P = np.array([0.8])
    for law in ModulationLaw:
        lam, kap, _, _ = compute_modulated_primary_params(
            primary, B, P, ArchitectureType.B1, 0, EscalationConfig(modulation_law=law)
        )
        assert np.all(np.isfinite(lam)) and np.all(lam > 0.0)
        assert np.all(np.isfinite(kap)) and np.all(kap > 0.0)

    lam_o, kap_o, _, _ = compute_modulated_primary_params(
        primary, B, P, ArchitectureType.B1, 0, EscalationConfig(modulation_law=ModulationLaw.ORIGINAL)
    )
    assert lam_o[0] == pytest.approx(0.05 / (1.0 + 2.0 * 0.8), abs=1e-15)
    assert kap_o[0] == pytest.approx(0.20 * (1.0 + 1.5 * 0.8), abs=1e-15)


def test_p3_historical_scripts_explicitly_pinned_to_original() -> None:
    """Every experiment EscalationConfig passing mod_lambda/mod_kappa explicitly declares modulation_law."""
    import ast

    for rel in (
        "experiments/feedback_stability.py",
        "experiments/timestep_analysis.py",
        "experiments/history_experiments.py",
        "experiments/architecture_comparison.py",
        "experiments/sensitivity_analysis.py",
    ):
        text = (LAB_ROOT / rel).read_text(encoding="utf-8")
        assert "ModulationLaw.ORIGINAL" in text, f"{rel} missing explicit ORIGINAL pin"

    for path in sorted((LAB_ROOT / "experiments").glob("*.py")):
        tree = ast.parse(path.read_text(encoding="utf-8"))
        for node in ast.walk(tree):
            if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == "EscalationConfig":
                kw_names = {k.arg for k in node.keywords if k.arg}
                if ("mod_lambda" in kw_names or "mod_kappa" in kw_names) and "modulation_law" not in kw_names:
                    raise AssertionError(
                        f"{path.name}:{node.lineno} passes mod_lambda/mod_kappa without explicit modulation_law"
                    )
