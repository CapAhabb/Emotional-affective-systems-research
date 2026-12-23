# Emo-AI — Directive 005.1 Complete Combined Bundle (Parts 1–5)

Combined copy of all five Directive 005.1 read-only audit files in order:

1. **Part 1 of 5 — Context, Architecture & Repository Baseline** (`DIRECTIVE_005_1_PART_1_BASELINE.md`)
2. **Part 2 of 5 — Reassessment of Previously Identified Simulation Defects** (`DIRECTIVE_005_1_PART_2_DEFECT_REASSESSMENT.md`)
3. **Part 3 of 5 — Independent Numerical Verification and Stress Testing** (`DIRECTIVE_005_1_PART_3_NUMERICAL_VERIFICATION.md`)
4. **Part 4 of 5 — Observer Architecture, Experiment Validity & Reproducibility** (`DIRECTIVE_005_1_PART_4_OBSERVER_VALIDITY_REPRO.md`)
5. **Part 5 of 5 — Final Consolidated Re-Audit Report** (`DIRECTIVE_005_1_REAUDIT_REPORT.md`)

---


<!-- BEGIN FILE: DIRECTIVE_005_1_PART_1_BASELINE.md -->

# Emo-AI — Directive 005.1 (Part 1 of 5): Context, Architecture & Repository Baseline

**Repository:** `/app/applet/emo-ai-lab`  
**Audit Type:** Strictly read-only (`Modification authorization: NONE`)  
**Canonical v0.1 Authority Applied:** December 18, 2026 design resolution — 3 paired axes (`X, Y, Z`), 6 independent directional state coordinates `E(t) = [E+X, E-X, E+Y, E-Y, E+Z, E-Z] in [0, 1]^6`, 6 adaptive baselines `B(t) in [0, 1]^6`, non-canceling. Twelve dimensions are **not** part of canonical v0.1. Recursive Adaptive State Spaces are a separate unauthorized research extension.  
**Pre/Post Read-Only Check:** `76` files recorded before and after inspection; **exact SHA-256 manifest match (`True`)**. Zero files created or modified inside `/app/applet/emo-ai-lab/`.

---

## 1. Objectives Assessment (001 — Answers at Part 1 Baseline)

| # | Objective Question | Part 1 Status | Concise Finding |
| :- | :--- | :--- | :--- |
| 1 | Does the corrected architecture change Directive 005 findings? | **Clarifies #1 only; execution findings unchanged** | Removes the 6-vs-12 *architectural ambiguity* raised in Directive 005 (now closed conceptually as 6 coordinates). Does **not** change the absence of an intuitive observer layer or any simulation/integration/provenance defect. |
| 2 | Does `B1` conform to the six-coordinate architecture? | **Conforming (geometry & non-cancellation)** | `dim(E) = 6`, `dim(B) = 6`, `dim(P) = 1`, ordering `(+X, -X, +Y, -Y, +Z, -Z)`, opposing activations never cancel. |
| 3 | Does documentation record the Dec 18, 2026 decision? | **Incomplete** | Docs use the 6-coordinate model per Directive 001, but do **not** record the Dec 18, 2026 design resolution or the exclusion of Recursive Adaptive State Spaces. |
| 4 | Do implementation defects remain? | **Yes (unchanged from Directive 005)** | `build_time_grid(custom_times)`, `RK4`/`RK45` baseline dwell double-advance, `EXACT` midpoint-Euler `B`/`P` update, silent `EXACT -> RK4` fallback, `B_next` clip omission, `NaN` `u` bypassing `non_finite_events`, and silent `P_init`/`mode` resets remain present (no modifications authorized). |
| 5 | Can numerical behavior be independently verified? | **Yes (environment active)** | Exact pinned packages from `requirements.lock.txt` run in `/tmp/d005_venv` (outside repo) with `PYTHONDONTWRITEBYTECODE=1`. *(Tests deferred/covered in later directive parts; Directive 005 ran `41 passed, 1 deselected`.)* |
| 6 | Do previous research results remain valid? | **Mixed (unchanged from Directive 005)** | `Opt4` and `ZeroOracle_Eopt4` unaffected by 6-coord/12-channel resolution or `P7 custom_times`; `P7` standalone & subsets with `P7`, `SC11`, and large-`dt` `EXACT` claims remain impacted until corrected. |
| 7 | Is the repository ready for controlled corrections? | **Pending later directive parts & authorization** | Baseline hashes and read-only guardrails are established; no Git repo exists, so external snapshots/manifests must track changes when authorized. |

---

## 2. Repository Baseline & Environment Inventory (002)

- **Repository Path:** `/app/applet/emo-ai-lab`
- **Git Availability:** **Absent** (no `.git` in `emo-ai-lab/` or `/app/applet/`; `get_reproducibility_metadata()` reports `"git_commit": "no_git_repo"`). No commit history or revisions invented.
- **Total Tracked Files (excluding `.venv`, `__pycache__`, `.pytest_cache`, `.git`, `.hypothesis`):** **`76`**
  - Root docs & manifests: `14` (`11` `*.md`, `pyproject.toml`, `requirements.txt`, `requirements.lock.txt`)
  - `configs/`: `6` (`5` core YAMLs + `configs/experiments/directive_003.yaml`)
  - `src/emo_ai/`: `10` Python modules
  - `experiments/`: `14` Python modules (including `__init__.py`)
  - `tests/`: `12` Python test modules
  - `results/`: `20` artifacts (`2` counterexample JSONs, `11` metrics JSONs, `7` PNG plots)
- **Combined Engine SHA-256 (`src/emo_ai/*.py`, matching `simulation.py:51–57`):**
  - Full: `8b0a88a388d7ae2907b861c74e040ed4be42f9fb4d4897b8f09da50866e21e8b`
  - Prefix (16-char): `8b0a88a388d7ae29`
- **Python & Test Environment:**
  - Isolated venv: `/tmp/d005_venv/bin/python` — **Python `3.11.2`** (system `/usr/bin/python3` is also `3.11.2` without scientific packages)
  - Installed versions: `numpy==2.4.6`, `scipy==1.17.1`, `hypothesis==6.177.1`, `pytest==8.4.2`, `SALib==1.6.0`, `PyYAML==6.0.5`, `matplotlib==3.11.2`, `pandas==3.1.2`
  - Safe temporary location outside repository: `/tmp/` (pre-audit manifest saved to `/tmp/d005_1_pre_manifest.json`).

### 2.1 Core Source-File SHA-256 Hashes (`src/emo_ai/`)

| File | Bytes | Full SHA-256 |
| :--- | ---: | :--- |
| `src/emo_ai/__init__.py` | 1,255 | `6897742598d638666f9d34dddbeece425c12627649707f22186f02a201f2dfbd` |
| `src/emo_ai/baselines.py` | 2,830 | `7c608f762877bd55368f65b77a31d4592fdfc9b6266cde923cfafc119cbfa025` |
| `src/emo_ai/coordinates.py` | 4,675 | `f7e69743274ce9cb5d1b80565b23b23ba27a5fca374d784dcf7b2e4866992bd6` |
| `src/emo_ai/escalation.py` | 11,095 | `9ab5332fbb430b3e49c5bed6de020cef2e626e9ecc2e17bfbfc51a30d5303d5c` |
| `src/emo_ai/integration.py` | 7,431 | `26f431388578b2e162b54483dab49ec6f382341768918f549a8d1a7bc64dfc17` |
| `src/emo_ai/metrics.py` | 2,289 | `b1d340b1d9036e03b926c1601d79050fe4c3918c18c4776355a4d3d5b9e22ba2` |
| `src/emo_ai/primary_dynamics.py` | 3,145 | `1d330c2c9af13fbb31a9a336147aec41d71ddcd70b2e386b31a34214c40badc6` |
| `src/emo_ai/provenance.py` | 4,423 | `94e74486a0dde6c1636442e258e0fa2d7b38a00c0575e6ab1bb23e6f87e53049` |
| `src/emo_ai/simulation.py` | 9,193 | `baced9de6acfd1908db8c52144d948ae753572357a51104c8745e6bb77af1b5a` |
| `src/emo_ai/state.py` | 4,490 | `3ff4fcd033fc5452628b3608c95758e6e0a86db9721a535c75bb7fe7bdab79a8` |

### 2.2 Complete Repository File Inventory (`76` Files, `sha256[:12]`)

<details>
<summary>Expand all 76 files with sizes and SHA-256 prefixes</summary>

```text
EXCITATION_PROTOCOL_DESIGN.md | 7031 | e2bb293e4d41
EXPERIMENT_DIRECTIVE_002_BASELINE.md | 9759 | 41684d406c92
EXPERIMENT_PROTOCOL.md | 4590 | d76e409a21ea
EXPERIMENT_REPORT.md | 21503 | 0fa86911944e
EXPERIMENT_REPORT_002.md | 8079 | d42e59aa1c72
EXPERIMENT_REPORT_003.md | 20656 | c7ddf9d5dfcf
FEEDBACK_STABILITY_ANALYSIS.md | 7056 | 358d67efbcb6
MATHEMATICAL_SPECIFICATION.md | 9842 | a1b45f217a90
PARAMETER_IDENTIFIABILITY_ANALYSIS.md | 8104 | 2cef3cdda6c5
README.md | 2625 | 52b8b6538c6a
SPECIFICATION_AUDIT.md | 9016 | 04cabeccbd9c
configs/baseline.yaml | 402 | d06f4793fc3a
configs/escalation_axis.yaml | 513 | 7466117b4076
configs/escalation_directional.yaml | 512 | c25e8bb13818
configs/escalation_global.yaml | 513 | 30c2743399b0
configs/escalation_hybrid.yaml | 683 | bce12e4ecd3e
configs/experiments/directive_003.yaml | 1871 | 1a58491b46c7
experiments/__init__.py | 83 | 9aa0d21aed56
experiments/architecture_comparison.py | 8964 | 0fb82d771adf
experiments/cli.py | 2920 | 40095a01551e
experiments/d003_exp_a_initial_conditions.py | 16610 | ccde3958eac0
experiments/d003_exp_b_stability_surface.py | 15744 | 6c6fb9f50858
experiments/d003_exp_c_protocol_opt.py | 16510 | b8e991490574
experiments/d003_exp_d_identifiability_levels.py | 11479 | c78031c63890
experiments/excitation_protocols.py | 6133 | 2dd11d2359b4
experiments/feedback_stability.py | 12319 | 9aeb47266903
experiments/history_experiments.py | 8404 | 0ba33a235734
experiments/identifiability_analysis.py | 18794 | 39bb57104966
experiments/scenarios.py | 14020 | c259a73aaa85
experiments/sensitivity_analysis.py | 5203 | 87f5b243be42
experiments/timestep_analysis.py | 4280 | 2ab456997fb9
pyproject.toml | 549 | f2f061346972
requirements.lock.txt | 381 | 83596e61b8d6
requirements.txt | 110 | 8ae41b8cf0e7
results/counterexamples/ce_stiff_euler_clipping.json | 625 | 4b1b504052cf
results/counterexamples/ce_unfiltered_self_reinforcement.json | 747 | a9d0656762a2
results/metrics/20261218T014733Z_951911_scenarios.json | 23393 | 444f56b97730
results/metrics/20261218T014856Z_ec2873_history_experiment.json | 5384 | 8030d4ed2a0e
results/metrics/20261218T014941Z_1b6dae_timestep_analysis.json | 5703 | 01258e08f3a5
results/metrics/20261218T015036Z_5cd3b6_sensitivity_identifiability.json | 3046 | 4f22208aa97d
results/metrics/20261218T015430Z_8a9eb9_architecture_comparison.json | 9618 | 08b809fa73b6
results/metrics/d002_feedback_stability.json | 17333 | bb558f9fcfbf
results/metrics/d002_identifiability_2x2.json | 142032 | ae66f0b32cf2
results/metrics/d003_exp_a_initial_conditions.json | 46538 | 0fc811211db4
results/metrics/d003_exp_b_stability_surface.json | 15326 | 8c78ccd627ce
results/metrics/d003_exp_c_protocol_opt.json | 108070 | d744204640c8
results/metrics/d003_exp_d_identifiability_levels.json | 20573 | 17a39e54d2aa
results/plots/20261218T014848Z_subject_a_vs_b.png | 162566 | 93cc1006bfb2
results/plots/d002_feedback_stability.png | 231137 | dafc8c610550
results/plots/d002_identifiability_2x2.png | 120554 | ff4a00d743dd
results/plots/d003_exp_a_initial_conditions.png | 80416 | 1be3ea35f9a8
results/plots/d003_exp_b_stability_surface.png | 163780 | 9698497e8626
results/plots/d003_exp_c_protocol_opt.png | 125128 | 11e569c91583
results/plots/d003_exp_d_identifiability_levels.png | 144614 | a8d99b6ad5c9
src/emo_ai/__init__.py | 1255 | 6897742598d6
src/emo_ai/baselines.py | 2830 | 7c608f762877
src/emo_ai/coordinates.py | 4675 | f7e69743274c
src/emo_ai/escalation.py | 11095 | 9ab5332fbb43
src/emo_ai/integration.py | 7431 | 26f431388578
src/emo_ai/metrics.py | 2289 | b1d340b1d903
src/emo_ai/primary_dynamics.py | 3145 | 1d330c2c9af1
src/emo_ai/provenance.py | 4423 | 94e74486a0dd
src/emo_ai/simulation.py | 9193 | baced9de6acf
src/emo_ai/state.py | 4490 | 3ff4fcd033fc
tests/test_baselines.py | 1414 | 72ac5ae415ba
tests/test_configs_and_counterexamples.py | 5987 | e79027966bf2
tests/test_coordinates.py | 3269 | 0285e6cfa701
tests/test_directive_002.py | 10636 | 8f9aa647b1d5
tests/test_directive_003.py | 9055 | 1d1b503a0563
tests/test_escalation.py | 3204 | 25d3b25dc35d
tests/test_numerical_stability.py | 2485 | fc7d9267919f
tests/test_primary_dynamics.py | 1782 | 505cecf664cc
tests/test_properties.py | 3474 | 642e3bd9f042
tests/test_provenance.py | 1451 | e4718585252b
tests/test_state_integrity.py | 1474 | 970407750e2e
tests/test_stateful_sequences.py | 3267 | e82119141c21
```

</details>

---

## 3. Read-Only Preservation & File-Writing Scan (003)

- **Tests that write files inside repo:** `1` test only:
  - `tests/test_configs_and_counterexamples.py:78, 99, 127` (`test_counterexample_serialization_on_negative_controls`) creates `results/counterexamples/` and writes `ce_unfiltered_self_reinforcement.json` and `ce_stiff_euler_clipping.json`.
  - When running `pytest` read-only in later parts, use `PYTHONDONTWRITEBYTECODE=1 -p no:cacheprovider -k "not test_counterexample_serialization_on_negative_controls"`.
- **Experiment scripts that write files inside repo:** `cli.py`, `history_experiments.py`, `feedback_stability.py`, `identifiability_analysis.py`, `d003_exp_a_initial_conditions.py`, `d003_exp_b_stability_surface.py`, `d003_exp_c_protocol_opt.py`, `d003_exp_d_identifiability_levels.py` (all write JSON metrics and/or PNG plots under `results/`). Do not invoke their `__main__` entrypoints during read-only audits.
- **Safe temporary location:** `/tmp/` (outside `/app/applet/emo-ai-lab`).
- **Pre/Post State Verification:** Pre-manifest `/tmp/d005_1_pre_manifest.json` (`76` files) compared identically against post-inspection scan (`76` files, `EXACT_MATCH: True`).

---

## 4. Architecture Consistency Audit (004 — Canonical Six-Coordinate v0.1)

| Layer / Check | Verified Behavior | Exact Source Evidence | Status |
| :--- | :--- | :--- | :---: |
| **Canonical ordering & axes** | `COORD_NAMES = ("+X", "-X", "+Y", "-Y", "+Z", "-Z")`, `AXIS_NAMES = ("X", "Y", "Z")`, `AXIS_PAIRS = ((0, 1), (2, 3), (4, 5))` | `state.py:10–12` | **Conforming** |
| **`dim(E) = 6`, `dim(B) = 6`** | `validate_vector6()` enforces exact `shape == (6,)`, finite, in `[0.0, 1.0]` for `E`, `B`, `raw_appraisal`, and coordinates inputs. | `state.py:23–31, 50–51`; `coordinates.py:51–52, 114, 120`; `provenance.py:54` | **Conforming** |
| **Config parameter shapes** | `lambda_0`, `kappa_0`, `tau_B`, `tau_anchor`, `B_anchor`, `theta_rel`, `weights`, `mod_lambda`, `mod_kappa`, `delta_lambda_max`, `delta_kappa_max`, `mode1_attractor_shift` all enforce `shape == (6,)`; coupling matrices enforce `(6, 6)` with zeroed diagonal. All 6 YAML files supply length-6 vectors (or scalar broadcast in `directive_003.yaml`, expanded explicitly in experiment loaders). | `primary_dynamics.py:22–28`; `baselines.py:31–35`; `escalation.py:65–74`; `configs/*.yaml` | **Conforming** |
| **Non-cancellation** | Opposing poles `(E_+k, E_-k)` remain independent in `primary_dynamics.py`, `baselines.py`, `escalation.py`, `integration.py`. `compute_non_destructive_net_summary()` is exported for read-only diagnostics only and is **never** imported or called by dynamics, simulation, or experiments. `compute_axis_conflict()` computes `min(E_+k, E_-k)` for snapshots/tests only. | `coordinates.py:112–121`; `simulation.py:98` | **Conforming** |
| **Unexpected 12-element vectors?** | **None.** Every `"12"` in code is either: (a) ODE concatenation `[E(6), B(6), P(p_dim)]` (`y[:6], y[6:12], y[12:12+p_dim]`), (b) total state-count accounting `12 + dim(P)`, or (c) the negative unit test rejecting `[0.0] * 12`. | `integration.py:155, 167`; `architecture_comparison.py:189`; `test_state_integrity.py:21` | **Conforming** |
| **Serialized result artifacts** | Scanned all `13` JSON files under `results/` (`76` vector keys: `E`, `B`, `final_E`, `final_B`, `max_E`, `min_E`, `sd_E`, `rmssd_E`, `R_pos_initial`, `R_neg_initial`): **`0` non-6 lengths**. | `results/**/*.json` | **Conforming** |
| **Silent broadcasting / truncation / expansion** | **None for `E` or `B`.** *Separate from `E`/`B`:* **`P` (escalation state)** allows `shape[0] in (1, 3, 6)` in `EmoState`, and `simulation.py:146–151` silently zeros `(3,)/(6,)` when mismatched to `B1`/`B2`, silently broadcasts `(1,)` to `(3,)/(6,)` for `B2`/`B3`, and retains unused `P` under `A`. | `state.py:53–54`; `simulation.py:146–151, 158` | **E/B: Conforming; P: Nonconforming (silent conversion)** |

---

## 5. Documentation Assessment (005 — Separated Status)

- **A. Conceptual decision:** **Resolved.** December 18, 2026 resolution confirms canonical v0.1 = 3 paired axes, 6 independent directional coordinates `E(t) in [0, 1]^6`, 6 baselines `B(t) in [0, 1]^6`, non-canceling; 12 dimensions excluded from v0.1; Recursive Adaptive State Spaces excluded as an unauthorized separate research extension.
- **B. Documentation:** **Incomplete (outdated / missing explicit resolution records).**
  - Existing docs (`README.md`, `MATHEMATICAL_SPECIFICATION.md`, `SPECIFICATION_AUDIT.md`, `EXPERIMENT_REPORT*.md`) consistently describe the 6-coordinate model.
  - **Missing / requiring later update (not edited here):**
    1. No document records the **December 18, 2026** final architectural resolution or explicitly distinguishes **Recursive Adaptive State Spaces** as a separate unauthorized research extension.
    2. `SPECIFICATION_AUDIT.md:51–55` still leaves `CONFLICT-01` inside `"Conflicting or Ambiguous Documentation"` citing Directive 001 rather than the Dec 18 resolution.
    3. `README.md:13–62` omits `11` repository files added after initial setup (`d003_exp_a..d`, `excitation_protocols.py`, `feedback_stability.py`, `identifiability_analysis.py`, `test_configs_and_counterexamples.py`, `test_directive_002.py`, `test_directive_003.py`, `configs/experiments/directive_003.yaml`).
    4. Code comments in `integration.py:103` (`"log note once"`) and `integration.py:109` (`"Exact exponential update for B & P"`) do not match implementation behavior.
- **C. Implementation:** **Conforming** for canonical 6-coordinate `E`/`B` geometry, non-cancellation, and `B1` state dimensionality; **Partially Conforming** overall due to the previously audited execution/diagnostic defects in `simulation.py`, `integration.py`, `provenance.py`, and `baselines.py` (awaiting later parts/authorization).
- **D. Historical specifications (no contents inferred for missing files):**
  - `SPECIFICATION_AUDIT.md:4–6` references three external documents **not present inside `emo-ai-lab/`**: `Emo_AI_Master_Detail_Specification_Michael_E_Anderson_AIL.pdf`, `docs/Emo_AI_Theoretical_Architecture_Notes.md`, and `docs/Emo_AI_Computational_Embodiment_and_Dynamical_Correspondence.md`.
  - Recorded historical items in `SPECIFICATION_AUDIT.md`: `CONFLICT-01` (6 coords vs. 12 channels — now closed conceptually), `CONFLICT-02` (signed `[-1,1]^3` figure vs. `[0,1]^6` unipolar math), `CONFLICT-03` (discrete AR(1) vs. continuous ODE vs. irregular timestamps), `CONFLICT-04` (AIL shorthand polarity vs. unipolar math), and `UNRESOLVED-01` through `UNRESOLVED-06`.

---

*End of Directive 005.1 — Part 1 of 5. Strictly read-only; zero repository modifications performed. Waiting for Part 2.*

<!-- END FILE: DIRECTIVE_005_1_PART_1_BASELINE.md -->

---


<!-- BEGIN FILE: DIRECTIVE_005_1_PART_2_DEFECT_REASSESSMENT.md -->

# Emo-AI — Directive 005.1 (Part 2 of 5)

## Reassessment of Previously Identified Simulation Defects

- **Repository:** `/app/applet/emo-ai-lab`
- **Audit type:** Strictly read-only (**Modification authorization: NONE**)
- **Canonical v0.1 architecture (Dec 18, 2026 decision):** 3 paired axes (`X, Y, Z`), 6 independent directional coordinates `E(t) = [E+X, E-X, E+Y, E-Y, E+Z, E-Z] ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling opposing activations. Twelve dimensions are **not** part of canonical v0.1. This decision is not reopened.
- **Runtime environment:** Isolated venv `/tmp/d005_venv` (`Python 3.11.2`, `numpy==2.4.6`, `scipy==1.17.1`, `hypothesis==6.177.1`, `pytest==8.4.2`, `SALib==1.6.0`, `PyYAML==6.0.5`, `matplotlib==3.11.2`), executed with `PYTHONDONTWRITEBYTECODE=1`.
- **Reproducibility metadata (`get_reproducibility_metadata()`):** `git_commit = "no_git_repo"`, `engine_sha256 = "8b0a88a388d7ae29"`, `spec_version = "0.1-audit-aligned"`.

---

## Executive Summary — Defect-by-Defect Classification Table (`001–009`)

| ID | Area / Sub-finding | Exact File & Lines | Function / Class | Severity | Classification |
| --- | --- | --- | --- | --- | --- |
| **001a** | `custom_times` omits event `t_start`/`t_end` boundaries; midpoint-only sampling distorts durations and drops events | `src/emo_ai/simulation.py:121-133, 188-193` | `build_time_grid()`, `run_simulation()` | **High** | `CONFIRMED` |
| **001b** | Zero-duration (`t_start == t_end`) and post-horizon events silently dropped without counter or note | `src/emo_ai/simulation.py:123, 193` | `build_time_grid()`, `run_simulation()` | **Low–Medium** | `REQUIRES SPECIFICATION DECISION` |
| **002a** | Pre-incremented `new_base_dwell` passed into `integrate_step` and advanced again inside `RK4`/`RK45` substeps (double-advancing dwell across step) | `src/emo_ai/simulation.py:204-215`; `src/emo_ai/integration.py:131-145, 153-158` | `run_simulation()`, `integrate_step()` | **High** | `CONFIRMED` |
| **002b** | Single-step dip below `min_displacement` or unauthenticated step resets `baseline_dwell_time` to `0.0` (no hysteresis/grace window) | `src/emo_ai/simulation.py:204-208` | `run_simulation()` | **Medium** | `REQUIRES SPECIFICATION DECISION` |
| **003a** | `EXACT` method comment claims "Exact exponential update for B & P", but executes explicit midpoint Euler (`P + dt * dP_mid`, `B + dt * dB_mid`), causing severe error and decay stalling at large `alpha_down * dt` or `dt / tau_B` | `src/emo_ai/integration.py:90-115` | `integrate_step()` | **High** | `CONFIRMED` |
| **003b** | `EXACT` fallback to `RK4` when `beta_eff != 0` logs no note despite comment `# ... and log note once` | `src/emo_ai/integration.py:102-107` | `integrate_step()` | **Low** | `CONFIRMED` |
| **004a** | `B` overshoot bypasses `BaselineConfig.clamp_max` (clipped only to `[0.0, 1.0]`) and is excluded from `clip_events` / `notes` | `src/emo_ai/integration.py:177-181`; `src/emo_ai/baselines.py:72-76` | `integrate_step()`, `compute_baseline_derivative()` | **Medium–High** | `CONFIRMED` |
| **004b** | `P` overshoot increments `clip_events`, but diagnostic note logs only `max_E` / `min_E` (omits `P`) | `src/emo_ai/integration.py:177-179` | `integrate_step()` | **Low** | `CONFIRMED` |
| **004c** | Non-finite `u` triggers `ValueError` inside `validate_vector6` under `RK4`/`EXACT` before line 172 (`non_finite_events == 0`), whereas `EULER` raises `FloatingPointError` with `non_finite_events == 1`; negative `dt` silently returns unchanged state | `src/emo_ai/integration.py:85-86, 171-174`; `src/emo_ai/state.py:23-31` | `integrate_step()`, `validate_vector6()` | **Medium** | `CONFIRMED` |
| **005** | Incompatible `initial_state.P` shapes silently broadcast (`len 1 → 3/6`) or zero-reset (`len 3/6 → 1/3/6`), and `mode` is silently reset to `0` for non-`C` architectures | `src/emo_ai/simulation.py:145-158` | `run_simulation()` | **Medium** | `CONFIRMED` |
| **006a** | `run_simulation()` resets `t=0.0` and `sequence=0` while preserving `epoch`, `dwell_*`, `baseline_dwell_time`, and `mode` (when `C`), breaking trajectory continuity | `src/emo_ai/simulation.py:153-164` | `run_simulation()` | **Medium–High** | `CONFIRMED` |
| **006b** | `SimulationResult` omits `cfg`, `seed`, `events`, `custom_times`, and `get_reproducibility_metadata()` output | `src/emo_ai/simulation.py:38-49, 248-258` | `SimulationResult`, `run_simulation()` | **Medium** | `CONFIRMED` |
| **007a** | Overlapping/duplicate `event_id` impulses sum linearly without deduplication or clamping; `accepted_evidence_count` counts per-step-event evaluations, not unique events | `src/emo_ai/simulation.py:189-201` | `run_simulation()` | **Medium** | `CONFIRMED` |
| **007b** | `EvidenceType` and `significance` are accepted/validated on `ObservationEvent` but unused inside `evaluate_provenance_gate()`; `perm_esc` and `perm_base` use step-wide logical `OR` across active events | `src/emo_ai/provenance.py:19-25, 48-49, 70-127`; `src/emo_ai/simulation.py:200-201` | `evaluate_provenance_gate()`, `run_simulation()` | **Medium** | `REQUIRES SPECIFICATION DECISION` |
| **007c** | Strictness thresholds (`min_quality=0.25`, `min_confidence=0.25`, `max_uncertainty=0.85`, baseline `>= 0.5`), `model_generated` + `corroborated=True` permitting primary/escalation, and policy weighting semantics (`strict_corroborated` vs `binary_trusted_only` vs `unfiltered_control`) | `src/emo_ai/provenance.py:70-127` | `evaluate_provenance_gate()` | **Medium** | `REQUIRES SPECIFICATION DECISION` |
| **008** | Global scalar `baseline_dwell_time` gated via `np.any(disp >= min_displacement)` lets one long-held coordinate authorize immediate baseline drift on any newly displaced coordinate | `src/emo_ai/simulation.py:204-208`; `src/emo_ai/baselines.py:56-66` | `run_simulation()`, `compute_baseline_derivative()` | **Medium** | `CONFIRMED` (behavior) / `REQUIRES SPECIFICATION DECISION` (intended per-coordinate vs global dwell) |
| **009** | `update_hybrid_mode()` runs **after** `integrate_step()` using post-step `P_next[0]`, so even `P(0) >= theta_crit` integrates the full first step under `mode=0` before switching to `mode=1` | `src/emo_ai/simulation.py:210-224`; `src/emo_ai/escalation.py:225-251` | `run_simulation()`, `update_hybrid_mode()` | **Low–Medium** | `CONFIRMED` (timing) / `REQUIRES SPECIFICATION DECISION` (pre-step vs post-step semantics) |

**Architectural note (Directive 005 → 005.1):** None of the confirmed defects above are invalidated by the canonical 6-coordinate v0.1 architecture (`E, B ∈ [0, 1]^6`). All `001–009` findings operate inside the canonical 6-coordinate engine and remain directly applicable.

---

## Detailed Reassessment (`001–009`)

### `001` — Time-Grid and Event Boundaries

- **Exact file & lines:** `src/emo_ai/simulation.py:121-133` (`build_time_grid`), `src/emo_ai/simulation.py:188-193` (`run_simulation`)
- **Reproduction conditions:**
  - Coarse `custom_times = [0.0, 2.0, 5.0, 10.0]` vs uniform `dt = 1.0` (`custom_times=None`, which inserts event `t_start`/`t_end`) across boundary/outside/zero-duration events.
  - Benchmark protocol `P7_IRREGULAR_TIMING` (`duration=150.0`, `40` grid points, `5` events) compared against (a) `custom_times=None` (`dt=1.0` + exact event bounds) and (b) `custom_times` augmented with exact event bounds.
- **Expected behavior:** Event boundaries `[t_start, t_end]` are respected consistently across uniform and custom time grids so events are not silently skipped or stretched; invalid/dropped events are explicitly accounted for.
- **Actual behavior:**
  - When `custom_times is not None`, `build_time_grid()` returns only `{0.0, *[t in custom_times], duration}` and **omits** `ev.t_start` and `ev.t_end`.
  - Event activity uses midpoint sampling `ev.t_start <= t_mid <= ev.t_end and ev.t_end > ev.t_start` (`simulation.py:193`).
  - Negative `t_start` is rejected in `ObservationEvent.__post_init__` (`Invalid event interval [-2.0, 3.0]`).
  - Zero-duration (`[2.0, 2.0]`) and post-horizon (`[12.0, 15.0]`) events are silently ignored with `accepted_evidence_count = 0`.
- **Numerical evidence:**

  | Case (`[0, 10]`, `coarse=[0,2,5,10]` vs `dt=1.0+bounds`) | `custom` accepted | `custom` max `E[0]` | `unif+bounds` accepted | `unif+bounds` max `E[0]` |
  | --- | ---: | ---: | ---: | ---: |
  | `zero_dur_[2,2]` | `0` | `0.200000` | `0` | `0.200000` |
  | `after_[12,15]` | `0` | `0.200000` | `0` | `0.200000` |
  | `partial_end_[8,15]` | `0` | `0.200000` | `2` | `0.412791` |
  | `narrow_miss_[2.1,2.9]` | `0` | `0.200000` | `1` | `0.294965` |
  | `exact_bounds_[2,5]` | `1` | `0.491868` | `3` | `0.492332` |
  | `straddle_wide_[1.0,3.0]` | `1` | `0.412733` | `2` | `0.412791` |

  **`P7_IRREGULAR_TIMING` per-event midpoint coverage (`duration=150.0`, `n_custom=40`, `5` events):**

  | Event | Interval `[t_start, t_end]` | Amp | Midpoint hits | Effective dur | True dur | Dur error |
  | --- | --- | ---: | ---: | ---: | ---: | ---: |
  | `ev0` | `[2.000, 6.968]` | `0.720` | **`0`** | **`0.000`** | `4.968` | **`-4.968`** |
  | `ev1` | `[23.207, 31.347]` | `0.250` | `2` | `3.050` | `8.140` | `-5.090` |
  | `ev2` | `[43.275, 50.179]` | `0.850` | `4` | `9.070` | `6.904` | `+2.166` |
  | `ev3` | `[68.827, 81.784]` | `0.400` | `4` | `17.130` | `12.957` | `+4.173` |
  | `ev4` | `[90.621, 100.802]` | `0.620` | `2` | `8.410` | `10.181` | `-1.771` |

  **Trajectory & identifiability discrepancies on `P7_IRREGULAR_TIMING`:**
  - Default `EscalationConfig` (`alpha_up=0.08`):
    - `custom` vs `dt=1.0+bounds`: `max|dE| = 0.292473`, `max|dB| = 0.000000`, `max|dP| = 0.078111`, `accepted = 12 vs 47`.
    - `custom` vs `custom+bounds`: `max|dE| = 0.293015`, `max|dB| = 0.000000`, `max|dP| = 0.080177`, `accepted = 12 vs 17`.
  - Nominal identifiability parameters (`experiments/identifiability_analysis.py`, `NOMINAL_ORIG` / `NOMINAL_STAB`, `alpha_up=0.07`):
    - `ORIGINAL`: `max|E_custom - E_dt1_bounds| = 0.381794`; collinear pairs (`|r| > 0.85`): `custom` has **`0`** (`max|r| = 0.7549`) → `dt=1.0+bounds` has **`1`**: `('alpha_up', 'theta_rel', r=0.9249)`.
    - `BOUNDED_HILL`: `max|E_custom - E_dt1_bounds| = 0.378952`; collinear pairs (`|r| > 0.85`): `custom` has **`1`**: `('kappa_0', 'delta_kappa_max', r=-0.8709)` → `dt=1.0+bounds` has **`1`**: `('alpha_up', 'theta_rel', r=0.9255)`.
  - *Note on Directive 005 delta:* The numbers above come from directly re-executing `_make_cfg` / `_protocol_jacobian` / `_analyze_jacobian` on `P7_IRREGULAR_TIMING` with `custom_times=None` vs `p7.sample_times` (using interpolated comparison at `r_c.t_hist`). The qualitative finding holds strongly — `ev0` is completely missed under `custom_times`, trajectory error exceeds `0.29–0.38` in `E`, and collinearity structure shifts materially.
- **Severity:** **High**
- **Research impact:** Any benchmark or experiment passing `custom_times` (specifically `P7_IRREGULAR_TIMING` in `identifiability_analysis.py` and `d003_exp_c_protocol_opt.py`) evaluates a distorted stimulus schedule, invalidating quantitative comparisons against uniform/event-bounded protocols.
- **Classification:** **001a: `CONFIRMED`**; **001b (zero-duration/out-of-horizon policy): `REQUIRES SPECIFICATION DECISION`**.

---

### `002` — Baseline Dwell Across Solvers

- **Exact file & lines:** `src/emo_ai/simulation.py:204-215`, `src/emo_ai/integration.py:131-145` (`RK4`), `src/emo_ai/integration.py:153-158` (`RK45`)
- **Reproduction conditions:**
  - `BaselineConfig` defaults: `min_dwell_time = 30.0`, `min_displacement = 0.1`, `tau_B = 600.0`.
  - Direct `integrate_step(..., E=[0.8,0.2,...], B=[0.2]*6, P=[0.0], permitted_base=True, base_dwell, dt)` across `EULER`, `RK4`, `RK45`, `EXACT`.
  - Full `run_simulation()` from `baseline_dwell_time = 25.0`, `dt = 4.0`, sustained trusted stimulus (end-of-step `new_base_dwell = 29.0 < 30.0`).
  - Full `run_simulation()` over `dt = 4.0` multi-step from `0.0` to `32.0`, plus interrupted gap (`28s → 1s empty → 20s`) and dip below `min_displacement` (`disp=0.05 < 0.10`, `dw=29.0`).
- **Expected behavior:** Consistent threshold semantics across solvers: if end-of-step dwell is `29.0 < 30.0`, `B` must remain strictly frozen at `0.2000000000` regardless of numerical integrator; substeps must not double-count `step_dt`.
- **Actual behavior:** `simulation.py:206` sets `new_base_dwell = state.baseline_dwell_time + step_dt` **before** calling `integrate_step(..., new_base_dwell, ...)`. Inside `integrate_step`:
  - `EULER` and `EXACT` hold `base_dwell = new_base_dwell` constant.
  - `RK4` adds `+ 0.5*dt` (`k2, k3`) and `+ dt` (`k4`) on top of `new_base_dwell`, evaluating dwell up to **`dwell_0 + 2*dt`**.
  - `RK45` adds `+ t_local` (`t_local ∈ [0, dt]`) on top of `new_base_dwell`, also spanning `[dwell_0 + dt, dwell_0 + 2*dt]`.
- **Numerical evidence:**

  **Direct `integrate_step` comparison (`B_0 = 0.2`):**

  | Case (`end = base_dwell + dt`) | `EULER` | `RK4` | `RK45` | `EXACT` |
  | --- | ---: | ---: | ---: | ---: |
  | `below (10, dt=4)` (`end=14.0`) | `0.2000000000` | `0.2000000000` | `0.2000000000` | `0.2000000000` |
  | `straddle (25, dt=4)` (`end=29.0`) | `0.2000000000` | `0.2000000000` | `0.2000000000` | `0.2000000000` |
  | `cross_end (26, dt=4)` (`end=30.0`) | `0.2000000000` | **`0.2005453333`** | **`0.2000000465`** | `0.2000000000` |
  | `above (35, dt=4)` (`end=39.0`) | `0.2040000000` | `0.2036136696` | `0.2036137283` | `0.2036253366` |
  | `straddle_big (25, dt=10)` (`end=35.0`) | `0.2000000000` | **`0.2061598958`** | **`0.2034326019`** | `0.2000000000` |

  **Full `run_simulation` double-advance reproduction (`dw_0 = 25.0, dt = 4.0, end_dw = 29.0 < 30.0`):**
  - `EULER`: `B[0] = 0.2000000000`
  - `EXACT`: `B[0] = 0.2000000000`
  - `RK4`: **`B[0] = 0.2033943182`** (moved despite `end_dw = 29.0 < 30.0`)
  - `RK45`: **`B[0] = 0.2030622183`** (moved despite `end_dw = 29.0 < 30.0`)

  **Multi-step `run_simulation` (`dt = 4.0`, `t = 0..32`):**
  - At `t = 28.0`: all 4 solvers at `B = 0.2000000000`.
  - At `t = 32.0` (`dw_end = 28.0` because first step `t=0..4` started at `E=B`): `EULER = 0.2000000000`, `EXACT = 0.2000000000`, **`RK4 = 0.2041756483`**, **`RK45 = 0.2025100774`**.

  **Interrupted dwell & dip:**
  - `28s on → 1s empty → 20s on`: `g1_dw = 27.0, B = 0.200000` → `g2_dw = 0.0` → `g3_dw = 20.0, B = 0.200000`.
  - `disp = 0.05 < 0.10` with `dw = 29.0`: `end_dw = 0.0, B = 0.200000`.
- **Severity:** **High**
- **Research impact:** Creates solver-dependent baseline adaptation onset times (up to `1*dt` early under `RK4`/`RK45` inside `run_simulation`) and breaks strict invariance of baseline locking prior to `min_dwell_time`.
- **Classification:** **002a: `CONFIRMED`**; **002b (hard reset vs grace/decay on dip/gap): `REQUIRES SPECIFICATION DECISION`**.

---

### `003` — `EXACT` Integration Semantics & Fallback Logging

- **Exact file & lines:** `src/emo_ai/integration.py:23, 90-115` (`integrate_step`)
- **Reproduction conditions:**
  - `P(0) = 0.9`, `u = 0`, `permitted_esc = False`, `permitted_base = False`, `ArchitectureType.B1`, `alpha_down ∈ {0.005, 0.01, 0.05}`, `dt ∈ {1, 10, 50, 100, 150, 200, 500}`.
  - `B(0) = 0.2`, `E = 0.8`, `lambda_0 = 1e-6`, `min_dwell_time = 0.0`, `base_dwell = 50.0`, `(tau_B, dt) ∈ {(600, 1), (10, 15), (10, 25), (10, 50)}`.
  - Coupled fallback check: `PrimaryConfig(beta_coupling[0,1]=0.05)` and `ArchitectureType.C, mode=1, EscalationConfig(mode1_coupling[0,1]=0.05)`.
- **Expected behavior:** Analytical exponential decay `P(t+dt) = P(t) * exp(-alpha_down * dt)` (and matching exponential relaxation for `B`), as implied by comment `integration.py:109` (`# Exact exponential update for B & P holding E_mid fixed`); coupled RK4 fallback logs a note per comment `integration.py:103` (`# Coupled primary matrix -> fall back cleanly to RK4 and log note once`).
- **Actual behavior:** Lines `114-115` execute **explicit midpoint Euler**: `P_next = P + dt * dP_mid`, `B_next = B + dt * dB_mid`, where `P_mid = np.clip(P + 0.5 * dt * dP0, 0.0, 1.0)`. When `0.5 * alpha_down * dt >= 1.0`, `P_mid` clips to `0.0`, making `dP_mid = 0.0`, so `P_next = P + 0 = P` (**complete decay stall with `clips = 0`**). Similarly, `B_mid` overshoots above `E_mid`, reversing the sign of `dB_mid` and driving `B_next` to `0.0` (with `clips = 0`). Both RK4 fallback paths return `diag.notes == []`.
- **Numerical evidence:**

  **`P` decay (`P(0) = 0.9`, `u = 0`, `clips = 0` for every row):**

  | `alpha_down` | `dt` | `EXACT` | `0.9 * exp(-a*dt)` | `abs_err` | Note |
  | ---: | ---: | ---: | ---: | ---: | --- |
  | `0.005` | `1.0` | `0.895511` | `0.895511` | `0.000000` | Matches at small `dt` |
  | `0.005` | `10.0` | `0.856125` | `0.856106` | `0.000019` | |
  | `0.005` | `50.0` | `0.703125` | `0.700921` | `0.002204` | |
  | `0.005` | `100.0` | `0.562500` | `0.545878` | `0.016622` | |
  | `0.005` | `150.0` | `0.478125` | `0.425130` | `0.052995` | |
  | `0.005` | `200.0` | `0.450000` | `0.331091` | `0.118909` | Non-monotonic inflection |
  | `0.005` | `500.0` | **`0.900000`** | `0.073876` | **`0.826124`** | **Complete decay stall** |
  | `0.010` | `1.0` | `0.891045` | `0.891045` | `0.000000` | |
  | `0.010` | `10.0` | `0.814500` | `0.814354` | `0.000146` | |
  | `0.010` | `50.0` | `0.562500` | `0.545878` | `0.016622` | |
  | `0.010` | `100.0` | `0.450000` | `0.331091` | `0.118909` | |
  | `0.010` | `150.0` | `0.562500` | `0.200817` | `0.361683` | **Rebounds upward** |
  | `0.010` | `200.0` | **`0.900000`** | `0.121802` | **`0.778198`** | **Complete decay stall** |
  | `0.010` | `500.0` | **`0.900000`** | `0.006064` | **`0.893936`** | **Complete decay stall** |
  | `0.050` | `1.0` | `0.856125` | `0.856106` | `0.000019` | |
  | `0.050` | `10.0` | `0.562500` | `0.545878` | `0.016622` | |
  | `0.050` | `50.0` | **`0.900000`** | `0.073876` | **`0.826124`** | **Complete decay stall** |
  | `0.050` | `100.0` | **`0.900000`** | `0.006064` | **`0.893936`** | **Complete decay stall** |
  | `0.050` | `150.0` | **`0.900000`** | `0.000498` | **`0.899502`** | **Complete decay stall** |
  | `0.050` | `200.0` | **`0.900000`** | `0.000041` | **`0.899959`** | **Complete decay stall** |
  | `0.050` | `500.0` | **`0.900000`** | `0.000000` | **`0.900000`** | **Complete decay stall** |

  **`B` relaxation (`E = 0.8, B = 0.2, lambda_0 = 1e-6`, `clips = 0` for all rows):**
  - `tau_B = 600.0, dt = 1.0`: `EXACT = 0.200999`, `true = 0.200999`, `abs_err = 0.000000`.
  - `tau_B = 10.0, dt = 15.0`: `EXACT = 0.424998`, `true = 0.666122`, `abs_err = 0.241124`.
  - `tau_B = 10.0, dt = 25.0`: **`EXACT = 0.000000`**, `true = 0.750749`, `abs_err = 0.750749` (clipped to `0.0`, **`clips = 0`**).
  - `tau_B = 10.0, dt = 50.0`: **`EXACT = 0.000000`**, `true = 0.795957`, `abs_err = 0.795957` (clipped to `0.0`, **`clips = 0`**).

  **RK4 fallback diagnostic logging:**
  - `beta_coupling != 0` → `notes = []`
  - `Arch C, mode=1, mode1_coupling != 0` → `notes = []`
- **Severity:** **High**
- **Research impact:** Method name and inline comment misrepresent explicit midpoint Euler as an exact exponential update. Large steps silently stall `P` decay or collapse `B` to `0.0` with zero diagnostic warnings. (Small-`dt` runs such as `dt=1.0, alpha_down=0.005` remain accurate to `~1e-6`.)
- **Classification:** **003a: `CONFIRMED`**; **003b: `CONFIRMED`**.

---

### `004` — Clipping and Non-Finite Diagnostics

- **Exact file & lines:** `src/emo_ai/integration.py:85-86, 171-181`, `src/emo_ai/baselines.py:72-76`, `src/emo_ai/state.py:23-31`
- **Reproduction conditions:** Euler overshoot on `E` (`u=[20,0,0,0,0,0]`, `kappa_0=0.2`, `dt=1.0`), `B` (`E=0.94, B=0.2, tau_B=0.2, clamp_max=0.95, dt=1.0`), `P` (`P=0.8, alpha_down=0.005, dt=500.0`); negative `dt = -5.0`; non-finite constructor inputs and non-finite `u` across `RK4`, `EXACT`, `EULER`.
- **Expected behavior:** Domain/configured limits (`clamp_min`/`clamp_max`) enforced consistently; all clipped arrays increment `clip_events` with accurate bounds reported; non-finite states increment `non_finite_events` uniformly; negative `dt` rejected.
- **Actual behavior & numerical evidence:**
  - **`E` clip (`E_raw = 3.400000`):** `En[0] = 1.0`, `clips = 1`, `notes = ['Overshoot clipped under euler (dt=1.0): max_E=3.400000, min_E=0.200000']`.
  - **`B` clip (`B_raw = 3.90`, `clamp_max = 0.95`):** **`Bn[0] = 1.0` (violates `clamp_max = 0.95`)**, **`clips = 0`**, **`notes = []`**.
  - **`P` clip (`P_raw = -1.20`):** `Pn[0] = 0.0`, `clips = 1`, `notes = ['Overshoot clipped under euler (dt=500.0): max_E=0.200000, min_E=0.200000']` (omits `P` values).
  - **Negative `dt = -5.0`:** silently returned unchanged `P = [0.3]`, `notes = []`.
  - **Constructor validation (properly rejects):**
    - `EmoState E=NaN` → `ValueError: E contains NaN or Inf: [nan 0.2 0.2 0.2 0.2 0.2]`
    - `EmoState B=Inf` → `ValueError: B contains NaN or Inf: [inf 0.2 0.2 0.2 0.2 0.2]`
    - `EmoState P=NaN` → `ValueError: P contains NaN or Inf: [nan]`
    - `ObservationEvent raw_appraisal=NaN` → `ValueError: raw_appraisal contains NaN or Inf: [nan  0.  0.  0.  0.  0.]`
  - **Non-finite `u` in `integrate_step`:**
    - `u=NaN (RK4)` → `ValueError: E contains NaN or Inf: [nan 0.2 0.2 0.2 0.2 0.2]` (`non_finite_events = 0`)
    - `u=Inf (RK4)` → `ValueError: E contains NaN or Inf: [nan 0.2 0.2 0.2 0.2 0.2]` (`non_finite_events = 0`)
    - `u=NaN (EXACT)` → `ValueError: E contains NaN or Inf: [nan 0.2 0.2 0.2 0.2 0.2]` (`non_finite_events = 0`)
    - `u=NaN (EULER)` → `FloatingPointError: Non-finite state encountered under euler: [nan 0.2 0.2 0.2 0.2 0.2]` (`non_finite_events = 1`)
- **Severity:** **Medium–High** (`B` clamp/counter omission), **Medium** (non-finite counter bypass & negative `dt`), **Low** (`P` message text).
- **Research impact:** Undetected `B` overshoot outside `[clamp_min, clamp_max]` and inconsistent non-finite exception/counter handling weaken automated stability checks. Note: `primary_dynamics.py:45` also emits a numpy `RuntimeWarning: invalid value encountered in multiply` when `u` contains `Inf` and `1-E` or similar interacts with `NaN`.
- **Classification:** **004a, 004b, 004c: `CONFIRMED`**.

---

### `005` — Protocol State Transitions

- **Exact file & lines:** `src/emo_ai/simulation.py:145-158` (`run_simulation`)
- **Reproduction conditions:** Initialize `EmoState` with `P` shapes `(1,)`, `(3,)`, `(6,)` and `mode = 1`; call `run_simulation(..., duration=0.0, cfg=SimulationConfig(architecture=arch))` across all 5 architectures `A, B1, B2, B3, C`.
- **Expected behavior:** Incompatible `(initial_state.P.shape, cfg.architecture)` or non-zero `mode` on non-`C` architectures should raise an explicit error or perform a documented, explicit adapter transform.
- **Actual behavior:** Silent broadcast when `P.shape == (1,)`, silent zero-reset when `P.shape` is `(3,)` or `(6,)` and mismatched, and silent reset `mode → 0` for all architectures except `C`.
- **Numerical evidence (verbatim initial `P_hist[0]` / `mode_hist[0]`):**

  | Initial State | `→ A` | `→ B1` | `→ B2` | `→ B3` | `→ C` |
  | --- | --- | --- | --- | --- | --- |
  | `A_p065` (`[0.65], m=0`) | `[0.65]/m=0` | `[0.65]/m=0` | `[0.65, 0.65, 0.65]/m=0` | `[0.65]*6/m=0` | `[0.65]/m=0` |
  | `B1_p065` (`[0.65], m=0`) | `[0.65]/m=0` | `[0.65]/m=0` | `[0.65, 0.65, 0.65]/m=0` | `[0.65]*6/m=0` | `[0.65]/m=0` |
  | `B2_p3` (`[0.7,0.4,0.2], m=0`) | **`[0.0]/m=0`** | **`[0.0]/m=0`** | `[0.7, 0.4, 0.2]/m=0` | **`[0.0]*6/m=0`** | **`[0.0]/m=0`** |
  | `B3_p6` (`[0.9..0.4], m=0`) | **`[0.0]/m=0`** | **`[0.0]/m=0`** | **`[0.0]*3/m=0`** | `[0.9, 0.8, 0.7, 0.6, 0.5, 0.4]/m=0` | **`[0.0]/m=0`** |
  | `C_p065_m1` (`[0.65], m=1`) | `[0.65]/m=0` | `[0.65]/m=0` | `[0.65]*3/m=0` | `[0.65]*6/m=0` | `[0.65]/m=1` |

- **Severity:** **Medium**
- **Research impact:** Cross-architecture experiments can silently lose escalation history (`B2→B3`, `B3→B2`, `B2/B3→B1/C`) or fabricate uniform escalation (`B1→B2/B3`) without raising an exception or warning.
- **Classification:** **`CONFIRMED`** (exact reject-vs-explicit-transform policy requires owner decision).

---

### `006` — Continuation and Reproducibility Metadata

- **Exact file & lines:** `src/emo_ai/simulation.py:38-49` (`SimulationResult`), `src/emo_ai/simulation.py:153-164, 248-258` (`run_simulation`)
- **Reproduction conditions:** Pass a mid-run `EmoState(t=123.0, sequence=42, epoch=3, mode=0, dwell_on_time=2.0, dwell_off_time=1.0, baseline_dwell_time=15.0)` into `run_simulation(..., events=[], duration=2.0, cfg=B1, dt=1.0)`; inspect `SimulationResult` dataclass fields.
- **Expected behavior:** Either genuine continuation (`t`, `sequence`, event clock aligned with `initial_state`) or explicit rejection/fresh-run semantics; `SimulationResult` carries sufficient metadata (`cfg`, `seed`, `events`, `custom_times`, engine metadata) to reproduce runs from result objects alone.
- **Actual behavior & numerical evidence:**
  - `s0` snapshot: **`t = 0.0`, `seq = 0`**, while preserving **`epoch = 3`, `mode = 0`**.
  - Final state (`duration = 2.0`, no events): `t = 2.0`, `seq = 2`, `epoch = 3`, `mode = 0`, `dwell_on_time = 2.0`, `dwell_off_time = 1.0`, `baseline_dwell_time = 0.0` (note: `dwell_on_time`/`dwell_off_time` were not even cleared under `B1` because `update_hybrid_mode` only runs for `C`).
  - `SimulationResult` fields (verbatim): `['snapshots', 'E_hist', 'B_hist', 'P_hist', 'mode_hist', 't_hist', 'diagnostics', 'wall_time_sec', 'final_state']` — omits `cfg`, `seed`, `events`, `custom_times`, and `get_reproducibility_metadata()`.
- **Severity:** **Medium–High** (continuation), **Medium** (result metadata)
- **Research impact:** Chained runs break global timestamp/sequence monotonicity and event-time alignment; serialized `SimulationResult` objects cannot independently prove which config, seed, or events produced them.
- **Classification:** **006a, 006b: `CONFIRMED`**.

---

### `007` — Provenance and Event Aggregation

- **Exact file & lines:** `src/emo_ai/provenance.py:13-25, 48-49, 70-127` (`evaluate_provenance_gate`), `src/emo_ai/simulation.py:189-201` (`run_simulation`)
- **Reproduction conditions:** Duplicate `event_id='DUP'` × 2 active over `[0.0, 3.0]` (`raw_appraisal[0]=0.9`, `dt=1.0`); threshold boundary sweep on `quality`, `confidence`, `uncertainty`, `significance`; full cross-product of `SourceType × EvidenceType × corroborated`; policy comparison (`STRICT_CORROBORATED`, `BINARY_TRUSTED_ONLY`, `UNFILTERED_CONTROL`) at `q=0.8, c=0.5, u=0.2`.
- **Expected behavior:** Deduplication/aggregation bounds and exact weighting of `EvidenceType`, `significance`, and permission flags match the formal specification.
- **Actual behavior & numerical evidence:**
  - **Duplicate events (`event_id='DUP'` × 2 over `[0, 3]`, `dt=1.0`):** `u_step[0] = 1.80` (unclipped linear sum, no deduplication), `accepted_evidence_count = 6` (3 steps × 2 events).
  - **Thresholds (`STRICT_CORROBORATED`):**
    - `q=0.24` → `(F, F, F, 0.000)`; `q=0.25` → `(T, T, F, 0.250)`.
    - `c=0.24` → `(F, F, F, 0.000)`; `c=0.25` → `(T, T, F, 0.250)`.
    - `u=0.85` → `(T, T, T, 0.150)`; `u=0.86` → `(F, F, F, 0.000)`.
    - `q=0.49, c=0.50` → `(T, T, F, 0.245)`; `q=0.50, c=0.50` → `(T, T, T, 0.250)`.
    - `sig=0.0` vs `sig=1.0` → both identical `(T, T, T, 1.000)`.
  - **`SourceType × corroborated` (identical across all 5 `EvidenceType` values: `evidence_type_invariant = True`):**
    - `external_observed`, `corr=False`: `(prim=T, esc=T, base=F, w=1.0)`; `corr=True`: `(T, T, T, 1.0)`.
    - `subject_reported`, `corr=False`: `(T, T, F, 1.0)`; `corr=True`: `(T, T, T, 1.0)`.
    - `model_generated`, `corr=False`: `(F, F, F, 0.0)`; `corr=True`: `(T, T, F, 1.0)`.
  - **Policy comparison (`q=0.8, c=0.5, u=0.2`):**
    - `strict_corroborated`: `uncorr_MG = (F, F, F, 0.000)` | `corr_EXT = (T, T, T, 0.320)`
    - `binary_trusted_only`: `uncorr_MG = (F, F, F, 0.000)` | `corr_EXT = (T, T, T, 1.000)`
    - `unfiltered_control`: `uncorr_MG = (T, T, T, 0.320)` | `corr_EXT = (T, T, T, 0.320)`
  - Step-wide `perm_esc = perm_esc or dec.permitted_for_escalation` and `perm_base = perm_base or dec.permitted_for_baseline` (`simulation.py:200-201`) apply a single accepted event's permissions to the entire step's `u_step` aggregate.
- **Severity:** **Medium**
- **Research impact:** Duplicate events amplify forcing beyond `[0, 1]` without deduplication; unused `EvidenceType`/`significance` fields and step-wide `OR` aggregation mean epistemic guarantees depend strictly on policy definitions that are currently implicit or unfinalized (`UNRESOLVED-04`).
- **Classification:** **007a: `CONFIRMED`**; **007b, 007c: `REQUIRES SPECIFICATION DECISION`**.

---

### `008` — Baseline Coordinate Authorization

- **Exact file & lines:** `src/emo_ai/simulation.py:204-208` (`run_simulation`), `src/emo_ai/baselines.py:56-66` (`compute_baseline_derivative`)
- **Reproduction conditions:** Call `compute_baseline_derivative(E=[0.8, 0.2, 0.2, 0.2, 0.4, 0.2], B=[0.2]*6, permitted_for_baseline=True, baseline_dwell_time=35.0, cfg=BaselineConfig())` — representing `+X` held at `disp=0.6` for `35s >= 30s` and `+Z` newly shifted to `disp=0.2 >= 0.1`.
- **Expected behavior:** Specification-dependent: if dwell is coordinate-specific, `+Z` should wait `30s` before drifting; if dwell is global, `+Z` drifts immediately while `disp >= 0.1`.
- **Actual behavior & numerical evidence:**
  - `dB = [0.001, 0.0, 0.0, 0.0, 0.00033333, 0.0]`.
  - Global scalar `baseline_dwell_time` satisfies `35.0 >= 30.0` via `+X`, and `coord_gate = (disp >= 0.1)` enables immediate drift on `+Z` (`0.2 / 600.0 = 0.00033333`) with zero dwell time accumulated on `+Z`.
- **Severity:** **Medium**
- **Research impact:** Multi-axis simulations with staggered excitations allow baseline adaptation on newly excited coordinates earlier than `min_dwell_time`.
- **Classification:** **`CONFIRMED`** (observed global-dwell behavior) / **`REQUIRES SPECIFICATION DECISION`** (intended per-coordinate vs global dwell law).

---

### `009` — Hybrid Mode Transition Timing (Architecture C)

- **Exact file & lines:** `src/emo_ai/simulation.py:210-224` (`run_simulation`), `src/emo_ai/escalation.py:225-251` (`update_hybrid_mode`)
- **Reproduction conditions:**
  - `(a)` Critical entry: `P(0) = 0.90 >= theta_crit = 0.85`, `mode = 0`, `dt = 1.0`, `E = [0.8, 0.2, ...]`, active event `u[0] = 0.5`. Compare starting in `mode = 0` vs `mode = 1`.
  - `(b)` Dwell entry: `dwell_enter = 5.0`, `P(0) = 0.60 >= theta_on = 0.50`, `mode = 0`, `dt = 1.0`.
  - `(c)` Dwell exit (`1 → 0`): `dwell_exit = 10.0`, `P(0) = 0.15 <= theta_off = 0.20`, `mode = 1`, `dt = 2.0`, no events.
- **Expected behavior:** Specification-dependent: either post-step transition (current implementation: mode switches take effect on the *next* step) or pre-step critical transition (if `P(0) >= theta_crit` should govern step `[0, dt]`).
- **Actual behavior & numerical evidence:**
  - **`(a)` Critical entry (`P(0) = 0.90`, `dt = 1.0`):**
    - Starting `mode = 0`: `t=0 mode=0 ep=0 E+X=0.800000` → `t=1 P=0.898908 mode=1 ep=1 E+X=0.832042`.
    - Counterfactual starting `mode = 1`: `t=1 P=0.900778 mode=1 ep=0 E+X=0.850819`.
    - Difference over the single critical step `[0, 1]`: `ΔE+X = -0.018777`, `ΔP = -0.001870` because `[0, 1]` integrated under `mode = 0`.
  - **`(b)` Dwell entry (`dwell_enter = 5.0`, `dt = 1.0`):**
    - `t=4`: `mode=0, P=0.642272`.
    - `t=5`: flips to `mode=1, ep=1, P=0.653083, E+X=0.878214` (after integrating `[4, 5]` under `mode=0`).
    - `t=6`: `E+X=0.900664` (first step integrated under `mode=1`).
  - **`(c)` Dwell exit (`dwell_exit = 10.0`, `dt = 2.0`):**
    - `t=8`: `mode=1, P=0.146443`.
    - `t=10`: flips to `mode=0, ep=1, P=0.145567` (after integrating `[8, 10]` under `mode=1`).
    - `t=12`: `P=0.144118` (first step integrated under `mode=0`).
- **Severity:** **Low–Medium**
- **Research impact:** Mode transitions lag by up to one step `dt` relative to `P(0)` threshold crossings; small at `dt = 1.0`, material if large `dt` is used under Architecture C.
- **Classification:** **`CONFIRMED`** (post-step lag) / **`REQUIRES SPECIFICATION DECISION`** (intended discrete-event transition timing).

---

## Read-Only Preservation & Manifest Verification

- **Pre-audit manifest (`/tmp/d005_1_p2_pre_manifest.json`):** `76` files.
- **Post-audit scan of `/app/applet/emo-ai-lab`:** `81` files.
  - **`REMOVED`:** `[]`
  - **`CHANGED`:** `[]`
  - **`ALL_76_SHA256_MATCH`:** **`True`** (all 76 original files match byte-for-byte in size and SHA-256).
  - **`ADDED` (reported transparently, left untouched):** `['.pytest_cache/.gitignore', '.pytest_cache/CACHEDIR.TAG', '.pytest_cache/README.md', '.pytest_cache/v/cache/lastfailed', '.pytest_cache/v/cache/nodeids']` (pytest cache directory present on disk; no source, config, experiment, test, doc, or result file was added or modified).

---

## Part 2 Completion Status

Part 2 of 5 (reassessment of Directive 005 simulation defects `001–009`) is complete. No code, equations, configs, tests, docs, or result artifacts in `/app/applet/emo-ai-lab` were modified. Awaiting **Directive 005.1 — Part 3 of 5**.

<!-- END FILE: DIRECTIVE_005_1_PART_2_DEFECT_REASSESSMENT.md -->

---


<!-- BEGIN FILE: DIRECTIVE_005_1_PART_3_NUMERICAL_VERIFICATION.md -->

# Emo-AI — Directive 005.1 (Part 3 of 5)

## Independent Numerical Verification and Stress Testing

- **Repository:** `/app/applet/emo-ai-lab`
- **Audit type:** Strictly read-only (**Modification authorization: NONE**)
- **Canonical v0.1 architecture (Dec 18, 2026 decision):** 3 paired axes (`X, Y, Z`), 6 independent directional coordinates `E(t) ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling opposing activations.
- **Independent references used (no `emo_ai` calls inside reference math):**
  1. **Closed-form analytical solutions** for exponential decay of `E(t)` and `P(t)`, constant-input `E(t)`, zero-input invariance, equilibrium invariance, and attractor convergence.
  2. **Exact 2×2 matrix exponential** (`scipy.linalg.expm`) for linear coupled `(E(t), B(t))` baseline migration with `u = 0`.
  3. **Independent high-order adaptive ODE solver** (`scipy.integrate.solve_ivp(..., method="DOP853", rtol=1e-13, atol=1e-15)`) with standalone re-implemented RHS equations for coupled antisymmetric `beta_coupling` and the full nonlinear `B1` `(E, B, P)` system.
- **Runtime environment:** Isolated venv `/tmp/d005_venv` (`Python 3.11.2`, `numpy==2.4.6`, `scipy==1.17.1`), executed with `PYTHONDONTWRITEBYTECODE=1`.
- **Reproducibility metadata:** `git_commit = "no_git_repo"`, `engine_sha256 = "8b0a88a388d7ae29"`, `spec_version = "0.1-audit-aligned"`.

### Reference Limitations

- Analytical closed-form solutions hold only over intervals with piecewise-constant `(u, lam, kap, B, mode, permissions)` and uncoupled `beta_coupling = 0`.
- `DOP853` (`rtol=1e-13, atol=1e-15`) provides ~12–13 accurate digits on smooth segments, but `max(0, R_pos - theta_rel)**1.5` has only `C^1` smoothness at `R_pos = theta_rel`, and `baseline_dwell_time >= min_dwell_time` / `disp >= min_displacement` / `update_hybrid_mode` are piecewise-discontinuous gates that limit high-order Runge–Kutta convergence across switching times.
- Engine midpoint sampling (`ev.t_start <= t_mid <= ev.t_end`) introduces `O(dt)` switching bias whenever `custom_times` omits event boundaries (quantified in Part 2 §`001`).

---

## `001` — Analytical Verification

### 1.1 Exponential decay of `E(t)` (`Arch A`, `FROZEN` baseline, `u = 0`, `E0 = 0.9`, `B = 0.2`, `lam = 0.05`, `T = 50`, `dt = 1.0`)

- **Closed-form reference:** `E(50) = 0.2 + 0.7 * exp(-2.5) = 0.257459499037`

| Solver | Actual `E(50)` | Abs error | Rel error |
| --- | ---: | ---: | ---: |
| `euler` | `0.253861482694` | `3.598e-03` | `1.398e-02` |
| `rk4` | `0.257459506837` | `7.800e-09` | `3.030e-08` |
| `rk45` | `0.257459499038` | `1.554e-12` | `6.035e-12` |
| `exact` | `0.257459499037` | `5.551e-17` | `2.156e-16` |

### 1.2 Exponential decay of `P(t)` (`Arch B1`, `FROZEN` baseline, `u = 0`, `P0 = 0.9`, `alpha_down = 0.005`, `T = 100`)

- **Closed-form reference:** `P(100) = 0.9 * exp(-0.5) = 0.545877593741`

| `dt` | Solver | Actual `P(100)` | Abs error | Rel error |
| ---: | --- | ---: | ---: | ---: |
| `1.0` | `euler` | `0.545193392842` | `6.842e-04` | `1.253e-03` |
| `1.0` | `rk4` | `0.545877593743` | `1.427e-12` | `2.615e-12` |
| `1.0` | `rk45` | `0.545877593741` | `0.000e+00` | `0.000e+00` |
| `1.0` | `exact` | `0.545878735261` | `1.142e-06` | `2.091e-06` |
| `20.0` | `euler` | `0.531441000000` | `1.444e-02` | `2.645e-02` |
| `20.0` | `rk4` | `0.545877840981` | `2.472e-07` | `4.529e-07` |
| `20.0` | `rk45` | `0.545877593956` | `2.147e-10` | `3.933e-10` |
| `20.0` | `exact` | `0.546368188784` | **`4.906e-04`** | **`8.987e-04`** |

*Finding:* `exact` is **not** analytically exact for `P(t)` — it uses 2nd-order explicit midpoint Euler (`integration.py:114`), producing ~`430×` larger error when `dt` increases `20×` (`20² = 400`).

### 1.3 Coupled first-order baseline migration (`Arch A`, `GATED_SLOW_EMA`, `min_dwell=0`, `min_disp=0`, `u = 0`, `lam = 0.05`, `tau_B = 100`, `E0 = 0.8`, `B0 = 0.2`, `T = 50`, `dt = 1.0`)

- **Exact 2×2 matrix exponential reference (`expm`):** `E(50) = 0.324893534184`, `B(50) = 0.295021293163`

| Solver | Actual `E(50)` | `E` abs / rel err | Actual `B(50)` | `B` abs / rel err |
| --- | ---: | ---: | ---: | ---: |
| `euler` | `0.322665363280` | `2.228e-03` / `6.858e-03` | `0.295466927344` | `4.456e-04` / `1.511e-03` |
| `rk4` | `0.324893542663` | `8.479e-09` / `2.610e-08` | `0.295021291467` | `1.696e-09` / `5.748e-09` |
| `rk45` | `0.324893534186` | `1.715e-12` / `5.278e-12` | `0.295021293163` | `3.428e-13` / `1.162e-12` |
| `exact` | `0.324911850119` | `1.832e-05` / `5.638e-05` | `0.295037424491` | `1.613e-05` / `5.468e-05` |

### 1.4 Constant-input response (`Arch A`, `FROZEN` baseline, `u = 0.8`, `lam = 0.05`, `kap = 0.20`, `E0 = 0.2`, `B = 0.2`, `T = 40`, `dt = 1.0`)

- **Analytical reference:** `k_eff = 0.21`, `E_star = 0.809523809524`, `E(40) = 0.809386747536`

| Solver | Actual `E(40)` | Abs error | Rel error |
| --- | ---: | ---: | ---: |
| `euler` | `0.809474823259` | `8.808e-05` | `1.088e-04` |
| `rk4` | `0.809386725297` | `2.224e-08` | `2.748e-08` |
| `rk45` | `0.809386747515` | `2.110e-11` | `2.607e-11` |
| `exact` | `0.809386747536` | `1.110e-16` | `1.372e-16` |

*Note on default `GATED_SLOW_EMA` baseline:* With `SimulationConfig()` defaults (`min_dwell_time = 30.0`, `tau_B = 600.0`), `B` begins migrating upward at `t = 30.0s`, moving `E(40)` to `~0.8108` (`+1.4e-3` above fixed-`B` `E_star`) and `E(300)` to `0.863931` (`+0.0544` above fixed-`B` `E_star`).

### 1.5 Zero-input invariance, 1.6 Equilibrium invariance, and 1.9 Attractor convergence

- **Zero-input (`B1`, `E0 = B0 = 0.2`, `P0 = 0.0`, `u = 0`, `T = 50`, `dt = 1.0`):** `max|E-0.2| = 0.000e+00`, `max|B-0.2| = 0.000e+00`, `max|P| = 0.000e+00` across all 4 solvers.
- **Equilibrium (`Arch A`, `FROZEN` baseline, `E0 = E_star = 0.809523809524`, `u = 0.8`, `B = 0.2`, `T = 50`, `dt = 1.0`):** `max|E - E_star| = 0.000e+00` across all 4 solvers.
- **Attractor convergence (`Arch A`, `FROZEN` baseline, `u = 0.8`, `T = 300`, `dt = 1.0`):** `RK4 = 0.809523809524`, `abs_err = 3.331e-16` relative to `E_star`.

### 1.7 Boundary excursion policies (`E = [1.0, 0.0, 0.5, 0.5, 0.9, 0.1]`, `B = [1.0, 0.0, 1.0, 0.0, 0.5, 0.5]`)

| Policy | `R_pos` | `R_neg` | `zero_pos_headroom` | `zero_neg_headroom` |
| --- | --- | --- | --- | --- |
| `strict_exact` | `[0.0, 0.0, 0.0, 0.5, 0.8, 0.0]` | `[0.0, 0.0, 0.5, 0.0, 0.0, 0.8]` | `[T, F, T, F, F, F]` | `[F, T, F, T, F, F]` |
| `clamped_baseline` | `[1.0, 0.0, 0.0, 0.4737, 0.8, 0.0]` | `[0.0, 1.0, 0.4737, 0.0, 0.0, 0.8]` | `[F, F, F, F, F, F]` | `[F, F, F, F, F, F]` |
| `epsilon_regularized` | `[0.0, 0.0, 0.0, 0.5, 0.8, 0.0]` | `[0.0, 0.0, 0.5, 0.0, 0.0, 0.8]` | `[F, F, F, F, F, F]` | `[F, F, F, F, F, F]` |

All policies produce strictly finite outputs in `[0, 1]`.

### 1.8 Coupled antisymmetric damped trajectory (`Arch A`, `beta[0,1]=+0.15`, `beta[1,0]=-0.15`, `E0=[0.8,0.2,...]`, `B=0.2`, `T=40`, `dt=1.0`)

- **Independent `DOP853` (`rtol=1e-13, atol=1e-15`) reference:** `E[0] = 0.3998398615`, `E[1] = 0.0877065057`

| Solver | `E[0]` | `E[1]` | `max_traj_abs` | `rel_err(E[0])` | Fallback `notes` |
| --- | ---: | ---: | ---: | ---: | --- |
| `euler` | `0.3963830813` | `0.0880391521` | `6.276e-03` | `8.645e-03` | `[]` |
| `rk4` | `0.3998398827` | `0.0877065224` | `3.462e-07` | `5.303e-08` | `[]` |
| `rk45` | `0.3998398615` | `0.0877065057` | `3.797e-10` | `3.162e-11` | `[]` |
| `exact` | `0.3998398827` | `0.0877065224` | `3.462e-07` | `5.303e-08` | `[]` (silent RK4 fallback) |

---

## `002` — Timestep Convergence

### 2.1 Smooth uncoupled `Arch A` (`FROZEN` baseline, `u = 0.8`, `lam = 0.05`, `kap = 0.20`, `E0 = 0.2`, `B = 0.2`, `T = 40`) vs exact analytical trajectory

| Solver | `dt` | `E_end` | `max_err` | `rel_err` | Emp. order `p` | `ms` | `clips` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `euler` | `10.00` | `0.600000000000` | `2.651e-01` | `3.275e-01` | — | `1.97` | **`2`** |
| `euler` | `5.00` | `0.809523809500` | `2.438e-01` | `3.011e-01` | `0.12` | `2.84` | `0` |
| `euler` | `2.00` | `0.809512497233` | `5.809e-02` | `7.176e-02` | `1.57` | `6.57` | `0` |
| `euler` | `1.00` | `0.809474823259` | `2.574e-02` | `3.180e-02` | `1.17` | `12.40` | `0` |
| `euler` | `0.50` | `0.809438532212` | `1.232e-02` | `1.521e-02` | `1.06` | `25.38` | `0` |
| `euler` | `0.25` | `0.809414749483` | `6.018e-03` | `7.435e-03` | `1.03` | `51.14` | `0` |
| `euler` | `0.10` | `0.809398475958` | `2.375e-03` | `2.934e-03` | `1.01` | `129.73` | `0` |
| `rk4` | `10.00` | `0.807718044767` | `3.952e-02` | `4.881e-02` | — | `3.25` | `0` |
| `rk4` | `5.00` | `0.809355795507` | `5.498e-03` | `6.792e-03` | `2.85` | `4.90` | `0` |
| `rk4` | `2.00` | `0.809386322528` | `8.148e-05` | `1.007e-04` | `4.60` | `11.62` | `0` |
| `rk4` | `1.00` | `0.809386725297` | `4.326e-06` | `5.344e-06` | `4.24` | `23.02` | `0` |
| `rk4` | `0.50` | `0.809386746263` | `2.476e-07` | `3.059e-07` | `4.13` | `45.47` | `0` |
| `rk4` | `0.25` | `0.809386747460` | `1.483e-08` | `1.832e-08` | `4.06` | `92.83` | `0` |
| `rk4` | `0.10` | `0.809386747534` | `3.698e-10` | `4.568e-10` | `4.03` | `246.46` | `0` |
| `rk45` | `10.00` | `0.809386742161` | `5.374e-09` | `6.639e-09` | — | `32.59` | `0` |
| `rk45` | `5.00` | `0.809386743029` | `5.190e-09` | `6.411e-09` | `0.05` | `37.63` | `0` |
| `rk45` | `2.00` | `0.809386747198` | `4.595e-09` | `5.676e-09` | `0.13` | `68.32` | `0` |
| `rk45` | `1.00` | `0.809386747515` | `2.403e-09` | `2.968e-09` | `0.94` | `103.81` | `0` |
| `rk45` | `0.50` | `0.809386747535` | `5.703e-11` | `7.045e-11` | `5.40` | `176.52` | `0` |
| `rk45` | `0.25` | `0.809386747536` | `7.075e-12` | `8.740e-12` | `3.01` | `303.24` | `0` |
| `rk45` | `0.10` | `0.809386747536` | `8.160e-14` | `1.008e-13` | `4.87` | `697.17` | `0` |
| `exact` | `10.00` | `0.809386747536` | `5.551e-17` | `6.857e-17` | — | `2.88` | `0` |
| `exact` | `5.00` | `0.809386747536` | `1.110e-16` | `1.371e-16` | — | `3.83` | `0` |
| `exact` | `2.00` | `0.809386747536` | `1.110e-16` | `1.371e-16` | — | `8.05` | `0` |
| `exact` | `1.00` | `0.809386747536` | `1.110e-16` | `1.371e-16` | — | `15.57` | `0` |
| `exact` | `0.50` | `0.809386747536` | `2.220e-16` | `2.743e-16` | — | `31.66` | `0` |
| `exact` | `0.25` | `0.809386747536` | `2.220e-16` | `2.743e-16` | — | `62.36` | `0` |
| `exact` | `0.10` | `0.809386747536` | `3.331e-16` | `4.114e-16` | — | `157.24` | `0` |

*Takeaway:* Theoretical orders confirmed cleanly (`euler` `O(dt^1)`, `rk4` `O(dt^4)`, `rk45` adaptive tolerance-limited, `exact` machine precision). At `dt = 10.0`, `euler` violates its linear stability bound (`k_eff * dt = 2.1 > 2.0`) and clips twice.

### 2.2 Coupled nonlinear `B1` (`E, B, P`, `u = 0.8`, `tau_B = 100`, `min_dwell = 0`, `min_disp = 0`, `T = 60`) vs independent `DOP853`

- **Independent `DOP853` (`rtol=1e-13, atol=1e-15`) reference:** `E = 0.9763519915`, `B = 0.5158007823`, `P = 0.8709138738`

| Solver | `dt` | `E_end` | `B_end` | `P_end` | `maxE` | `maxB` | `maxP` | Emp. order `p` | `ms` | `clips` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `euler` | `10.00` | `0.89616899` | `0.49156977` | `0.90058373` | `2.35e-01` | `3.72e-02` | `1.84e-01` | — | `3.07` | **`3`** |
| `euler` | `5.00` | `0.97656224` | `0.52016801` | `0.89225281` | `2.26e-01` | `1.17e-02` | `7.72e-02` | `0.06` | `4.69` | `0` |
| `euler` | `2.00` | `0.97672599` | `0.51720465` | `0.87891622` | `5.38e-02` | `2.84e-03` | `2.00e-02` | `1.57` | `10.37` | `0` |
| `euler` | `1.00` | `0.97653984` | `0.51649119` | `0.87490948` | `2.37e-02` | `1.28e-03` | `9.53e-03` | `1.18` | `21.61` | `0` |
| `euler` | `0.50` | `0.97644595` | `0.51614196` | `0.87290659` | `1.13e-02` | `6.12e-04` | `4.64e-03` | `1.07` | `47.30` | `0` |
| `euler` | `0.25` | `0.97639896` | `0.51597019` | `0.87190850` | `5.51e-03` | `3.00e-04` | `2.29e-03` | `1.04` | `83.07` | `0` |
| `rk4` | `10.00` | `1.00000000` | `0.51532712` | `0.87529359` | `1.22e-01` | `2.56e-03` | `8.02e-02` | — | `6.50` | **`4`** |
| `rk4` | `5.00` | `0.97636265` | `0.51601681` | `0.87137481` | `6.00e-03` | `3.36e-04` | `7.18e-03` | `4.08` | `9.53` | `0` |
| `rk4` | `2.00` | `0.97635222` | `0.51580413` | `0.87091944` | `8.09e-05` | `5.59e-06` | `9.49e-05` | `4.72` | `23.89` | `0` |
| `rk4` | `1.00` | `0.97635188` | `0.51580000` | `0.87091215` | `1.23e-05` | `9.27e-07` | `2.15e-05` | **`2.14`** | `46.01` | `0` |
| `rk4` | `0.50` | `0.97635201` | `0.51580092` | `0.87091416` | `9.86e-07` | `1.64e-07` | `3.43e-06` | **`2.65`** | `87.87` | `0` |
| `rk4` | `0.25` | `0.97635199` | `0.51580075` | `0.87091380` | `3.48e-07` | `4.33e-08` | `9.33e-07` | **`1.88`** | `176.50` | `0` |
| `rk45` | `10.00` | `0.97635198` | `0.51580078` | `0.87091387` | `7.87e-09` | `2.68e-10` | `2.00e-09` | — | `73.69` | `0` |
| `rk45` | `5.00` | `0.97635198` | `0.51580078` | `0.87091387` | `9.99e-09` | `3.21e-10` | `2.15e-09` | `-0.34` | `83.08` | `0` |
| `rk45` | `2.00` | `0.97635199` | `0.51580078` | `0.87091387` | `1.72e-08` | `1.91e-09` | `4.23e-08` | `-1.57` | `126.60` | `0` |
| `rk45` | `1.00` | `0.97635199` | `0.51580078` | `0.87091387` | `1.71e-08` | `2.07e-09` | `4.29e-08` | `-0.02` | `210.72` | `0` |
| `rk45` | `0.50` | `0.97635199` | `0.51580078` | `0.87091387` | `1.57e-08` | `2.05e-09` | `4.30e-08` | `-0.00` | `394.47` | `0` |
| `rk45` | `0.25` | `0.97635199` | `0.51580078` | `0.87091387` | `1.71e-08` | `2.24e-09` | `4.69e-08` | `-0.12` | `632.23` | `0` |
| `exact` | `10.00` | `0.97447915` | `0.50622373` | `0.85223658` | `2.21e-02` | `1.11e-02` | `6.27e-02` | — | `3.64` | `0` |
| `exact` | `5.00` | `0.97587856` | `0.51322063` | `0.86713976` | `8.84e-03` | `3.05e-03` | `1.39e-02` | `2.18` | `7.01` | `0` |
| `exact` | `2.00` | `0.97627510` | `0.51537095` | `0.87034971` | `1.50e-03` | `5.11e-04` | `2.29e-03` | `1.97` | `14.40` | `0` |
| `exact` | `1.00` | `0.97633245` | `0.51569006` | `0.87077126` | `4.02e-04` | `1.32e-04` | `6.17e-04` | `1.89` | `28.73` | `0` |
| `exact` | `0.50` | `0.97634722` | `0.51577382` | `0.87088047` | `9.39e-05` | `3.22e-05` | `1.36e-04` | `2.19` | `57.89` | `0` |
| `exact` | `0.25` | `0.97635078` | `0.51579387` | `0.87090522` | `2.50e-05` | `8.25e-06` | `3.72e-05` | `1.86` | `114.61` | `0` |

*Key insight:* All four solvers converge toward the independent `DOP853` reference on this smooth-gated problem, **but**:
- `rk4` order drops from `~4` to `~2` below `dt = 2.0` due to the non-smooth `max(0, R_pos - 0.30)**1.5` threshold crossing (`C^1`, not `C^4`).
- `exact` exhibits clean **2nd-order (`O(dt^2)`)** midpoint-split convergence (`p = 1.86–2.19`).
- `rk45` saturates at `~4.7e-8` (its internal `rtol=1e-8, atol=1e-10` limit, not `dt`).

---

## `003` — Cross-Integrator Comparison

Method-derived expected discrepancy bounds (relative to `rk45`, `rtol=1e-8`): `O(dt)` (`~1e-2`–`2e-1`) for `euler`, `O(dt^2)` (`~1e-4`–`1e-2`) for `exact` (midpoint-split), and `O(dt^4)` (`~1e-6`–`1e-3`, degraded to `O(dt^2)` across `R_pos = theta_rel` and discontinuous across dwell gates) for `rk4`.

### 3.1 `B1` (`T = 60`, trusted `[0, 30]` amp `0.8` + uncorroborated `MODEL_GENERATED` `[10, 20]` amp `0.5`)

| `dt` | Solver | `E_end` | `B_end` | `P_end` | `dE` vs `rk45` | `dB` vs `rk45` | `dP` vs `rk45` | `acc` / `rej` | `dw_end` | `clips` |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: | ---: | ---: |
| `1.0` | `euler` | `0.578052` | `0.200000` | `0.571898` | `2.39e-02` | `5.95e-09` | `9.07e-03` | `30 / 10` | `0.0` | `0` |
| `1.0` | `rk4` | `0.578139` | **`0.200207`** | `0.564378` | `9.94e-05` | **`2.07e-04`** | `1.80e-05` | `30 / 10` | `0.0` | `0` |
| `1.0` | `rk45` | `0.578039` | `0.200000` | `0.564384` | `0` | `0` | `0` | `30 / 10` | `0.0` | `0` |
| `1.0` | `exact` | `0.577903` | `0.200000` | `0.563994` | `3.83e-04` | `5.95e-09` | `6.02e-04` | `30 / 10` | `0.0` | `0` |
| `4.0` | `euler` | `0.579948` | `0.200000` | `0.600952` | `1.54e-01` | `0` | `4.84e-02` | `9 / 3` | `0.0` | `0` |
| `4.0` | `rk4` | `0.578152` | `0.200000` | `0.564904` | `2.06e-03` | `0` | `2.01e-03` | `9 / 3` | `0.0` | `0` |
| `4.0` | `rk45` | `0.578039` | `0.200000` | `0.564384` | `0` | `0` | `0` | `9 / 3` | `0.0` | `0` |
| `4.0` | `exact` | `0.576372` | `0.200000` | `0.559551` | `4.74e-03` | `0` | `6.89e-03` | `9 / 3` | `0.0` | `0` |

*Discrepancy explanation:* At `dt = 1.0`, **`rk4` uniquely shifted `B_end` to `0.200207`** (vs `0.200000` for `euler`, `exact`, and `rk45`) because `RK4` evaluates `k2, k3, k4` with `new_base_dwell + {0.5, 0.5, 1.0}` — crossing `min_dwell_time = 30.0` during step `[29, 30]` (Part 2 §`002a`). Event acceptance/rejection counts match across all 4 solvers for a given `dt` (`30/10` at `dt=1.0`, `9/3` at `dt=4.0`).

### 3.2 `Arch C` hybrid mode (`T = 80`, `P0 = 0.45`, `alpha_down_mode1 = 0.05`, surge `[0, 15]` amp `0.9`)

| `dt` | Solver | `E_end` | `P_end` | `dE` vs `rk45` | `dP` vs `rk45` | Mode flips `(t, new_mode)` | `epoch` | `clips` |
| ---: | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| `1.0` | `euler` | `0.305075` | `0.100733` | `2.26e-02` | `5.06e-03` | `[(8.0, 1), (45.0, 0)]` | `2` | `0` |
| `1.0` | `rk4` | `0.309468` | `0.104667` | `1.78e-05` | `5.56e-06` | `[(8.0, 1), (45.0, 0)]` | `2` | `0` |
| `1.0` | `rk45` | `0.309468` | `0.104667` | `0` | `0` | `[(8.0, 1), (45.0, 0)]` | `2` | `0` |
| `1.0` | `exact` | `0.309470` | `0.104705` | `1.24e-04` | `3.21e-04` | `[(8.0, 1), (45.0, 0)]` | `2` | `0` |
| `4.0` | `euler` | `0.297001` | `0.104349` | `1.50e-01` | `1.06e-01` | **`[(12.0, 1), (44.0, 0)]`** | `2` | **`1`** |
| `4.0` | `rk4` | `0.308903` | `0.109705` | `9.98e-03` | `3.06e-03` | `[(8.0, 1), (44.0, 0)]` | `2` | `0` |
| `4.0` | `rk45` | `0.308852` | `0.109484` | `0` | `0` | `[(8.0, 1), (44.0, 0)]` | `2` | `0` |
| `4.0` | `exact` | `0.308926` | `0.110232` | `1.92e-03` | `4.86e-03` | `[(8.0, 1), (44.0, 0)]` | `2` | `0` |

*Discrepancy explanation:* All 4 solvers agree on flip times at `dt = 1.0` (`8.0` and `45.0`), whereas at `dt = 4.0` `euler` lags entry by one step (`t = 12.0` vs `8.0`) and clips once.

---

## `004` — Boundary and Stress Testing

### 4.1 `EmoState` boundaries & non-finite inputs
- `E[0] ∈ {0.0, 1.0, 1e-12, 1-1e-12}` → **`ACCEPTED`**.
- `E[0] ∈ {-1e-12, 1+1e-12, NaN, +Inf, -Inf}` → **`REJECTED (ValueError)`**.
- *(Non-finite `u` in `integrate_step` verified in Part 2 §`004c`: raises `ValueError` with `non_finite_events=0` under `RK4`/`EXACT` and `FloatingPointError` with `non_finite_events=1` under `EULER`.)*

### 4.2 Extreme input amplitude `u` (`Arch A`, `dt = 1.0`, single step from `E = 0.2, B = 0.2`)

| `u` | `euler` (`clips`) | `rk4` (`clips`) | `rk45` (`clips`) | `exact` (`clips`) |
| ---: | --- | --- | --- | --- |
| `1e-12` | `0.200000` (`0`) | `0.200000` (`0`) | `0.200000` (`0`) | `0.200000` (`0`) |
| `1.0` | `0.360000` (`0`) | `0.341562` (`0`) | `0.341567` (`0`) | `0.341567` (`0`) |
| `10.0` | `1.000000` (**`1`**) | `0.993667` (`0`) | `0.880012` (`0`) | `0.880012` (`0`) |
| `100.0` | `1.000000` (**`1`**) | `1.000000` (**`1`**) | `0.998005` (`0`) | `0.998005` (`0`) |
| `1e6` | `1.000000` (**`1`**) | `1.000000` (**`1`**) | `1.000000` (`0`) | `1.000000` (`0`) |

### 4.3 Long simulation (`T = 10000`, `dt = 10.0`, `1000` steps, `B1`, `ev [0, 5000]` amp `0.8`)

| Solver | `E_end` | `B_end` | `P_end` | Finite | `clips` | Wall time (`ms`) |
| --- | ---: | ---: | ---: | :---: | ---: | ---: |
| `euler` | `0.881608` | `0.881608` | `0.000000` | `True` | **`250`** | `322.5` |
| `rk4` | `0.900031` | `0.900031` | `0.000000` | `True` | **`498`** | `752.1` |
| `rk45` | `0.895358` | `0.895358` | `0.000000` | `True` | `0` | `3975.1` |
| `exact` | `0.895656` | `0.895656` | `0.000000` | `True` | `0` | `429.1` |

*Finding:* At `dt = 10.0`, **`rk4` clips on 498 of 1000 steps** (nearly every forced step under elevated `P`) and drifts `+0.0047` above `rk45`, while `exact` stays clip-free and is `~9.3×` faster than `rk45`.

### 4.4 Extreme `dt` (`B1`, `E0 = 0.9`, `B = 0.2`, `P0 = 0.8`, `u = 0`, `alpha_down = 0.005`)

| `dt` | `euler` (`E, P, clips`) | `rk4` (`E, P, clips`) | `rk45` (`E, P, clips`) | `exact` (`E, P, clips`) |
| ---: | --- | --- | --- | --- |
| `-1.0` | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) |
| `0.0` | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) |
| `1e-4` | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) |
| `500.0` | **`0.0000, 0.0000`** (`1`) | **`0.0000, 0.0000`** (`1`) | `0.2000, 0.0657` (`0`) | `0.2000,` **`0.8000`** (`0`) |

### 4.5 Extreme decay parameters at `dt = 1.0`

**4.5a Unmodulated `Arch A` (`E0 = 0.9, B = 0.2, u = 0, dt = 1.0`):**

| `lam * dt` | Exact `E` | `euler` (`c`) | `rk4` (`c`) | `rk45` (`c`) | `exact` (`c`) |
| ---: | ---: | --- | --- | --- | --- |
| `1e-9` | `0.900000` | `0.900000` (`0`) | `0.900000` (`0`) | `0.900000` (`0`) | `0.900000` (`0`) |
| `0.5` | `0.624571` | `0.550000` (`0`) | `0.624740` (`0`) | `0.624571` (`0`) | `0.624571` (`0`) |
| `1.9` | `0.304698` | **`0.000000`** (`1`) | `0.297225` (`0`) | `0.304698` (`0`) | `0.304698` (`0`) |
| `2.0` | `0.294735` | **`0.000000`** (`1`) | `0.266667` (`0`) | `0.294735` (`0`) | `0.294735` (`0`) |
| `2.5` | `0.257459` | **`0.000000`** (`1`) | **`0.170833`** (`0`) | `0.257460` (`0`) | `0.257459` (`0`) |
| `5.0` | `0.204717` | **`0.000000`** (`1`) | **`0.000000`** (`1`) | `0.204717` (`0`) | `0.204717` (`0`) |

**4.5b Coupled `B1` (`E0 = 0.9, B = 0.2, P0 = 0.9, u = 0, dt = 1.0`, `lam = alpha_down`):**
- At `lam = alpha_down = 2.5`: true `P(1) = 0.0739`; `rk45` gives `P = 0.0739` (`c=0`), `euler`/`rk4` clip `P` to `0.0000` (`c=1`), and **`exact` stalls `P` at `0.9000` (`c=0`)**.
- At `lam = alpha_down = 5.0`: true `P(1) = 0.0061`; `rk45` gives `P = 0.0061` (`c=0`), `euler`/`rk4` clip `P` to `0.0000` (`c=1`), and **`exact` stalls `P` at `0.9000` (`c=0`)**.
*(Because `B1` scales `lam_eff = lam / (1 + 2*P)`, `exact`'s stalled `P` also changes `E(1)` relative to `rk45`: `0.2575` vs `0.3402` at `2.5`, and `0.2047` vs `0.2130` at `5.0`.)*

### 4.6 Near-threshold dwell, 4.7 Near-critical mode transitions, 4.8–4.10 Events

- **4.6 Near-threshold dwell (`integrate_step`, `dt = 1.0`, `E = 0.8, B = 0.2`):**
  - `dw = 29.999`: `euler = 0.20000000`, `exact = 0.20000000`, **`rk4 = 0.20080821`**, **`rk45 = 0.20097406`**.
  - `dw = 30.000`: `euler = 0.20100000`, `rk4 = 0.20097461`, `rk45 = 0.20097461`, `exact = 0.20097480`.
  - `dw = 30.001`: identical to `30.000`.
- **4.7 Near-critical mode transition (`Arch C`, `dt = 1.0`, zero-amp trusted event):**
  - `P0 = 0.849999 / 0.850000 / 0.850001` → `P1 = 0.845760 / 0.845761 / 0.845762`, **`mode = 0`, `epoch = 0`** (post-step check misses `theta_crit = 0.85` because `P` decayed during `[0, 1]`).
  - `P0 = 0.8542 / 0.8543 / 0.8545` → `P1 = 0.849940 (m=0) / 0.850039 (m=1, ep=1) / 0.850238 (m=1, ep=1)`.
- **4.8 Opposing simultaneous activations (`+X = 0.9, -X = 0.8`, `T = 10`, `dt = 1.0`, `B1`):**
  - `E+X = 0.858248`, `E-X = 0.833211`, **`axis_conflict C_X = 0.833211`**, `P = 0.425574` (non-canceling confirmed!).
- **4.9 Irregular short spike (`[2.001, 2.002]`, `custom_times = [0, 2, 5, 10]` vs uniform+bounds):**
  - `custom`: `acc = 0`, `maxE = 0.20000000` (completely missed).
  - `unif+bounds`: `acc = 1`, `maxE = 0.20014398`.
- **4.10 Overlapping same-coordinate events (`2 × amp = 0.8` on `[0, 5]`, `B1`, `dt = 1.0`):**
  - `u_step[0] = 1.60` (unclipped additive sum), `E_end = 0.820092`, `P_end = 0.163127`, `acc = 10`, `clips = 0`.

---

## Valid Operating Envelope

| Solver | Safe operating regime | Degraded regime | Failing / invalid regime |
| --- | --- | --- | --- |
| `euler` | `k_eff * dt <= 0.2`, `alpha_down * dt <= 0.2`, small `u` | `0.2 < k_eff * dt < 1.5` (large `O(dt)` error, delayed mode flips) | `k_eff * dt >= 2.0` or `alpha_down * dt >= 1.0` (oscillation/clipping) |
| `rk4` | Smooth segments, `k_eff * dt <= 1.0`, `alpha_down * dt <= 1.0`, no dwell straddling | Threshold crossings (`O(dt^2)`), dwell straddling (double-advance bug) | `k_eff * dt >= 2.78` (e.g. `dt = 10` in long `B1` runs: 498/1000 clips; `lam*dt = 5.0` clips) |
| `rk45` | Smooth/stiff/high-`u`/long runs (`clips = 0` everywhere tested; `~4–9×` slower than `exact`/`rk4`) | Dwell straddling inside `run_simulation` (double-advance bug), `C^1`/gate switching | Invalid `u = NaN/Inf` (raises `ValueError` before `non_finite_events` counter) |
| `exact` | Uncoupled `Arch A` with `beta = 0` (machine precision for all `dt > 0`); coupled `B1` at small `alpha_down * dt <= 0.1` and `dt / tau_B <= 0.1` | Coupled `B1/B2/B3/C` with moderate `dt` (`O(dt^2)` midpoint-Euler error); silent RK4 fallback if `beta_eff != 0` | `alpha_down * dt >= 2.0` (`P` completely stalls at `P(0)`, `clips = 0`) or `dt / tau_B >= 2.0` (`B` collapses to `0.0`, `clips = 0`) |

**Common invalid regimes for all solvers:**
- `custom_times` omitting event boundaries (silently drops/distorts events).
- `dt < 0` (silently returns unchanged state).
- `u = NaN / Inf` (inconsistent exception & `non_finite_events` counter).

---

## Untested Behaviors & Limitations

- Full multi-axis `B2` (3D) and `B3` (6D) long-run convergence sweeps against independent `DOP853` (Part 3 tested `A`, `B1`, and `C` directly).
- `BOUNDED_ANCHOR` baseline policy long-horizon stability & `clamp_min`/`clamp_max` boundary switching.
- Non-default `ModulationLaw` variants (`MICHAELIS_MENTEN`, `EXP_SATURATING`, `BOUNDED_HILL`) under `DOP853` convergence (note `hill_n > 1` with `p6 = 0`).
- Memory footprint and floating-point drift past `T = 10000` (e.g., `10^5+` steps).
- Multithreaded/concurrent reproducibility (engine is single-threaded deterministic).

---

## Read-Only Preservation & Manifest Verification

- **Pre-audit manifest (`/tmp/d005_1_p3_pre_manifest.json`):** `81` files.
- **Post-audit scan of `/app/applet/emo-ai-lab`:** `81` files.
- **`ADDED`: `[]`, `REMOVED`: `[]`, `CHANGED`: `[]`, `EXACT_MATCH`: `True`.**

---

## Part 3 Completion Status

Part 3 of 5 (independent numerical verification and stress testing) is complete. No files in `/app/applet/emo-ai-lab` were modified. Awaiting **Directive 005.1 — Part 4 of 5**.

<!-- END FILE: DIRECTIVE_005_1_PART_3_NUMERICAL_VERIFICATION.md -->

---


<!-- BEGIN FILE: DIRECTIVE_005_1_PART_4_OBSERVER_VALIDITY_REPRO.md -->

# Emo-AI — Directive 005.1 (Part 4 of 5)

## Observer Architecture, Experiment Validity, and Reproducibility

- **Repository:** `/app/applet/emo-ai-lab`
- **Audit type:** Strictly read-only (**Modification authorization: NONE**)
- **Canonical v0.1 architecture (Dec 18, 2026 decision):** 3 paired axes (`X, Y, Z`), 6 independent directional coordinates `E(t) ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling opposing activations.
- **Current engine metadata:** `git_commit = "no_git_repo"`, `engine_sha256 = "8b0a88a388d7ae29"`, `spec_version = "0.1-audit-aligned"`.

---

## `001` — Observer Architecture Audit

### Determination

**The intended intuitive observer / perception / appraisal layer does NOT exist in the current repository.** Do not implement it during this audit.

Repository-wide search (`src/`, `experiments/`, `tests/`, `*.md`) for `observer`, `perception`, `perceive`, `intuit`, `gut feel`, `suggest`, `memory_elig`, `cognitive mem`, `decision_auth`, and `truth` returned **zero code modules or classes**. The sole reference to an observer anywhere in the repository is one forward-looking sentence in `EXPERIMENT_REPORT.md:212`: *"whether observer-derived 6-coordinate semantics transfer cleanly to self-state correspondence."*

### Checklist of Required Observer Capabilities

| Intended Capability | Present in Repo? | Actual Mechanism / Evidence |
| --- | :---: | --- |
| Perception inputs (raw cues) | **No** | Callers directly supply pre-scored 6-vectors (`raw_appraisal`) inside `ObservationEvent` (`src/emo_ai/provenance.py:36-58`). |
| Cue interpretation / pattern recognition | **No** | No parser, encoder, classifier, or cue-to-appraisal mapping exists. |
| Appraisal generation | **No** | `raw_appraisal: tuple[float, float, float, float, float, float]` is an externally provided input field, not computed. |
| Confidence estimation | **No** | `confidence: float = 1.0` (`provenance.py:45`) is externally supplied and only range-checked `[0, 1]`. |
| Uncertainty estimation | **No** | `uncertainty: float = 0.0` (`provenance.py:46`) is externally supplied and only range-checked `[0, 1]`. |
| Suggestion / impression generation | **No** | No impression, hypothesis, or suggestion object exists. |
| Separation: observer output vs. subject affect | **No** | Because no observer layer exists, accepted `effective_impulse` passes straight into `integrate_step()` (`simulation.py:194-215`). |
| Direct observer-to-state mutation pathway | **N/A (none exists as a module)** | Any caller passing `corroborated=True` (default on `ObservationEvent`, `provenance.py:47`) drives `E`, `B`, `P` directly via `u_step`. |

### Layer Distinction (What Actually Exists)

| Conceptual Layer | Repository Status | Exact Location |
| --- | --- | --- |
| **Passive observation** | Present as immutable input DTO only | `ObservationEvent` (`src/emo_ai/provenance.py:36-58`) |
| **Pre-scored external appraisal** | Supplied by caller (synthetic scripts / tests) | `raw_appraisal`, `quality`, `confidence`, `uncertainty`, `corroborated`, `significance` (`provenance.py:43-48`) |
| **Actual observer computation** | **Absent** | — |
| **Provenance / admissibility filter** | Present (rule-based gate, not perception/truth adjudication) | `evaluate_provenance_gate()` (`src/emo_ai/provenance.py:70-127`) |
| **Subject affective dynamics** | Present (6-coord `E`, 6-coord `B`, escalation `P`) | `primary_dynamics.py`, `baselines.py`, `escalation.py`, `integration.py` |
| **Historical logs (simulation output)** | Present — **NOT cognitive memory** | `AffectSnapshot`, `SimulationResult.snapshots`, `E_hist`, `B_hist`, `P_hist` (`state.py:100-121`, `simulation.py:39-48`) |
| **Memory** | **Absent in code** (conceptual formula only in audit doc) | `SPECIFICATION_AUDIT.md:44` (`memory_eligibility` equation only) |
| **Decision process** | **Absent in code** (`update_hybrid_mode()` is a deterministic hysteresis regime switch, not a decision authority) | `update_hybrid_mode()` (`src/emo_ai/escalation.py:225-251`) |

*Epistemic note:* Because `ObservationEvent` accepts `quality=1.0, confidence=1.0, uncertainty=0.0, corroborated=True` by default, externally supplied confidence and uncertainty must **not** be treated as independently estimated by an observer.

---

## `002` — Experiment Validity Reassessment

*(Defect IDs refer to Directive 005.1 Part 2: `001a` custom_times omits event bounds; `002a` RK4/RK45 dwell double-advance; `003a` EXACT midpoint Euler / stall; `009` post-step hybrid mode lag.)*

| Experiment / Analysis | Primary Artifact | Classification | Affected by Defects? | Rationale & Quantitative Evidence |
| --- | --- | --- | --- | --- |
| **`Opt4`** (`[P1, P4, P5, P6]`) | `d002_identifiability_2x2.json`, `d003_exp_c_protocol_opt.json`, `d003_exp_d_identifiability_levels.json` | **`VALID WITH QUALIFICATIONS`** | No (`001a`, `002a`, `003a` do **not** trigger) | Uses `RK4`, `dt = 1.0`, `BaselinePolicy.FROZEN` (`identifiability_analysis.py:84-87`); excludes `P7`. Qualified because: (1) JSON artifacts lack **all** reproducibility metadata, and (2) `P6` assumes oracle initial `P(0)`. |
| **`ZeroOracle_Eopt4`** | `d003_exp_c_protocol_opt.json`, `d003_exp_d_identifiability_levels.json` | **`VALID WITH QUALIFICATIONS`** | No (`001a`, `002a`, `003a` do **not** trigger) | Uses `RK4`, `dt = 1.0`, `BaselinePolicy.FROZEN`; excludes `P7` (`ORIGINAL`: `[P2,P4,P5,P10]`, `BOUNDED_HILL_std`: `[P2,P4,P10,P11]`, `BOUNDED_HILL_n2_K45`: `[P2,P4,P8,P10]`). Qualified because JSON lacks **all** reproducibility metadata. |
| **`P7_IRREGULAR_TIMING`** | `d002_identifiability_2x2.json` (`single_protocol_*`), `d003_exp_c_protocol_opt.json` (`single_protocol_metrics`) | **`INVALIDATED BY CONFIRMED DEFECT`** (`REQUIRES RERUN`) | **Yes — `001a`** | `ev0 [2.000, 6.968] @ 0.72` gets **`0` midpoint hits** (`eff_dur = 0.000`); `max|E_custom - E_dt1_bounds| = 0.3818` (`ORIGINAL`) / `0.3790` (`BOUNDED_HILL`); collinear pairs shift (`0 → 1` under `ORIGINAL`: `alpha_up, theta_rel r=0.9249`). Must rerun after `build_time_grid` preserves event boundaries. |
| **`SC11_IRREGULAR_INTERVALS`** | `20261218T014733Z_951911_scenarios.json` | **`VALID WITH QUALIFICATIONS`** | Latent `001a` (did not trigger here) | Event `[10.0, 15.0]` happens to coincide with `custom_times`; live comparison vs `dt = 1.0` gives `max|dE| = 5.3e-5`, `max|dP| = 1.0e-6`, `B = 0.200000`, `clips = 0`. Qualified because: (1) pass check tests only `finite_ok`, (2) `custom_times` design is fragile, and (3) stored `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`. |
| **`SC12_LONG_DURATION`** | `20261218T014733Z_951911_scenarios.json` | **`VALID WITH QUALIFICATIONS`** | Latent `003a` (small-`dt` accuracy intact) | Uses `EXACT`, `dt = 1.0`, `BOUNDED_ANCHOR`, `10001` steps. Live comparison vs `RK45` gives `max|dE| = 3.637e-4`, `max|dB| = 2.366e-10`, `max|dP| = 5.613e-4` (`final_B = 0.246891` in both, `clips = 0`). Qualified because: (1) pass check tests only `finite_ok`, (2) `EXACT` is midpoint Euler on `B`/`P`, and (3) stored `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`. |
| **`EXACT` timestep analysis** | `20261218T014941Z_1b6dae_timestep_analysis.json` | **`VALID WITH QUALIFICATIONS`** | Latent `003a` | Stored rows (`dt ∈ {1.0, 0.1, 0.01}`, `alpha_down = 0.002`) match `O(dt^2)` midpoint behavior (`dt=1.0: max_E_err=0.000583, max_P_err=0.000962`; `dt=0.1: 6e-6 / 1e-5`; `dt=0.01: 0.0 / 0.0`; stiff `dt=1.0: max_E_err=0.006492, clips=0`). Qualified because: (1) `EXACT` is misdescribed as exponential when it is `O(dt^2)` midpoint Euler, (2) does not test `alpha_down * dt >= 2.0` stall, (3) omits `RK45` in stiff table, and (4) stored `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`. |
| **`Architecture C` comparisons** | `20261218T015430Z_8a9eb9_architecture_comparison.json` | **`VALID WITH QUALIFICATIONS`** | Latent `009` (no `002a` trigger) | All 6 `_make_episode` runs had `B` strictly constant at `0.2` (zero dwell crossings → `002a` did not trigger). `truth_C/C` beats `truth_C/B1` (`RMSE 0.005716` vs `0.023621`). Qualified because: (1) `dt = 2.0` incurs up to `2.0s` post-step mode-flip lag (`009`), (2) stored `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`, and (3) JSON omits configs, seeds, and episodes. |
| **`GATED_SLOW_EMA` feedback stability** | `d002_feedback_stability.json` | **`VALID WITH QUALIFICATIONS`** | **Minor `002a`** (does not overturn ranking) | Live check on prolonged probe (`300s @ 0.28 + 200s @ 0`, `GATED_SLOW_EMA`, `dt = 1.0`): `RK4` (`maxE=0.95528, E500=0.47134, B500=0.46730, P500=0.32969`) vs `RK45` (`maxE=0.95527, E500=0.47122, B500=0.46719, P500=0.32969`) — `~1.2e-4` diff, preserving `M0 > M2 > M1 > M3 > M4`. Qualified because: (1) `d002_feedback_stability.json` has **no reproducibility metadata**, and (2) `feedback_stability.py` mixes `dt = 1.0` and `dt = 0.5` across probes. |

*Notice:* **`results/counterexamples/ce_*.json`** match the current engine hash (`8b0a88a388d7ae29`), whereas the 5 Directive 001 JSONs carry an **earlier hash (`5131031b660c6368`)** whose exact source snapshot is unavailable because there is no `.git` history.

---

## `003` — Reproducibility Audit

### Per-Artifact Metadata Matrix (All 13 JSON Artifacts)

| Artifact | Exp ID | Timestamp | `git_commit` | `engine_sha256` | `python` / `deps` / `spec` | `cfg` / `init` / `events` / `method` / `dt` / `seed` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| `counterexamples/ce_stiff_euler_clipping.json` | `CE02_STIFF_EULER_INSTABILITY` | No | `no_git_repo` | `8b0a88a388d7ae29` (matches current) | Yes | Only `dt`, `lambda_0`, `kappa_0` (no `events`, `init`, `seed`, full `cfg`) |
| `counterexamples/ce_unfiltered_self_reinforcement.json` | `CE01_UNFILTERED_PROVENANCE_ABUSE` | No | `no_git_repo` | `8b0a88a388d7ae29` (matches current) | Yes | Only `policy` (no `events`, `init`, `dt`, `method`, `seed`) |
| `metrics/20261218T014733Z_951911_scenarios.json` | `scenarios` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Missing full `cfg`, `init`, `events`, `method`, `dt`, `seed` |
| `metrics/20261218T014856Z_ec2873_history_experiment.json` | `history_experiment` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Missing full `cfg`, `init`, `events`, `method`, `dt`, `seed` |
| `metrics/20261218T014941Z_1b6dae_timestep_analysis.json` | `timestep_analysis` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Has per-row `dt` & `method`; missing `cfg`, `init`, `events`, `seed` |
| `metrics/20261218T015036Z_5cd3b6_sensitivity_identifiability.json` | `sensitivity_identifiability` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Missing `cfg`, `init`, `events`, `method`, `dt`, `seed` |
| `metrics/20261218T015430Z_8a9eb9_architecture_comparison.json` | `architecture_comparison` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Missing `cfg`, `init`, `events`, `method`, `dt`, `seed` |
| `metrics/d002_feedback_stability.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |
| `metrics/d002_identifiability_2x2.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |
| `metrics/d003_exp_a_initial_conditions.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |
| `metrics/d003_exp_b_stability_surface.json` | **No** | **No** | **No** | **No** | **No** | Only `initial_p_stability` key; missing metadata/cfg/seed |
| `metrics/d003_exp_c_protocol_opt.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |
| `metrics/d003_exp_d_identifiability_levels.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |

### Checklist Summary Across the 13 Reproducibility Criteria

1. **Source revision (`git_commit`):** Absent everywhere (`no_git_repo`).
2. **Source file hashes (`engine_sha256`):** Present in 7/13 JSONs; **mismatches current engine** in 5/13 Directive 001 JSONs (`5131031b660c6368` vs `8b0a88a388d7ae29`); absent in all 6 Directive 002/003 JSONs.
3. **Experiment identifier:** Present in 7/13 JSONs; absent in all 6 Directive 002/003 JSONs (filename only).
4. **Configuration (`SimulationConfig`):** Not serialized in any JSON (must reconstruct from source scripts / YAML).
5. **Initial state `E(0), P(0), mode`:** Not serialized in any JSON.
6. **Initial baseline `B(0)`:** Not serialized in any JSON.
7. **Event inputs:** Not serialized in any JSON.
8. **Integration method:** Only in `timestep_analysis.json` rows; absent elsewhere.
9. **Timestep `dt`:** Only in `ce_stiff_euler_clipping.json` and `timestep_analysis.json` rows; absent elsewhere.
10. **Random seed:** Not serialized in any JSON (hardcoded in scripts).
11. **Dependency versions:** Recorded in 7/13 JSONs (`numpy 2.4.6`, `scipy 1.17.1`, `hypothesis 6.177.1`, `pytest 8.4.2`, `SALib 1.6.0`, `PyYAML 6.0.5`, `matplotlib 3.11.2`); absent in all 6 Directive 002/003 JSONs.
12. **Software/spec version (`spec_version`):** `"0.1-audit-aligned"` in 7/13 JSONs; absent in all 6 Directive 002/003 JSONs.
13. **Output artifacts & execution conditions:** Plots exist in `results/plots/` without hashes or links from metric JSONs; OS/CPU/BLAS/thread count not recorded anywhere.

### Results That Cannot Be Independently Reconstructed From Stored Bytes Alone

- **Exact byte-for-byte provenance of the 5 Directive 001 JSONs** (`5131031b660c6368`): impossible to verify which source revision produced them because no Git repository or snapshot archive exists.
- **Standalone reconstruction of any Directive 002 or Directive 003 JSON** (`d002_*.json`, `d003_*.json`): impossible from the JSON file alone; requires reading the matching experiment script and assuming current source matches run-time source.

---

## Read-Only Preservation & Manifest Verification

- **Pre-audit manifest (`/tmp/d005_1_p4_pre_manifest.json`):** `81` files.
- **Post-audit scan of `/app/applet/emo-ai-lab`:** `81` files.
- **`ADDED`: `[]`, `REMOVED`: `[]`, `CHANGED`: `[]`, `EXACT_MATCH`: `True`.**

---

## Part 4 Completion Status

Part 4 of 5 (observer architecture, experiment validity, and reproducibility audit) is complete. No files in `/app/applet/emo-ai-lab` were modified. Awaiting **Directive 005.1 — Part 5 of 5**.

<!-- END FILE: DIRECTIVE_005_1_PART_4_OBSERVER_VALIDITY_REPRO.md -->

---


<!-- BEGIN FILE: DIRECTIVE_005_1_REAUDIT_REPORT.md -->

# Emo-AI — Directive 005.1: Complete Read-Only Re-Audit Report

**File:** `DIRECTIVE_005_1_REAUDIT_REPORT.md`  
**Repository:** `/app/applet/emo-ai-lab`  
**Audit Type:** Strictly read-only (**Modification authorization: NONE**)  
**Scope:** Consolidated final report across Directive 005.1 Parts 1–5  
**Current Engine SHA-256:** `8b0a88a388d7ae29` (full: `8b0a88a388d7ae2907b861c74e040ed4be42f9fb4d4897b8f09da50866e21e8b`)  
**Git Metadata:** `no_git_repo` (no `.git` directory; no revisions or commits invented)  
**Final Recommendation:** **`A — READY FOR CONTROLLED CORRECTIONS`** *(NOT ready for unrestricted experimentation)*

---

## 1. Executive Summary

Directive 005.1 reassessed the `/app/applet/emo-ai-lab` codebase under the December 18, 2026 canonical v0.1 six-coordinate architectural decision, re-executed targeted defect reproductions, performed independent analytical / matrix-exponential / `DOP853` numerical verification, re-checked the observer architecture and all 8 key experiments, audited reproducibility across all 13 result JSONs, and evaluated formal validation gates `G1–G11`.

- **Architecture & observer (resolved/confirmed):** Canonical v0.1 six-coordinate state (`E ∈ [0, 1]^6`), six adaptive baselines (`B ∈ [0, 1]^6`), and non-canceling opposing coordinates are **fully conforming** in code, configs, and result JSONs (`G1: PASS`). The intended intuitive observer/perception/appraisal layer **does not exist** in the repository (`G11: PASS` for clear separation/absence determination).
- **Confirmed implementation defects remain:** Time-grid boundary omission (`custom_times`), `RK4`/`RK45` baseline dwell double-advancement, `EXACT` midpoint-Euler update (stalling `P` decay and collapsing `B` at large `dt`), silent `EXACT→RK4` fallback, `B` clipping bypassing `clamp_max`/`clip_events`, inconsistent non-finite `u` handling and silent negative `dt`, silent `P_init`/`mode` resets, broken continuation clocks (`t=0, seq=0`), duplicate-event unclipped summation, and missing reproducibility metadata across Directive 002/003 JSONs.
- **Experiment validity:** `P7_IRREGULAR_TIMING` is **`INVALIDATED BY CONFIRMED DEFECT`** (`REQUIRES RERUN`). `Opt4`, `ZeroOracle_Eopt4`, `SC11`, `SC12`, `EXACT` timestep analysis, `Architecture C` comparisons, and `GATED_SLOW_EMA` feedback stability are **`VALID WITH QUALIFICATIONS`** (qualitative findings preserved; metadata/hash/caveat qualifications documented).
- **Repository preservation:** All **76 original files** match their pre-audit SHA-256 hashes byte-for-byte (`removed=[]`, `changed=[]`). Five `.pytest_cache/` files present since before Part 3 were left untouched (`81/81` exact match against Part 3/4 manifests).

---

## 2. Corrected Architectural Baseline

Per the December 18, 2026 design resolution (authoritative for v0.1):

- Three paired axes: `X`, `Y`, `Z` (`AXIS_PAIRS = ((0, 1), (2, 3), (4, 5))`).
- Six independent directional coordinates: `E(t) = [E+X, E-X, E+Y, E-Y, E+Z, E-Z] ∈ [0, 1]^6`.
- Six corresponding adaptive baselines: `B(t) ∈ [0, 1]^6`.
- Positive and negative activations coexist and **never cancel** into a net scalar.
- Twelve dimensions are **not** part of canonical v0.1.
- Recursive Adaptive State Spaces are a separate, unauthorized research extension.

This conceptual decision is not reopened.

---

## 3. Comparison with Directive 005

| Directive 005 Finding | 005.1 Result | Changed? | Evidence (Architectural Resolution vs. New Code/Test Evidence) |
| --- | --- | :---: | --- |
| **6-coord vs. 12-channel discrepancy (`CONFLICT-01`)** | Resolved conceptually as canonical 6-coordinate v0.1; 12 dims excluded | **Yes** *(architectural interpretation)* | Dec 18, 2026 design resolution; Part 1 verified `0` non-6 vectors across code, 6 YAMLs, and 13 JSONs (`76` vector keys). |
| **Observer / perception / appraisal pathway absent** | Still absent; only passive `ObservationEvent` DTO and `evaluate_provenance_gate()` filter exist | No | Part 4 repository-wide grep; zero observer modules; only prose note in `EXPERIMENT_REPORT.md:212`. |
| **`build_time_grid(custom_times)` omits `ev.t_start`/`ev.t_end`; `P7` impacted** | `CONFIRMED` (`001a`); `P7 ev0` gets `0` midpoint hits; `max\|E_custom - E_dt1_bounds\| = 0.3818` (`ORIGINAL`) / `0.3790` (`BOUNDED_HILL`) | Refined *(new test evidence)* | Part 2 re-ran `P7` directly with `NOMINAL_ORIG` / `NOMINAL_STAB` (`alpha_up=0.07`): `ORIGINAL` collinear pairs `0 → 1` (`alpha_up, theta_rel r=0.9249`), `BOUNDED_HILL` `1 → 1` (`kappa_0, delta_kappa_max -0.8709` → `alpha_up, theta_rel 0.9255`). Qualitative invalidation unchanged. |
| **`SC11_IRREGULAR_INTERVALS` partially affected** | `VALID WITH QUALIFICATIONS`; live `custom` vs `dt=1.0` matches to `max\|dE\|=5.3e-5, max\|dP\|=1.0e-6` | Refined *(new test evidence)* | Part 4 live comparison confirmed `[10.0, 15.0]` lie in `SC11`'s `custom_times`; earlier D005 delta (`0.00828`) reflected boundary-count comparison. Fragile design + `finite_ok`-only test + hash mismatch remain. |
| **`RK4`/`RK45` baseline dwell double-advance** | `CONFIRMED` (`002a`): `run_simulation(dw0=25, dt=4, end_dw=29)` moves `B` to `0.2033943182` (`RK4`) / `0.2030622183` (`RK45`) vs `0.2000000000` (`EULER`/`EXACT`) | No *(sharper reproduction)* | Part 2 verified exact mechanism (`simulation.py:206` pre-increments `new_base_dwell` before `integration.py:133,138,143,156`). Part 3 also saw `RK4` uniquely shift `B_end=0.200207` at `dt=1.0`. |
| **`EXACT` midpoint-Euler update stalls `P` decay / collapses `B`** | `CONFIRMED` (`003a`): `P` stalls at `0.900000` for `alpha_down * dt >= 2.0`; `B` collapses to `0.000000` at `tau_B=10, dt=25/50` (all `clips=0`) | No *(expanded evidence)* | Part 2 sweep (`alpha_down ∈ {0.005,0.01,0.05}`, `dt ∈ {1..500}`); Part 3 proved `O(dt^2)` convergence (`p = 1.86–2.19`) vs independent `DOP853` in `B1` vs `1e-16` on uncoupled `Arch A`. |
| **`EXACT → RK4` fallback fails to log note** | `CONFIRMED` (`003b`): `notes=[]` for both `beta_coupling != 0` and `Arch C mode=1 mode1_coupling != 0` | No | Part 2 direct test on `integration.py:102-107` and Part 3 §`1.8`. |
| **`B` clip omission, `P` note text, non-finite `u`, negative `dt`** | `CONFIRMED` (`004a/b/c`): `B_raw=3.90, clamp_max=0.95 → B_next=1.0, clips=0`; `u=NaN` gives `ValueError (nf=0)` on `RK4`/`EXACT` vs `FloatingPointError (nf=1)` on `EULER`; `dt=-5` returns unchanged state | No | Part 2 §`004` + Part 3 §`4.1, 4.4`. |
| **Silent `P_init` broadcast/zero & `mode` reset** | `CONFIRMED` (`005`): `B2→B1/B3/C` zeroes `P`; `B1→B2/B3` broadcasts; non-`C` resets `mode→0` | No | Part 2 §`005` full `5×5` transition matrix. |
| **Continuation resets `t=0, seq=0` & `SimulationResult` omits metadata** | `CONFIRMED` (`006a/b`) | No | Part 2 §`006`; Part 4 confirmed 6/13 D002/D003 JSONs omit **all** reproducibility metadata and 5/13 D001 JSONs carry older hash `5131031b660c6368`. |
| **Duplicate events unclipped; `EvidenceType`/`significance` unused; step-wide `OR`** | `CONFIRMED` (`007a`) / `REQUIRES SPECIFICATION DECISION` (`007b/c`) | No | Part 2 §`007` + Part 3 §`4.10` (`2 × 0.8 → u_step=1.60`). |
| **Global dwell enables immediate `+Z` drift** | `CONFIRMED` / `REQUIRES SPECIFICATION DECISION` (`008`) | No | Part 2 §`008`: `dB = [0.001, 0, 0, 0, 0.00033333, 0]`. |
| **`Arch C` post-step hybrid mode lag** | `CONFIRMED` / `REQUIRES SPECIFICATION DECISION` (`009`); `P0=0.850001` decays to `0.845762` and stays `mode=0` | No *(sharper proof)* | Part 2 §`009` + Part 3 §`4.7` (`P0=0.8542→m=0`, `P0=0.8543→m=1`). |
| **Engine hash mismatch on D001 JSONs** | **New finding in 005.1 Part 4** | **Yes** *(new evidence)* | All 5 D001 JSONs record `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`; only the 2 counterexample JSONs match current engine. |
| **`RK4` order reduction to `O(dt^2)` in `B1` & `498/1000` clips at `dt=10`** | **New finding in 005.1 Part 3** | **Yes** *(new evidence)* | Independent `DOP853` sweep (§`2.2`) revealed `C^1` threshold kink at `R_pos = 0.30`; long-run stress test (§`4.3`) recorded `498` clips for `RK4` vs `0` for `RK45`/`EXACT`. |

---

## 4. Repository Inventory & Preservation Verification

- **Repository path:** `/app/applet/emo-ai-lab`
- **Git availability:** None (`git_commit = "no_git_repo"`).
- **Original baseline inventory (Part 1, `76` files):** `14` root docs/manifests, `6` `configs/`, `10` `src/emo_ai/`, `14` `experiments/`, `12` `tests/`, `20` `results/` (`2` counterexample JSONs, `11` metrics JSONs, `7` PNG plots).
- **Core engine module SHA-256 hashes (unchanged from Part 1):**
  - `__init__.py`: `6897742598d6...` | `baselines.py`: `7c608f762877...` | `coordinates.py`: `f7e69743274c...` | `escalation.py`: `9ab5332fbb43...` | `integration.py`: `26f431388578...`
  - `metrics.py`: `b1d340b1d903...` | `primary_dynamics.py`: `1d330c2c9af1...` | `provenance.py`: `94e74486a0dd...` | `simulation.py`: `baced9de6acf...` | `state.py`: `3ff4fcd033fc...`
  - *(Full 64-char SHA-256 hashes recorded in `DIRECTIVE_005_1_PART_1_BASELINE.md` §2.1.)*
- **Final preservation check (vs. original `76`-file manifest & Part 4 `81`-file manifest):**
  - `VS_ORIGINAL_76`: `removed=[]`, `changed=[]`, **`orig_76_match=True`**.
  - `added=['.pytest_cache/.gitignore', '.pytest_cache/CACHEDIR.TAG', '.pytest_cache/README.md', '.pytest_cache/v/cache/lastfailed', '.pytest_cache/v/cache/nodeids']` (untouched cache files created prior to Part 3; zero source, config, experiment, test, doc, or result file added or altered).
  - `VS_P4_81`: `added=[]`, `removed=[]`, `changed=[]`, **`exact_match=True`**.

---

## 5. Architecture Implementation Assessment

- **`E(t)` & `B(t)` geometry:** Strictly `shape == (6,)`, finite, bounded in `[0.0, 1.0]` (`state.py:23-31, 50-51`; `coordinates.py:51-52`). Ordering `("+X", "-X", "+Y", "-Y", "+Z", "-Z")` (`state.py:10-12`).
- **Non-cancellation:** Opposing poles `(E_+k, E_-k)` never cancel in dynamics. `compute_non_destructive_net_summary()` is read-only and never called by dynamics/experiments.
- **`B1` conformance:** **Conforming** (`dim(E)=6`, `dim(B)=6`, `dim(P)=1`, non-canceling).
- **Unexpected 12-dim vectors:** **None** (`0` across code, YAMLs, and `76` JSON vector keys). Every `12` in code is `[E(6), B(6)]` ODE packing or `12 + dim(P)` state count.
- **Exception (escalation `P`, not `E`/`B`):** `simulation.py:145-158` silently broadcasts `(1,)→(3,)/(6,)`, silently zeros mismatched `(3,)/(6,)`, and resets `mode→0` for non-`C`.

---

## 6. Documentation Consistency

- **Conceptual decision:** Resolved (Dec 18, 2026).
- **Documentation:** **Incomplete** (no code blocker for v0.1, requires sync):
  1. Dec 18, 2026 resolution and exclusion of Recursive Adaptive State Spaces are not yet recorded in repository docs.
  2. `SPECIFICATION_AUDIT.md:51-55` still lists `CONFLICT-01` under ambiguous documentation citing Directive 001.
  3. `README.md:13-62` omits `11` files added after initial setup (`d003_exp_a..d`, `excitation_protocols.py`, `feedback_stability.py`, `identifiability_analysis.py`, `test_configs_and_counterexamples.py`, `test_directive_002.py`, `test_directive_003.py`, `configs/experiments/directive_003.yaml`).
  4. `integration.py:103` (`"log note once"`) and `integration.py:109` (`"Exact exponential update for B & P"`) contradict actual code.
  5. Three external source documents cited in `SPECIFICATION_AUDIT.md:4-6` are absent from `emo-ai-lab/`.

---

## 7. Previous Defect Reassessment Summary (`001–009`)

*(Full numerical tables in `DIRECTIVE_005_1_PART_2_DEFECT_REASSESSMENT.md`.)*

| ID | File & Lines | Classification | Severity | Key Verified Evidence |
| --- | --- | --- | --- | --- |
| **001a** | `simulation.py:121-133, 188-193` | `CONFIRMED` | High | `custom_times` omits event bounds; `P7 ev0` hits=`0`; `max\|dE\|=0.3818` (`ORIG`) / `0.3790` (`HILL`) |
| **001b** | `simulation.py:123, 193` | `REQUIRES SPECIFICATION DECISION` | Low–Med | Zero-duration (`[2,2]`) & post-horizon (`[12,15]`) silently dropped |
| **002a** | `simulation.py:204-215`; `integration.py:131-145, 153-158` | `CONFIRMED` | High | `dw0=25, dt=4, end_dw=29<30`: `EULER/EXACT=0.2000000000`, `RK4=0.2033943182`, `RK45=0.2030622183` |
| **002b** | `simulation.py:204-208` | `REQUIRES SPECIFICATION DECISION` | Medium | Single unpermitted step or `disp < 0.10` resets `baseline_dwell_time` to `0.0` |
| **003a** | `integration.py:90-115` | `CONFIRMED` | High | `EXACT` uses midpoint Euler; `P` stalls at `0.900000` (`alpha_down*dt>=2`); `B→0.000000` (`tau_B=10, dt=25/50`); all `clips=0` |
| **003b** | `integration.py:102-107` | `CONFIRMED` | Low | Both `beta_coupling!=0` and `Arch C mode1_coupling!=0` fallback return `notes=[]` |
| **004a** | `integration.py:177-181`; `baselines.py:72-76` | `CONFIRMED` | Med–High | `B_raw=3.90, clamp_max=0.95 → B_next=1.0, clips=0, notes=[]` |
| **004b** | `integration.py:177-179` | `CONFIRMED` | Low | `P_raw=-1.20 → clips=1`, note logs `max_E/min_E=0.200000` (omits `P`) |
| **004c** | `integration.py:85-86, 171-174`; `state.py:23-31` | `CONFIRMED` | Medium | `u=NaN`: `RK4/EXACT` raise `ValueError (nf=0)`; `EULER` raises `FloatingPointError (nf=1)`; `dt=-5.0` returns unchanged state |
| **005** | `simulation.py:145-158` | `CONFIRMED` | Medium | `B2/B3→B1/C` zero `P`; `B1→B2/B3` broadcast; non-`C` resets `mode→0` |
| **006a** | `simulation.py:153-164` | `CONFIRMED` | Med–High | Continuation from `t=123, seq=42, epoch=3` resets `t=0.0, seq=0` while preserving `epoch=3` |
| **006b** | `simulation.py:38-49, 248-258` | `CONFIRMED` | Medium | `SimulationResult` omits `cfg`, `seed`, `events`, `custom_times`, engine metadata |
| **007a** | `simulation.py:189-201` | `CONFIRMED` | Medium | Duplicate `event_id='DUP'` × 2 → `u_step=1.80`, `accepted=6` |
| **007b/c** | `provenance.py:19-25, 48-49, 70-127` | `REQUIRES SPECIFICATION DECISION` | Medium | `EvidenceType` & `significance` unused; `MODEL_GENERATED+corroborated=True` allowed; step-wide `OR` permissions |
| **008** | `simulation.py:204-208`; `baselines.py:56-66` | `CONFIRMED` / `REQUIRES SPECIFICATION DECISION` | Medium | Global dwell lets `+X` (`35s`) authorize immediate `+Z` drift (`0.00033333`) |
| **009** | `simulation.py:210-224`; `escalation.py:225-251` | `CONFIRMED` / `REQUIRES SPECIFICATION DECISION` | Low–Med | Post-step mode flip lags by up to `dt`; `P0=0.850001` decays to `0.845762`, stays `mode=0` |

---

## 8. Independent Numerical Verification Highlights

*(Full tables in `DIRECTIVE_005_1_PART_3_NUMERICAL_VERIFICATION.md`. References: closed-form exponentials, `scipy.linalg.expm`, and standalone `scipy.integrate.solve_ivp(..., method="DOP853", rtol=1e-13, atol=1e-15)`.)*

| Test | Expected (Ref) | `euler` (abs / rel) | `rk4` (abs / rel) | `rk45` (abs / rel) | `exact` (abs / rel) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `E` decay (`Arch A`, `FROZEN`, `T=50, dt=1`) | `0.257459499037` | `3.598e-03 / 1.398e-02` | `7.800e-09 / 3.030e-08` | `1.554e-12 / 6.035e-12` | `5.551e-17 / 2.156e-16` |
| `P` decay (`B1`, `FROZEN`, `T=100, dt=20`) | `0.545877593741` | `1.444e-02 / 2.645e-02` | `2.472e-07 / 4.529e-07` | `2.147e-10 / 3.933e-10` | **`4.906e-04 / 8.987e-04`** |
| Coupled `E-B` (`expm`, `T=50, dt=1`) `B` | `0.295021293163` | `4.456e-04 / 1.511e-03` | `1.696e-09 / 5.748e-09` | `3.428e-13 / 1.162e-12` | `1.613e-05 / 5.468e-05` |
| Constant input (`Arch A`, `FROZEN`, `T=40, dt=1`) | `0.809386747536` | `8.808e-05 / 1.088e-04` | `2.224e-08 / 2.748e-08` | `2.110e-11 / 2.607e-11` | `1.110e-16 / 1.372e-16` |
| Antisymmetric `beta` (`DOP853`, `T=40, dt=1`) `E[0]` | `0.3998398615` | `max=6.276e-03 / 8.645e-03` | `max=3.462e-07 / 5.303e-08` | `max=3.797e-10 / 3.162e-11` | `max=3.462e-07 / 5.303e-08` |
| Zero-input & equilibrium invariance (`T=50`) | exact IC | `0.000e+00` | `0.000e+00` | `0.000e+00` | `0.000e+00` |

- **Convergence orders verified:** Smooth `Arch A` (`FROZEN`): `euler` `p → 1.01`, `rk4` `p → 4.03`, `rk45` adaptive (`8.16e-14` at `dt=0.10`), `exact` `~1e-16`. Coupled nonlinear `B1` vs `DOP853`: `euler` `p → 1.04`, `rk4` drops from `~4` to **`p = 1.88–2.65`** at `R_pos = 0.30` `C^1` kink, `rk45` flat at `~4.7e-8` (`rtol=1e-8`), `exact` **`p = 1.86–2.19`** (`O(dt^2)` midpoint Euler).
- **Stress & boundary highlights:** Long `B1` run (`T=10000, dt=10`): `rk4` clips on **`498/1000` steps**, `euler` on `250/1000`, `rk45` & `exact` clip `0` (`rk45` `3975 ms` vs `exact` `429 ms`). Unmodulated `lam*dt = 5.0`: `euler` & `rk4` clip to `0.0` while `rk45` & `exact` match `0.204717`. Opposing simultaneous `+X=0.9, -X=0.8` produces `E+X=0.858248, E-X=0.833211, C_X=0.833211` (non-canceling confirmed).

---

## 9. Cross-Integrator Comparison Summary

- **`B1` (`T=60, dt=1.0`, trusted `[0,30]` + uncorr `MODEL_GENERATED` `[10,20]`):** Identical `acc/rej = 30/10` across all 4 solvers; **`rk4` uniquely moved `B_end = 0.200207`** (vs `0.200000` for `euler`, `rk45`, `exact`) due to dwell double-advance (`002a`).
- **`Arch C` (`T=80, dt=1.0` vs `4.0`):** All 4 solvers agree on flip times at `dt=1.0` (`[(8.0, 1), (45.0, 0)]`). At `dt=4.0`, `euler` lags entry to `(12.0, 1)` with `clips=1` while `rk4`/`rk45`/`exact` flip at `(8.0, 1)`.
- **Derived tolerance posture:** `O(dt)` for `euler`, `O(dt^2)` for `exact` (coupled), `O(dt^4)` smooth / `O(dt^2)` at `R_pos=theta_rel` for `rk4`, `rtol=1e-8/atol=1e-10` for `rk45`.

---

## 10. Event Semantics

- Midpoint sampling `ev.t_start <= t_mid <= ev.t_end and ev.t_end > ev.t_start` (`simulation.py:193`) requires exact event boundaries in `times` — currently omitted when `custom_times is not None` (`simulation.py:122-124`).
- Additive linear aggregation without deduplication allows `u_step > 1.0` (`2 × 0.8 = 1.60`, `DUP × 0.9 = 1.80`).
- `accepted_evidence_count` / `rejected_uncorroborated_count` track per-step-event evaluations, not unique `event_id`s.
- Step-wide logical `OR` propagates `perm_esc`/`perm_base` from any single qualifying event onto the aggregate `u_step`.

---

## 11. Observer Assessment

- **Absent** as a computational layer. No raw-cue perception, cue interpretation, appraisal generation, confidence/uncertainty estimation, or suggestion generation exists.
- `ObservationEvent` (`provenance.py:36-58`) is a pre-scored input DTO; `evaluate_provenance_gate()` (`provenance.py:70-127`) is a rule-based filter; `AffectSnapshot` / `*_hist` are passive logs (not cognitive memory); `update_hybrid_mode()` (`escalation.py:225-251`) is a deterministic hysteresis switch (not decision authority).

---

## 12. Experiment Validity Summary

| Experiment / Analysis | Classification | Key Reason |
| --- | --- | --- |
| `Opt4` (`[P1, P4, P5, P6]`) | **`VALID WITH QUALIFICATIONS`** | Excludes `P7`; `FROZEN` baseline (`001a/002a/003a` inactive); lacks JSON metadata; oracle `P(0)` on `P6`. |
| `ZeroOracle_Eopt4` | **`VALID WITH QUALIFICATIONS`** | Excludes `P7`; `FROZEN` baseline; lacks JSON metadata. |
| `P7_IRREGULAR_TIMING` | **`INVALIDATED BY CONFIRMED DEFECT`** (`REQUIRES RERUN`) | Directly hit by `001a` (`ev0` missed completely; `max\|dE\|=0.3818`). |
| `SC11_IRREGULAR_INTERVALS` | **`VALID WITH QUALIFICATIONS`** | `[10, 15]` happen to lie in `custom_times` (`max\|dE\|=5.3e-5`), but `finite_ok`-only test + older hash `5131031b660c6368`. |
| `SC12_LONG_DURATION` | **`VALID WITH QUALIFICATIONS`** | `EXACT` tracks `RK45` (`max\|dE\|=3.64e-4, max\|dB\|=2.37e-10`), but `finite_ok`-only test + midpoint-Euler label + older hash `5131031b660c6368`. |
| `EXACT` timestep analysis | **`VALID WITH QUALIFICATIONS`** | Valid inside `dt<=1.0, alpha_down=0.002`; misses stall regime (`>=2.0`), omits `RK45` stiff row, older hash `5131031b660c6368`. |
| `Architecture C` comparisons | **`VALID WITH QUALIFICATIONS`** | `0` dwell crossings in `_make_episode`; `dt=2.0` post-step mode lag; older hash `5131031b660c6368`; missing JSON config/seed. |
| `GATED_SLOW_EMA` feedback stability | **`VALID WITH QUALIFICATIONS`** | Live `RK4` vs `RK45` agree to `1.2e-4` (ranking preserved); lacks JSON metadata; mixes `dt=1.0` & `0.5`. |

---

## 13. Reproducibility Gaps

- `git_commit = "no_git_repo"` across entire repo.
- **5/13 JSONs** (all Directive 001 metric JSONs) carry older `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`; exact source bytes cannot be verified.
- **6/13 JSONs** (all Directive 002/003 metric JSONs) omit **all** reproducibility metadata, experiment ID, timestamps, dependency versions, `spec_version`, configs, initial states, events, methods, `dt`, and seeds.
- **2/13 JSONs** (counterexamples) match current `engine_sha256 = "8b0a88a388d7ae29"` but omit full configs, events, initial states, and seeds.
- `SimulationResult` omits `cfg`, `seed`, `events`, `custom_times`, and `get_reproducibility_metadata()`.

---

## 14. Formal Validation-Gate Results (`G1–G11`)

| Gate | Requirement | Status | Basis / Blocking Evidence / Unresolved Decision |
| --- | --- | --- | --- |
| **G1** | Architecture (6-coord, 6-baseline) | **`PASS`** | Exact `(6,)` enforced for `E`/`B`/configs; non-canceling; `0` non-6 vectors across 13 JSONs (`state.py:10-31, 50-51`). |
| **G2** | Documentation | **`CONDITIONAL PASS`** | Docs align with 6 coords, but omit Dec 18, 2026 resolution, Recursive Adaptive State Spaces exclusion, `CONFLICT-01` closure, 11 newer files in `README.md`, and 2 wrong `integration.py` comments. *Does not block controlled corrections* because conceptual architecture is resolved and code matches 6 coords. |
| **G3** | State integrity | **`FAIL`** | Blocking: silent `P` broadcast/zeroing & `mode→0` reset (`simulation.py:145-158`), continuation resets `t=0, seq=0` (`simulation.py:153-164`), silent negative `dt` (`integration.py:85-86`), `u=NaN` bypasses `non_finite_events` (`RK4`/`EXACT`). |
| **G4** | Numerical integrity | **`CONDITIONAL PASS`** | Exact match to analytical / `expm` / `DOP853` inside small-`dt` `Arch A/B1/C` envelope (`~1e-16` uncoupled `EXACT`, `O(dt^4)` smooth `RK4`). Limited by `EXACT` large-`dt` stall, `B` clipping omission, and `RK4` `dt=10` clipping. *Does not block controlled corrections* because safe reference (`RK45` / `DOP853`) exists for regression verification. |
| **G5** | Integration | **`FAIL`** | Blocking: `EXACT` executes midpoint Euler instead of exponential `B`/`P` update, stalling `P` (`0.900000`) & collapsing `B` (`0.000000`) with `clips=0` (`integration.py:90-115`); silent `EXACT→RK4` fallback (`notes=[]`); `RK4` clips `498/1000` steps at `dt=10`. |
| **G6** | Event integrity | **`FAIL`** | Blocking: `build_time_grid(custom_times)` drops event boundaries (`simulation.py:121-133`), missing `P7 ev0` (`max\|dE\|=0.3818`); duplicate `event_id` impulses sum unclipped (`1.80`). |
| **G7** | Provenance | **`SPECIFICATION REQUIRED`** | Unresolved owner decisions: unused `EvidenceType` & `significance` fields; exact weighting/threshold formula (`UNRESOLVED-04`); `MODEL_GENERATED+corroborated=True` admissibility; step-wide `OR` vs per-event permission aggregation; duplicate `event_id` policy. |
| **G8** | Baseline integrity | **`FAIL`** | Blocking: `RK4`/`RK45` double-advance `baseline_dwell_time` across substeps (`simulation.py:204-215`, `integration.py:131-158`), moving `B` before `min_dwell_time`; `B_next` bypasses `clamp_max=0.95` & `clip_events` (`integration.py:177-181`). Also requires decision on global vs per-coordinate dwell and gap resets. |
| **G9** | Reproducibility | **`FAIL`** | Blocking: `no_git_repo`; 5 D001 JSONs carry mismatched hash `5131031b660c6368`; all 6 D002/D003 JSONs omit all metadata, `exp_id`, deps, configs, seeds, events; `SimulationResult` omits reproducibility metadata. |
| **G10** | Regression | **`CONDITIONAL PASS`** | Prior D005 pytest `41 passed, 1 deselected` + D005.1 reproduced `Opt4`, `ZeroOracle_Eopt4`, `SC11`, `SC12`, `timestep_analysis`, `Arch C`, and `feedback_stability` qualitatively. Qualified because `P7` is invalidated, 5 D001 JSONs lack verifiable source bytes, and existing tests miss confirmed defects. *Does not block controlled corrections* since regression baseline is documented. |
| **G11** | Observer separation | **`PASS`** | Confirmed absent; passive DTO/gate/logs/switch are cleanly separated in analysis, with no hidden observer module mutating state. |

*(Note: A passing test suite alone does not satisfy any gate.)*

---

## 15. Correction Dependency Assessment (Recommendation Only — Do Not Implement)

Evaluating the proposed 10-step sequence:

1. **Time-grid & event-boundary semantics** — *Correct first step* (unblocked defect fix; prerequisite for all event-driven reruns).
2. **State validation & continuation contract** — *Correct second step* (requires owner decision: reject vs explicit adapter for `P` shape, and continuous-clock resume vs fresh-episode semantics).
3. **Baseline dwell accounting** — *Correct third step* (fix double-advance bug immediately; gate per-coordinate vs global dwell and gap-reset changes on owner sign-off).
4. **Integration behavior & diagnostics** — *Correct fourth step* (true exponential `B`/`P` update or honest rename, log `EXACT→RK4` fallback, enforce `clamp_min/clamp_max` + `clip_events` on `B`, log `P`/`B` in notes, track non-finite `u` uniformly).
5. **Provenance & evidence policies** — *Blocked on owner specification (`G7`)* before modifying behavior.
6. **Event aggregation semantics** — *Blocked on owner specification (`G7`)* (deduplication, clipping `u_step`, per-event vs step-wide `OR`, unique event counters).
7. **Hybrid mode-transition timing** — *Blocked on owner specification* (pre-step `theta_crit` / event-detected vs current post-step switch).
8. **Reproducibility metadata** — *Recommend moving earlier (parallel with Step 2, strictly before Step 9)*: initialize version control or snapshot manifests, enrich `SimulationResult`, and attach `reproducibility` + `cfg` + `seed` + `events` to every D002/D003 artifact writer.
9. **Experiment revalidation** — *Correctly after Steps 1–8* (`P7`, subsets with `P7`, `SC11`, `SC12`, `timestep_analysis`, `feedback_stability`, `architecture_comparison`, plus new regression tests covering every defect!).
10. **Observer interface design separately** — *Correctly isolated last* (keep separate from v0.1 defect remediation).

---

## 16. Remaining Specification Decisions

1. **Zero-duration / out-of-horizon events (`001b`):** Reject, drop with counter/warning, or treat zero-duration as Dirac impulse?
2. **Baseline dwell policy (`002b`, `008`):** Global scalar vs per-coordinate `(6,)` dwell? Hard reset to `0.0`, pause, or decay on brief unpermitted gaps / `disp < min_displacement` dips?
3. **Protocol state-shape mismatch (`005`):** Reject mismatched `P.shape`/`mode` with `ValueError`, or provide an explicit migration adapter?
4. **Continuation contract (`006a`):** Preserve `t`, `sequence`, and event clock for chained runs, or enforce fresh-episode `t=0, seq=0`?
5. **Provenance & aggregation (`007b/c`, `UNRESOLVED-04`):** Intended semantics for `EvidenceType`, `significance`, `MODEL_GENERATED + corroborated=True`, `SUBJECT_REPORTED`, thresholds, multiplicative vs binary weighting, duplicate `event_id` deduplication, `u_step` saturation, and step-wide `OR` vs per-event permission routing?
6. **Hybrid mode timing (`009`):** Pre-step/event-detected switching vs current post-step discrete switching?
7. **`EXACT` contract (`003a`):** Implement true analytical exponential updates for `B`/`P` (holding `E_mid` fixed), or rename method to reflect Strang/midpoint splitting?
8. **Remaining historical audit items:** Close `CONFLICT-02..04` and `UNRESOLVED-01..06` in `SPECIFICATION_AUDIT.md`, plus clarify `clamp_min`/`clamp_max` enforcement at step boundaries.

---

## 17. Test Execution Record (`004`)

- **Executed full `pytest` run (Directive 005 — NOT re-executed during Directive 005.1):**
  - Command: `/tmp/d005_venv/bin/pytest emo-ai-lab/tests -v -p no:cacheprovider -k "not test_counterexample_serialization_on_negative_controls"`
  - Environment: `/tmp/d005_venv` (`Python 3.11.2`, `numpy==2.4.6`, `scipy==1.17.1`, `hypothesis==6.177.1`, `pytest==8.4.2`, `SALib==1.6.0`, `PyYAML==6.0.5`, `matplotlib==3.11.2`).
  - Test files present (`12`): `test_baselines.py`, `test_configs_and_counterexamples.py` (1 of 2 run), `test_coordinates.py`, `test_directive_002.py`, `test_directive_003.py`, `test_escalation.py`, `test_numerical_stability.py`, `test_primary_dynamics.py`, `test_properties.py`, `test_provenance.py`, `test_state_integrity.py`, `test_stateful_sequences.py`.
  - Excluded test (`1`): `test_counterexample_serialization_on_negative_controls` (`tests/test_configs_and_counterexamples.py:78,99,127`) — excluded to avoid writing JSON files into `results/counterexamples/`.
  - Result: **`41 passed, 1 deselected in 131.15s (0:02:11)`**; `0` failures.
- **Directive 005.1 isolated read-only verification scripts (executed in Parts 1–4, `PYTHONDONTWRITEBYTECODE=1`, `/tmp/d005_venv/bin/python`):**
  - Part 1: Repository inventory, SHA-256 baseline, 76-key JSON dimension scan, README diff (exit `0`).
  - Part 2: Targeted defect reproductions `001–009` incl. `P7` identifiability comparison, `RK4`/`RK45` dwell double-advance, `EXACT` sweep, clipping/non-finite checks, `5×5` protocol transitions, continuation, provenance matrix, `008` global dwell, `009` hybrid mode timing (exit `0`).
  - Part 3: Analytical checks (`E`, `P`, constant input, zero input, equilibrium, attractor), `expm` 2×2 `E-B` reference, standalone `DOP853` (`rtol=1e-13, atol=1e-15`) antisymmetric `beta` & coupled `B1` convergence sweeps, cross-integrator `B1`/`Arch C`, boundary/stress tests (`T=10000`, extreme `u`/`dt`/`lam`, dwell/mode thresholds, opposing axes, irregular spike, overlap) (exit `0`).
  - Part 4: Observer grep, 13-JSON reproducibility audit, live `SC11`/`SC12`/`feedback_stability`/`architecture_comparison` checks (exit `0`).
  - *No unexecuted test is claimed as passing.*

---

## 18. Final Authorization Answers (`006`)

1. **Does the corrected architecture change Directive 005?** Yes for `CONFLICT-01` only (resolves 6-vs-12 ambiguity conceptually). No for observer absence or any execution/numerical/reproducibility defect.
2. **Does `B1` conform to the established architecture?** **Yes** (`dim(E)=6`, `dim(B)=6`, `dim(P)=1`, non-canceling).
3. **Is the remaining discrepancy a documentation issue?** The **6-vs-12** discrepancy is now a documentation issue only. The **simulation, integration, dwell, event, clipping, continuation, and reproducibility** findings are real **implementation defects**, not documentation issues.
4. **Which numerical defects remain?** `001a` (`custom_times` drops event bounds), `002a` (`RK4`/`RK45` dwell double-advance), `003a` (`EXACT` midpoint Euler / stall), `003b` (silent fallback), `004a/b/c` (`B` clamp/clip counter omission, `P` note text, non-finite `u` counter bypass, silent negative `dt`), `005` (silent `P`/`mode` resets), `006a/b` (continuation clock reset, missing `SimulationResult` metadata), `007a` (duplicate unclipped event summation).
5. **Which integration methods are reliable under which conditions?**
   - `exact`: machine-exact on uncoupled `Arch A` (`beta=0`) for any `dt > 0`; reliable on coupled `B1/B2/B3/C` **only** when `alpha_down * dt <= 0.1` and `dt / tau_B <= 0.1`.
   - `rk45`: most reliable general-purpose solver across smooth/stiff/high-`u`/long runs (`clips=0` everywhere tested; `~4–9×` slower), except inside `run_simulation` when crossing `min_dwell_time`.
   - `rk4`: reliable on smooth segments with `k_eff * dt <= 1.0`, `alpha_down * dt <= 1.0`, no dwell straddling (`O(dt^2)` at `R_pos = theta_rel`).
   - `euler`: low-accuracy educational/baseline only (`k_eff * dt <= 0.2`, `alpha_down * dt <= 0.2`).
6. **Are event and provenance policies sufficiently defined?** **No.** `EvidenceType`, `significance`, `UNRESOLVED-04`, duplicate `event_id`s, zero-duration events, step-wide `OR` permissions, and `MODEL_GENERATED+corroborated=True` require explicit specification sign-off.
7. **Which experiments remain valid?** `Opt4`, `ZeroOracle_Eopt4`, `SC11`, `SC12`, `EXACT` timestep analysis (`dt<=1.0`), `Architecture C` comparisons, and `GATED_SLOW_EMA` feedback stability — all **`VALID WITH QUALIFICATIONS`**.
8. **Which experiments require reruns?** **`P7_IRREGULAR_TIMING` must be rerun** after fixing `001a`. All D002/D003 runs should also be rerun once metadata serialization (`G9`) is added; `SC11`, `SC12`, `timestep_analysis`, `feedback_stability`, and `architecture_comparison` should be revalidated against the current engine hash after corrections.
9. **Is the observer absent?** **Yes.**
10. **What corrections are required?** Unblocked fixes: `build_time_grid` event-boundary merge, `baseline_dwell_time` substep fix, `EXACT` exponential update (or rename) + fallback log, `B` clamp/clip counter + `P` diagnostic text + non-finite `u` / negative `dt` validation, `SimulationResult`/artifact reproducibility metadata, and regression tests. Spec-gated fixes: `P`/continuation policy, provenance/aggregation, global-vs-per-coordinate dwell, and hybrid mode timing.
11. **What specification decisions remain?** All 8 items listed in §16 above.
12. **Is the repository ready for controlled corrections?** **Yes**, with external backups/manifests (or Git initialization) and strict step ordering (§15).
13. **Is it ready for further research experiments?** **No** for unrestricted experimentation. Limited research may proceed **only inside the isolated operating envelope** below:
    - Fixed canonical 6-coordinate `Arch A`, `B1`, or `C` with **uniform grids** (`custom_times=None`) so exact event boundaries are included.
    - **`BaselinePolicy.FROZEN`** (avoids `002a`, `004a`, `008`).
    - **`RK45`** or **`RK4` with `dt <= 1.0`** and `k_eff * dt <= 1.0`, `alpha_down * dt <= 0.1` (avoids `003a`, clipping).
    - **Unique, corroborated, non-overlapping events** (`t_end > t_start`, `u ∈ [0, 1]`, finite inputs, `dt > 0`).
    - **Matching `initial_state.P.shape` and `mode`** with fresh runs starting at `t = 0.0, seq = 0`.
    - External capture of full config, seed, events, and `engine_sha256`.

### Final Authorization Recommendation

> **`A — READY FOR CONTROLLED CORRECTIONS`**
>
> The six-coordinate v0.1 baseline is preserved and well-characterized, all confirmed defects are isolated with deterministic reproductions, and independent numerical references are established. The repository is ready for **controlled, authorized corrections** following §15 (not for unrestricted experimentation or unapproved policy/observer/12-dimension/RASS changes).

---

*End of Directive 005.1 — Parts 1 through 5 complete. Strictly read-only throughout; all 76 original files in `/app/applet/emo-ai-lab` remain byte-for-byte unchanged.*

<!-- END FILE: DIRECTIVE_005_1_REAUDIT_REPORT.md -->

---
