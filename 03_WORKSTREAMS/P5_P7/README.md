# Emo-AI Mathematical Experiment Laboratory

Reproducible Python experimental environment for formalizing, fuzzing, stress-testing, and comparing candidate mathematical architectures for **Emo-AI** (Coding Directive 001).

## Scope & Rules
- Preserves the canonical **6-coordinate directional state space**:
  `E(t) = [E_+X, E_-X, E_+Y, E_-Y, E_+Z, E_-Z] in [0, 1]^6`
  paired with 6 adaptive baselines `B(t) in [0, 1]^6`.
- Strictly separates **primary-state behavior**, **adaptive baseline migration**, **provenance/evidence gating**, and **experimental escalation architectures** (`A`, `B1`, `B2`, `B3`, `C`).
- Never silently resolves missing or conflicting specification items; unresolved choices are isolated behind explicit configurable policies and documented in `SPECIFICATION_AUDIT.md`.
- No UI, chatbot, or classifier wrapper; built solely to expose mathematical flaws, boundary defects, numerical instabilities, parameter unidentifiability, and architectural trade-offs.

## Repository Layout
```text
emo-ai-lab-p5-p7/
├── README.md
├── SPECIFICATION_AUDIT.md
├── MATHEMATICAL_SPECIFICATION.md
├── EXPERIMENT_PROTOCOL.md
├── pyproject.toml
├── requirements.txt
├── requirements.lock.txt
├── configs/
│   ├── baseline.yaml
│   ├── escalation_global.yaml
│   ├── escalation_axis.yaml
│   ├── escalation_directional.yaml
│   └── escalation_hybrid.yaml
├── src/emo_ai/
│   ├── __init__.py
│   ├── state.py
│   ├── coordinates.py
│   ├── baselines.py
│   ├── primary_dynamics.py
│   ├── escalation.py
│   ├── provenance.py
│   ├── integration.py
│   ├── simulation.py
│   └── metrics.py
├── experiments/
│   ├── cli.py
│   ├── scenarios.py
│   ├── history_experiments.py
│   ├── timestep_analysis.py
│   ├── sensitivity_analysis.py
│   └── architecture_comparison.py
├── tests/
│   ├── test_state_integrity.py
│   ├── test_coordinates.py
│   ├── test_baselines.py
│   ├── test_primary_dynamics.py
│   ├── test_escalation.py
│   ├── test_provenance.py
│   ├── test_numerical_stability.py
│   ├── test_properties.py
│   └── test_stateful_sequences.py
└── results/
    ├── reports/
    ├── counterexamples/
    ├── metrics/
    └── plots/
```

## Quickstart
```bash
cd emo-ai-lab-p5-p7
.venv/bin/pytest -v
.venv/bin/python -m experiments.cli --help
.venv/bin/python -m experiments.cli run-all
```

## Stabilized Defaults (`P1–P7` Working Snapshot)
- **`P1` (`EXACT` solver):** Uses closed-form frozen-coefficient exponential updates for `P` and `B` (holding `E_mid`, `R_pos`, and `u_escalation` constant; displacement gate uses step-start `B`). Preserves `exact_primary_step` for `E` and `EXACT → RK4` fallback when `beta_eff != 0`.
- **`P2` (Adaptive baseline clamps & headroom):** `BaselineConfig` enforces finite `0 < clamp_min < clamp_max < 1`. Non-`FROZEN` policies hard-clamp `B_next` to `[clamp_min, clamp_max]` and log raw extrema. Escalation architectures (`B1/B2/B3/C`) default to `CLAMPED_BASELINE` (`20×` max headroom gain at `[0.05, 0.95]`); Architecture `A` defaults to `STRICT_EXACT`. To reproduce boundary pathologies (`B = 0.0` or `1.0`), explicitly pair `STRICT_EXACT` with `BaselinePolicy.FROZEN`.
- **`P3` (`BOUNDED_HILL` default):** Default `EscalationConfig.modulation_law` is `BOUNDED_HILL` (`delta_lambda_max=0.50`, `delta_kappa_max=0.60`, `k_sat_lambda=0.35`, `k_sat_kappa=0.25`, `hill_n=1.0`, `3.20×` theoretical gain ceiling). Legacy experiment scripts (`feedback_stability.py`, `timestep_analysis.py`, `history_experiments.py`, `architecture_comparison.py`) are explicitly pinned to `ModulationLaw.ORIGINAL`.
- **`P4` (Permission-gated escalation):** Standard provenance policies grant escalation permission only to corroborated events. Accepted primary impulses and escalation-permitted impulses are separate vectors. Escalation drive is filtered coordinate-by-coordinate, so an unrelated uncorroborated coordinate cannot piggyback on a trusted event's gate. `UNFILTERED_CONTROL` remains available solely as a negative control.
- **`P5` (Coordinate-local baseline dwell):** Baseline dwell is a six-element state vector. Each timer advances only while its own coordinate has positive impulse from a baseline-permitted event and meets its local displacement threshold; otherwise that timer resets.
- **`P6` (Strict independence configuration):** `B3` with `require_coordinate_independence=True` rejects nonzero primary `beta_coupling` and mode-1 `W` coupling. B1/C shared escalation and B2 pairwise escalation are explicitly not coordinate-independent.
- **`P7` (Coordinate-local provenance gates):** `permitted_for_escalation` and `permitted_for_baseline` are represented as six-coordinate masks in the simulation path. The test suite exercises R-feedback with mixed corroborated and uncorroborated events.
