# Emo-AI P1–P4 Stabilization — Independent Code Audit Handoff

- **Branch:** `p1-p4-stabilization` (isolated Git repo: `emo-ai-lab-p1p4/`)
- **Baseline Commit (`main`):** `6a900fb6e6c4b1dae6806670c291e5179285dc94` (tag `pre-p1p4-baseline-6847a3bc`, `engine_sha256 = 6847a3bc70e17ee9`)
- **P4 Code Commit:** `61d64dc62bad034f9bfb8aff8d819838954d1a22` (tag `p4-permission-gated-escalation`, `engine_sha256 = 6d0c9c66a6a8cb62`)
- **Original Baseline Preserved:** `/app/applet/emo-ai-lab/` remains untouched (`engine_sha256 = 6847a3bc70e17ee9`).
- **Python Environment:** Python `3.11.2`, `numpy==2.4.6`, `scipy==1.17.1`, `pytest==8.4.2`, `hypothesis==6.177.1`, `SALib==1.6.0`, `PyYAML==6.0.5`, `matplotlib==3.11.2` (exact `requirements.lock.txt`).

---

## 1. Lineage & Scope Statement

- **Baseline lineage:** This implementation branch starts from the local D006.1 Batch 1 baseline **`engine_sha256 = 6847a3bc70e17ee9`** (`75 passed, 1 deselected`), **not** ChatGPT's USB pre-P1 snapshot `fd0caf0064a695d6` (`84 passed`). Auditors should diff against `main` (`6847a3bc70e17ee9`).
- **Locked architecture untouched:** 3 paired axes (`X, Y, Z`), 6 independent unipolar primary coordinates `E(t) ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling. Zero changes toward 12-dim expansion, observer/RASS layer, or `P5–P8`.
- **Single deselected test (disclosed explicitly):** `test_counterexample_serialization_on_negative_controls` is deselected across every suite run because it mutates tracked historical JSON files under `results/counterexamples/`. All other tests execute unmodified.

---

## 2. Stage Progression & Verification

| Stage | Tag | Commit SHA | `engine_sha256` | Targeted Pytest | Full Pytest (`-k "not test_counterexample_serialization_on_negative_controls"`) | Rollback Bundle SHA-256 (`change_control/rollback/`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Baseline (`main`) | `pre-p1p4-baseline-6847a3bc` | `6a900fb6e6c4b1dae6806670c291e5179285dc94` | `6847a3bc70e17ee9` | — | `75 passed, 1 deselected` (`134.01s`) | — |
| **P1** — EXACT exponentials | `p1-exact-exponential` | `4ba83445d3a89e8fb22ec93125ff4447bf27aa04` | `4dd387b19489a7b5` | `39 passed` (`2.34s`) | `80 passed, 1 deselected` (`146.63s`) | `PRE_P1.bundle`: `b821bbfe8666cfc8e8ee5d7c1518624b5233f247fd583437c904beaafbdd62b9` |
| **P2** — Baseline clamps & headroom | `p2-baseline-clamps` | `cd9237379f40e156baa563413dc06d387bbb3b44` | `60ea556c4470b5d2` | `59 passed` (`2.60s`) | `93 passed, 1 deselected` (`140.51s`) | `PRE_P2.bundle`: `811392606d84b128737bcbd48ea9a5dbf0bbbe96a90fb12d9b57205305dd386e` |
| **P3** — `BOUNDED_HILL` default | `p3-bounded-hill-default` | `b2a7f00fcaff21019fd5368521f658b4c91bd196` | `df04acdadf59d63e` | `8 passed, 1 deselected` (`2.24s`) | `97 passed, 1 deselected` (`138.42s`) | `PRE_P3.bundle`: `70537d23f1faf1402a6421bb7b573e6a743ee54a38180bf73d456aa220336a88` |
| **P4** — Permission-gated escalation | `p4-permission-gated-escalation` | `61d64dc62bad034f9bfb8aff8d819838954d1a22` | `6d0c9c66a6a8cb62` | `12 passed` (`2.21s`) | **`104 passed, 1 deselected` (`137.47s`)** | `PRE_P4.bundle`: `9174d57439b6d4d0c64a36285419d4884770cbaf9294e68c8d5098b8d387e07b` |

> **Note:** Exact commit SHAs above are dereferenced commit objects (`git log`), not annotated tag objects (`git rev-parse <tag>`).

---

## 3. Summary of Code Changes by Stage

### P1 — Closed-Form Frozen-Coefficient Exponential Updates (`EXACT`)
- **Files:** `src/emo_ai/integration.py`, `tests/test_p1_exact_exponential.py` (5 new tests).
- **Changes:**
  - Added `_exact_escalation_step()` calling `_subset_drive()` directly (avoids dividing by `alpha_up` when `alpha_up == 0.0` and relies on verified zero `P`-dependence in `_subset_drive()`).
  - Added `_exact_baseline_step()` evaluating the displacement gate `np.abs(E_mid - B_start) >= min_displacement` against step-start `B` so a large-step provisional midpoint `B_mid` cannot self-close its gate.
  - Preserved `exact_primary_step` for `E` and `EXACT → RK4` fallback when `beta_eff != 0`.
  - Documented explicitly in `IntegrationMethod.EXACT` comments that exactness holds under frozen step coefficients (`E_mid`, `R_pos`, `u_escalation`), not for the continuously coupled nonlinear ODE.

### P2 — Adaptive Baseline Clamps & Headroom Defaults
- **Files:** `src/emo_ai/baselines.py`, `src/emo_ai/integration.py`, `src/emo_ai/simulation.py`, `tests/test_directive_006_batch1.py`, `tests/test_p2_baseline_clamps.py` (13 new parameterized tests).
- **Changes:**
  - Enforced finite `0 < clamp_min < clamp_max < 1` invariant in `BaselineConfig`.
  - Passed `clamp_min`/`clamp_max` to `compute_relative_excursion()` in `integration.py` and `_make_snapshot()`.
  - Hard-clamped `B_next` for all non-`FROZEN` baseline policies, logging `clamp=[lo, hi]` and raw extrema in `diag.notes`. `BaselinePolicy.FROZEN` remains exempt for controlled boundary diagnostics.
  - Changed `SimulationConfig.boundary_policy: BoundaryPolicy | None = None`: Architecture `A` defaults to `STRICT_EXACT`; escalation architectures (`B1/B2/B3/C`) default to `CLAMPED_BASELINE` (`20×` headroom bound at `[0.05, 0.95]`).
  - Updated D8 assertion in `tests/test_directive_006_batch1.py` (`1.0 → 0.95` + `"clamp="` diagnostic check).

### P3 — `BOUNDED_HILL` Default & Legacy Experiment Pinning
- **Files:** `src/emo_ai/escalation.py`, `configs/escalation_{global,axis,directional,hybrid}.yaml`, `experiments/{architecture_comparison,feedback_stability,history_experiments,timestep_analysis}.py`, `tests/test_configs_and_counterexamples.py`, `tests/test_p3_bounded_hill_default.py` (4 new tests).
- **Changes:**
  - Promoted `EscalationConfig.modulation_law` default to `ModulationLaw.BOUNDED_HILL` (`delta_lambda_max=0.50`, `delta_kappa_max=0.60`, `k_sat_lambda=0.35`, `k_sat_kappa=0.25`, `hill_n=1.0`, exact `3.20×` relative gain ceiling).
  - Updated all four escalation YAML configs with `boundary_policy: clamped_baseline` and explicit `bounded_hill` parameters.
  - Explicitly pinned **all four** historical experiment scripts (`feedback_stability.py`, `timestep_analysis.py`, `history_experiments.py`, `architecture_comparison.py`) to `ModulationLaw.ORIGINAL` so legacy experiments stay comparable.
  - Updated `tests/test_configs_and_counterexamples.py` to parse `modulation_law` and `delta_*` arrays and pass `None` when `boundary_policy` is omitted.

### P4 — Permission-Gated Escalation & Dual-Channel Impulse Isolation
- **Files:** `src/emo_ai/provenance.py`, `src/emo_ai/integration.py`, `src/emo_ai/simulation.py`, `MATHEMATICAL_SPECIFICATION.md`, `README.md`, `tests/test_p4_permission_gated_escalation.py` (7 new tests).
- **Changes:**
  - `provenance.py`: `can_escalate = bool(event.corroborated)` under standard policies; primary acceptance remains separate. `UNFILTERED_CONTROL` preserved strictly as a negative control. Rejected/quarantined events stay `False/False/False`.
  - `integration.py`: Added optional `u_escalation: NDArray[np.float64] | None = None` to `_rhs` and `integrate_step` with shared `_validate_u()` (type, shape `(6,)`, finiteness; increments `diag.non_finite_events` on invalid input). Routed `u_esc_arr` to `dP`, `_exact_escalation_step`, and `EXACT → RK4` / `RK4` / `RADAU` paths.
  - `simulation.py`: Aggregated `u_step` (`permitted_for_primary`) separately from `u_esc_step` (`permitted_for_escalation`), preventing mixed-event piggybacking. Left `perm_base` explicitly documented as step-wide `OR` (deferred to `P7`).
  - `MATHEMATICAL_SPECIFICATION.md` & `README.md`: Updated §5.1–§5.2 (`g_esc(t)`, `u_i^{esc}(t)`, pure decay under `g_esc=0`, `BOUNDED_HILL`, `allow_unforced_r_feedback` non-implemented note, `perm_base` `P7` deferral, and `STRICT_EXACT` + `FROZEN` diagnostic pairing).

---

## 4. Audit Checklist Cross-Reference (`AUD-03` & `AUD-04`)

| Audit Item | Resolution in `p1-p4-stabilization` |
| :--- | :--- |
| **AUD-03.1** (`_subset_drive` `P`-independence / `alpha_up=0`) | Confirmed zero `P`-dependence in `_subset_drive()`; `_exact_escalation_step()` invokes `_subset_drive()` directly (no divide-by-`alpha_up`). |
| **AUD-03.2** (Large-step midpoint gate self-closure) | Built into `P1` from the start: `_exact_baseline_step()` tests `np.abs(E_mid - B_start) >= min_displacement`. |
| **AUD-03.3** (Residual high-`R_pos` & Arch C mode-1 decay) | Covered in `test_p4_permission_gated_escalation.py` (`test_p4_residual_high_excursion_decays_without_active_event`, `test_p4_active_event_shutoff_and_mode1_pure_decay`). |
| **AUD-03.4** (`u_escalation` validation & fallback routing) | Shared `_validate_u()` checks type/shape/finiteness; verified in `test_p4_invalid_u_escalation_rejected` and routed through `EXACT`, `EULER`, `RK4`, `RK45`, and `EXACT → RK4` fallback. *(Correction: earlier draft erroneously wrote `RADAU`; `IntegrationMethod` contains no `RADAU` solver. All four solvers + fallback are now explicitly tested in `tests/test_p1p4_strict_audit.py`.)* |
| **AUD-04.1** (Historical JSON side-effect) | Disclosed explicitly; `test_counterexample_serialization_on_negative_controls` deselected in suite runs so tracked `results/` JSONs remain unmodified. |
| **AUD-04.2** (Legacy script pinning) | All **4** earlier scripts (`feedback_stability.py`, `timestep_analysis.py`, `history_experiments.py`, `architecture_comparison.py`) pinned in P3; **5th** script `experiments/sensitivity_analysis.py` caught and pinned in strict remediation (`S-04`). |
| **AUD-04.3** (Python runtime parity) | Executed on Python **`3.11.2`** matching `requirements.lock.txt`. |

---

## 5. Key File SHA-256 Checksums (at P4 Commit `61d64dc6`)

### `src/emo_ai/*.py`
- `__init__.py`: `6897742598d638666f9d34dddbeece425c12627649707f22186f02a201f2dfbd`
- `baselines.py`: `308956f198c621671e98d9502bdeedc04df9b6c525427c210433bf786e0ff1a7`
- `coordinates.py`: `f7e69743274ce9cb5d1b80565b23b23ba27a5fca374d784dcf7b2e4866992bd6`
- `escalation.py`: `94d881104647c7c2067894f07608e9375d3e54c72a19b0d5e774c809227af02e`
- `integration.py`: `d01077b95def8f766475d5dc43950c3806b19cc82142d413ffaf0e1fde357817`
- `metrics.py`: `b1d340b1d9036e03b926c1601d79050fe4c3918c18c4776355a4d3d5b9e22ba2`
- `primary_dynamics.py`: `1d330c2c9af13fbb31a9a336147aec41d71ddcd70b2e386b31a34214c40badc6`
- `provenance.py`: `e15c295251052684a405aae02c22819f23f92f488455dd37ad30e08ec10519b8`
- `simulation.py`: `efbca11f7ceb6beaea43c4f145655da884849e18e0c78b449ca3425f344edbe8`
- `state.py`: `3ff4fcd033fc5452628b3608c95758e6e0a86db9721a535c75bb7fe7bdab79a8`

### `configs/*.yaml`
- `baseline.yaml`: `d06f4793fc3a596419f95faac7062aef4d00b7506ff944ef29611ce64f0ad7d2`
- `escalation_axis.yaml`: `953d5a34d8c558c00264310b93fb366fa725d78680429a6476330e4a0a2ed00b`
- `escalation_directional.yaml`: `bba20b8c9531ed7813645ff6bf09619123a1e36c5565e6d5d9359ede6c3eae04`
- `escalation_global.yaml`: `2600171733c6cdbb6a927242f42307b5517e435a37232387cf3cf39fa22c01bf`
- `escalation_hybrid.yaml`: `b509454289363f08a48e8a18454014adc6335e36987566590bdcf4071f7b3816`

### New P1–P4 Regression Tests
- `tests/test_p1_exact_exponential.py`: `0c24d343c1fe34008a51860cac4088d3cacad1a569bdecaaa406dc09923e54a4`
- `tests/test_p2_baseline_clamps.py`: `ff7f33b39000219da12a14364fd27ddcceeb2e83e21a4b5fcfe74f082790bcb8`
- `tests/test_p3_bounded_hill_default.py`: `63da343a653b70338b599c9ed8a65c9e6633493d7fddba262e7cf2ebabe27549`
- `tests/test_p4_permission_gated_escalation.py`: `3d72ff49e60acdbd806abbf77fbfd065cb01995ae8601137190ecc1b1fd722e9`

---

## 6. Handoff Package & Verification Commands

Deliverables under `/outputs/`:
- **`EMO_AI_P1_P4_AUDIT_HANDOFF.md`** — this report.
- **`emo_ai_p1_p4_diff.patch`** — unified diff `main..p1-p4-handoff-complete` (excluding binary `.bundle` files).
- **`emo_ai_p1_p4_git_log.txt`** — complete Git commit history, tags, and diffstats.
- **`emo_ai_p1_p4.bundle`** — verified Git bundle containing all branches, commits, and tags (`main`, `p1-p4-stabilization`, `pre-p1p4-baseline-6847a3bc`, `p1-exact-exponential`, `p2-baseline-clamps`, `p3-bounded-hill-default`, `p4-permission-gated-escalation`, `p1-p4-handoff-complete`).
- **`EMO_AI_P1_P4_CODE_HANDOFF.zip`** — clean repository snapshot including `.git/` (excluding caches and `*.pyc`).
- **`EMO_AI_P1_P4_SHA256.txt`** — SHA-256 checksum receipts for every deliverable above.

### Independent Audit Verification Commands
```bash
# 1. Verify bundle & clone
git bundle verify emo_ai_p1_p4.bundle
git clone emo_ai_p1_p4.bundle emo-ai-audit && cd emo-ai-audit
git checkout p1-p4-stabilization

# 2. Verify test suite (preserves tracked historical JSONs)
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=.:src \
  pytest tests -k "not test_counterexample_serialization_on_negative_controls" -q -p no:cacheprovider
# Expected: 104 passed, 1 deselected

# 3. Inspect exact diff from baseline 6847a3bc70e17ee9
git diff main..p4-permission-gated-escalation -- ':!change_control/rollback/*.bundle'
```
