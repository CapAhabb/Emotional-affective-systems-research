# Emo-AI P1–P4 Strict Independent Re-Audit & Remediation Report

**Date:** 2026-12-21  
**Branch:** `p1-p4-strict-remediation` (branched cleanly from `p1-p4-handoff-complete` / `29f413806e534f540b08b7a56b441e13dd3288c1`)  
**Code Remediation Commit:** `75f78ebaf714d0c62c56f360966fea1abfcbf434`  
**Final Verified Tag:** `p1-p4-strict-verified` *(applied immediately after committing this report)*  
**Pre-Remediation Rollback Bundle:** `change_control/rollback/PRE_STRICT_REMEDIATION.bundle` (SHA-256: `3ff97976a7353f4bfb28aac7490e8fa64df25bbc15ee42c6077aa500b707793a`, 7 refs, verified)  
**Engine Fingerprint (`engine_sha256`):**
- Original D006.1 Batch 1 baseline (`emo-ai-lab/`, untouched): `6847a3bc70e17ee9`
- Prior P1–P4 handoff (`p1-p4-stabilization` / `29f4138`, untouched): `6d0c9c66a6a8cb62`
- Remediated P1–P4 (`p1-p4-strict-remediation` / `75f78eb`): **`d0cd3b7bd3708a5c`**

**Scope Guarantee:** No `P5–P8` changes were introduced. The locked 6-coordinate non-canceling architecture ($E(t), B(t) \in [0, 1]^6$), baseline semantics, and solver contracts remain intact.

---

## 1. Acceptance Summary Table

| ID | Category | Severity | File / Function | Classification | Before → After Evidence |
|---|---|---|---|---|---|
| **S-01** | Code defect (`P1`) | **HIGH** | `src/emo_ai/integration.py` (`integrate_step`) | **CONFIRMED AND FIXED** | Explicit-Euler `P_mid`/`B_mid` collapsed `P_mid` to `0.0` and overshot `B_mid` to `3.95` (clipped to `1.0`, bypassing P2 `clamp_max`). `S-01A` `\|errE\|`: **`0.050970 → 0.000139`** (`367×`); `S-01B` `E_ex`: **`0.981606 → 0.946806`** (`≤ 0.95`, `clip=0`); `S-01C` `\|errE\|`: **`0.110627 → 0.061920`**. Order-2 convergence preserved (`3.9901, 3.9977`). |
| **S-02** | Code defect (`P1`) | **MEDIUM** | `src/emo_ai/integration.py` (`_exact_escalation_step`, `_exact_baseline_step`), `src/emo_ai/primary_dynamics.py` (`exact_primary_step`) | **CONFIRMED AND FIXED** | Replaced `1 - exp(-k*dt)` cancellation with `-np.expm1(-k*dt)`. `P` relative error: `dt=1e-10`: **`4.033e-07 → 2.012e-16`**; `dt=1e-12`: **`3.729e-04 → 1.572e-16`**; `dt=1e-14`: **`3.217e-02 → 0.000e+00`**. |
| **S-03** | Code defect (`P1–P4`) | **HIGH** | `src/emo_ai/baselines.py`, `src/emo_ai/escalation.py`, `src/emo_ai/provenance.py`, `src/emo_ai/coordinates.py` | **CONFIRMED AND FIXED** | 28/28 `NaN`/`Inf`/out-of-range inputs previously bypassed validation (e.g., `B_anchor=5.0` drove raw `B_next=4.999782`; `eps≤0`/`NaN` leaked under `EPSILON_REGULARIZED`). All 35 invalid-input test cases now raise `ValueError`; `tau_anchor=+inf` explicitly preserved. |
| **S-04** | Code defect (`P3`) | **HIGH** | `experiments/sensitivity_analysis.py` (`_eval_trajectory_vector`) | **CONFIRMED AND FIXED** | 5th unpinned legacy script missed by P3. Varying `mod_lambda ∈ [0.5, 4.0]`, `mod_kappa ∈ [0.5, 3.0]` produced **`\|Δauc_E\| = 0.0, \|Δmax_P\| = 0.0`** under default `BOUNDED_HILL`. Pinned to `ModulationLaw.ORIGINAL`: **`\|Δauc_E\| = 26.609044, \|Δmax_P\| = 0.119486`**. AST test upgraded across all `experiments/*.py`. |
| **D-01** | Documentation gap | **HIGH** | `change_control/stabilization/P1_P4_AUDIT_HANDOFF.md:86` (+ `/public/outputs/EMO_AI_P1_P4_AUDIT_HANDOFF.md`) | **DOCUMENTATION ONLY** *(corrected)* | Prior handoff falsely claimed `RADAU` solver testing. `IntegrationMethod` contains only `EXACT`, `EULER`, `RK4`, `RK45`. Corrected and all 4 solvers + `EXACT → RK4` fallback explicitly verified. |
| **D-02** | Documentation gap | **MEDIUM** | `MATHEMATICAL_SPECIFICATION.md` (§2, §5.2–§5.5) | **DOCUMENTATION ONLY** *(corrected)* | Replaced stale `STRICT_PROVENANCE`, missing `g_esc`/`u_esc`, and old `ORIGINAL` formula with implemented `STRICT_CORROBORATED`, `BOUNDED_HILL` default, and `g_esc` gating. |
| **D-03** | Documentation gap | **MEDIUM** | `MATHEMATICAL_SPECIFICATION.md` (§1.2) | **DOCUMENTATION ONLY** *(corrected)* | Documented `P2` out-of-clamp initial-`B` step-1 clamping on non-`FROZEN` policies, `D = E - B_eff` difference for `FROZEN` starting outside clamps, and finite `eps > 0` requirement. |
| **D-04** | Documentation gap | **LOW** | `MATHEMATICAL_SPECIFICATION.md` (§5.2, §5.5) | **DOCUMENTATION ONLY** *(corrected)* | Clarified `3.20×` is the asymptotic `P → ∞` ceiling; realized ratio at `P = 1.0` is `2.3496×` (B1/B2/B3), and `5.9833×` at `P = 1.0` (`8.1455×` asymptotic) in Arch C `mode == 1` with default `0.55`/`1.40` scales. |
| **P5–P8** | Deferred backlog | — | Multi-file (unchanged) | **REQUIRES FURTHER INVESTIGATION** *(out of scope, deferred)* | Scalar dwell cross-axis bleed (P5), `P.shape`/continuation resets (P6), duplicate `event_id` / zero-duration drops / `perm_base` OR-piggyback / unused `EvidenceType` (P7), Arch C 1-step `θ_crit` lag & JSON writers (P8). Intentionally untouched. |

---

## 2. Finding-by-Finding Technical Details

### S-01 — Explicit-Euler Half-Step Midpoint Collapse & Clamp Bypass in `EXACT`
- **File & function:** `src/emo_ai/integration.py`, `integrate_step()` (lines 175–184 pre-fix).
- **Pre-fix code:**
  ```python
  dE0, dB0, dP0 = _rhs(...)
  P_mid = np.clip(P + 0.5 * dt * dP0, 0.0, 1.0)
  B_mid = np.clip(B + 0.5 * dt * dB0, 0.0, 1.0)
  ```
- **Root cause:** Although P1 replaced the full-step P/B updates with closed-form frozen-coefficient exponentials, it retained explicit-Euler `0.5 * dt * dP0` and `0.5 * dt * dB0` for the midpoint states passed into `compute_modulated_primary_params`. Whenever `dt` exceeded the relaxation timescale (`alpha_down * 0.5 * dt > 1` or `0.5 * dt / tau_B > 1`), `P_mid` collapsed to `0.0` and `B_mid` overshot past `clamp_max` up to `1.0` — silently bypassing P2's `[clamp_min, clamp_max]` bound and feeding distorted `lam`, `kap`, and `B_mid` into `exact_primary_step`.
- **Mathematical correction:** Replace the Euler predictor with closed-form half-step exponentials at frozen step-start coefficients, explicitly clamped to `[b_low, b_high]` (`[clamp_min, clamp_max]` for non-`FROZEN` policies, `[0, 1]` for `FROZEN`):
  $$P_{\text{mid}} = \operatorname{clip}\!\left(\mathcal{E}_P(P_0, R_0^+, u_{\text{esc}}, \tfrac{1}{2}\Delta t),\, 0,\, 1\right)$$
  $$B_{\text{mid}} = \operatorname{clip}\!\left(\mathcal{E}_B(B_0, E_0, \tfrac{1}{2}\Delta t),\, b_{\min},\, b_{\max}\right)$$
  where $\mathcal{E}_P$ and $\mathcal{E}_B$ reuse `_exact_escalation_step` and `_exact_baseline_step`.
- **Side effects:** Preserves $O(\Delta t^2)$ global convergence for smooth coupled dynamics (verified: `ratio = 3.9901, 3.9977`). Adds one `compute_relative_excursion` call on `(E_safe0, B_safe0)` per `EXACT` step (negligible overhead; removes the redundant full `_rhs` call).
- **Verified before → after (exact test cases in `tests/test_p1p4_strict_audit.py`):**
  - `S-01A` (`dt=40`, `alpha_down=0.05`, `P0=0.9`, `FROZEN`): `E_ex=0.332033` vs `E_rk=0.332171` (`|errE|`: **`0.050970 → 0.000139`**); `P_ex=0.121801754912951` vs exact `0.9*exp(-2.0)` (`|err|=1.388e-17`) and `P_rk` (`|err|=2.030e-09`).
  - `S-01B` (`dt=50`, `tau_B=5`, `E0=0.95`, `B0=0.20`, `clamp=[0.05, 0.95]`, `u=0`): `E_ex`: **`0.981606 → 0.946806`** (`≤ 0.95`, `clip=0`); `B_ex=0.948369` vs `B_rk=0.836366` (`|errE|=0.086912`, `|errB|=0.112002`).
  - `S-01C` (`STRICT_EXACT`, `dt=30`, `tau_B=5`, `clamp=[0.10, 0.90]`, `u=0.1`): `E_ex=0.943723` vs `E_rk=0.881802` (`|errE|`: **`0.110627 → 0.061920`**); `P_ex=0.138459` vs `P_rk=0.102083` (`|errP|=0.036376`, `clip=1`).
- **Honest limitation (what the fix does NOT eliminate):** In `S-01B` (`dt = 10·τ_B`) and `S-01C` (`dt = 6·τ_B`), `E_ex` still differs from `RK45` by `0.087` and `0.062` (and `P_ex` by `0.036` in `S-01C`). This is genuine **coupled operator-splitting error**: holding `E_mid = E0 = 0.95` over `B_mid` for multiple baseline timescales overestimates `B_mid` relative to the continuous trajectory where `E` decays while `B` rises. Eliminating that error requires a coupled implicit/adaptive solver or smaller `dt`, not frozen-coefficient splitting.

### S-02 — Catastrophic Cancellation in `1 - exp(-k·dt)` at Ultra-Small `dt`
- **Files & functions:** `src/emo_ai/integration.py` (`_exact_escalation_step:67`, `_exact_baseline_step:94`), `src/emo_ai/primary_dynamics.py` (`exact_primary_step:71`).
- **Mathematical correction:** Replace the algebraically equivalent but poorly conditioned form:
  $$x^* + (x - x^*) e^{-k\Delta t} \;\longrightarrow\; x + (x^* - x)\big(-\operatorname{expm1}(-k\Delta t)\big)$$
  Because `np.expm1(z)` avoids subtracting `exp(z)` from `1.0` near `z = 0`, relative precision of the step increment stays near machine epsilon (`~1e-16`) as $k\Delta t \to 0$.
- **Side effects:** None for moderate/large `k·dt` (identical mathematical expression; IEEE-754 rounding differs by at most ~1 ULP).
- **Verified before → after:**
  - `dt = 1e-10`: `relP` **`4.033e-07 → 2.012e-16`**, `relB0 = 5.000e-12`, `relE0 = 2.500e-12` (the `B0`/`E0` values equal exact `k·dt/2` first-order truncation vs linear `E0/τ·dt` and `λB·dt`!).
  - `dt = 1e-12`: `relP` **`3.729e-04 → 1.572e-16`**, `relB0 = 4.970e-14`, `relE0 = 2.477e-14`.
  - `dt = 1e-14`: `relP` **`3.217e-02 → 0.000e+00`**, `relB0 = 2.465e-16`, `relE0 = 1.233e-16`.

### S-03 — Silent `NaN` / `Inf` / Out-of-Range Domain Bypass in Configuration Validation
- **Files & functions:**
  - `src/emo_ai/baselines.py` (`BaselineConfig.__post_init__`)
  - `src/emo_ai/escalation.py` (`EscalationConfig.__post_init__`)
  - `src/emo_ai/provenance.py` (`ObservationEvent.__post_init__`, `evaluate_provenance_gate`)
  - `src/emo_ai/coordinates.py` (`compute_relative_excursion`)
- **Root cause:** Python/NumPy comparisons against `NaN` evaluate to `False`, so guards such as `if x <= 0.0: raise ...` silently accepted `NaN`, `+Inf`, and out-of-range parameters (`B_anchor=5.0`, `theta_rel=1.5`, `weights=-1.0`, `mod_lambda=-2.0`, `eps=0.0`/`-0.1`/`NaN`).
- **Correction:** Enforced explicit `np.isfinite(...)` and domain bounds on every validated field across those 4 modules, while **preserving `tau_anchor = +inf`** per `MATHEMATICAL_SPECIFICATION.md` §4 (anchor disabling).
- **Verified before → after:** Pre-fix, 28/28 adversarial invalid inputs passed silently (including `BaselineConfig.B_anchor=5.0` driving raw `B_next=4.999782` before clipping). Post-fix, 35/35 parametrized invalid-input tests raise `ValueError`, and `test_s03_positive_inf_tau_anchor_remains_allowed` passes.
- **Note on coverage:** `ObservationEvent` uses `validate_vector6` for `raw_appraisal` and finite range checks for interval/scalars. `PrimaryConfig` and `SimulationConfig` were not found to fail in our S-03 probe matrix, though full fuzzing of every config dataclass remains worthwhile.

### S-04 — Unpinned Legacy Script `experiments/sensitivity_analysis.py`
- **File & function:** `experiments/sensitivity_analysis.py`, `_eval_trajectory_vector()` (line 26).
- **Root cause:** P3 promoted `ModulationLaw.BOUNDED_HILL` as default and pinned 4 historical experiment scripts (`feedback_stability.py`, `timestep_analysis.py`, `history_experiments.py`, `architecture_comparison.py`) to `ModulationLaw.ORIGINAL`, but missed the 5th script `experiments/sensitivity_analysis.py`. Its Sobol sweep varies `mod_lambda ∈ [0.5, 4.0]` and `mod_kappa ∈ [0.5, 3.0]`, which `BOUNDED_HILL` ignores completely — collapsing both Sobol indices for those parameters to zero.
- **Correction:** Imported `ModulationLaw` and added `modulation_law=ModulationLaw.ORIGINAL` explicitly. Upgraded `tests/test_p3_bounded_hill_default.py` to scan **all** `experiments/*.py` via AST and fail if any `EscalationConfig(...)` call passing `mod_lambda` or `mod_kappa` omits `modulation_law`.
- **Verified before → after:**
  - Pre-fix: `|Δauc_E| = 0.000000`, `|Δmax_P| = 0.000000`.
  - Post-fix: `|Δauc_E| = 26.609044` (`68.0879 → 94.6969`), `|Δmax_P| = 0.119486` (`0.6184 → 0.7379`).

### Documentation Corrections (`D-01` – `D-04`)
- **`D-01` (`P1_P4_AUDIT_HANDOFF.md:86`):** Removed erroneous `"RADAU"` solver claim (`IntegrationMethod` has only `EXACT`, `EULER`, `RK4`, `RK45`). Verified P4 mixed-event isolation across all four solvers + `EXACT → RK4` fallback:
  - `exact` (fell back to `RK4`, logged `EXACT fell back to RK4 (non-zero beta_eff)`): `max|P_mixed - P_corr| = 0.000e+00`, `ΔE2 = +0.658891`.
  - `euler`: `max|P_mixed - P_corr| = 0.000e+00`, `ΔE2 = +0.673685`.
  - `rk4`: `max|P_mixed - P_corr| = 0.000e+00`, `ΔE2 = +0.658891`.
  - `rk45`: `max|P_mixed - P_corr| = 8.303e-12`, `ΔE2 = +0.658899`.
- **`D-02` (`MATHEMATICAL_SPECIFICATION.md` §2, §5.2–§5.5):** Synced spec to `STRICT_CORROBORATED`, `BOUNDED_HILL` default, and `g_esc(t)` gating.
- **`D-03` (`MATHEMATICAL_SPECIFICATION.md` §1.2):** Explicitly documented `CLAMPED_BASELINE` step-1 clamping behavior for non-`FROZEN` states starting outside `[b_min, b_max]`, `D = E - B_eff` difference for `FROZEN` out-of-clamp states, and finite `eps > 0` for `EPSILON_REGULARIZED`.
- **`D-04` (`MATHEMATICAL_SPECIFICATION.md` §5.2, §5.5):** Clarified `3.20×` asymptotic ceiling vs realized `2.3496×` at `P = 1.0` (B1/B2/B3), and `5.9833×` at `P = 1.0` (`8.1455×` asymptotic) in Arch C `mode == 1`.

---

## 3. Validation & Environment Details

### Exact Test Environment
- **Python:** `3.11.2 (main, Oct  7 2026, 12:35:07) [GCC 12.2.0]`
- **Platform:** `Linux-4.19.0-gvisor-x86_64-with-glibc2.36`
- **Dependencies:** `numpy==2.4.6`, `scipy==1.17.1`, `pytest==8.4.2`, `hypothesis==6.177.1`, `SALib==1.6.0`, `PyYAML==6.0.5`, `matplotlib==3.11.2`

### Before-Fix vs After-Fix Test Results
1. **Before-fix strict audit (`tests/test_p1p4_strict_audit.py` on `29f4138`):** **`41 failed, 8 passed in 175.39s`** (reproducing `S-01`, `S-02`, `S-03`, `S-04`).
2. **After-fix complete test suite (`emo-ai-lab-p1p4/tests` on `75f78eb`):**
   ```
   PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/app/applet/emo-ai-lab-p1p4:/app/applet/emo-ai-lab-p1p4/src \
     /tmp/p1p4_venv/bin/pytest emo-ai-lab-p1p4/tests -q --tb=short \
     -k "not test_counterexample_serialization_on_negative_controls" \
     -p no:cacheprovider --rootdir=emo-ai-lab-p1p4
   ```
   Result: **`153 passed, 1 deselected in 308.83s (0:05:08)`**
   *(104 prior P1–P4 tests + 49 new strict-audit tests. The single deselected test is `test_counterexample_serialization_on_negative_controls`, intentionally skipped to avoid mutating tracked historical `results/` JSON files.)*

### What These Tests Establish vs Do NOT Establish
- **Established:** Frozen-coefficient half-step exponentials eliminate midpoint collapse/clamp bypass; `expm1` eliminates small-`dt` cancellation; order-2 convergence holds on smooth coupled steps; all 35 tested invalid-domain inputs raise `ValueError` while preserving `tau_anchor=+inf`; `sensitivity_analysis.py` responds to `mod_lambda`/`mod_kappa` and AST scanning prevents unpinned regressions; P4 dual-channel isolation holds across all 4 solvers + `EXACT → RK4` fallback; Hypothesis randomized checks across `dt ∈ [1e-12, 1e-6] ∪ [0.01, 500]` stay finite, bounded, and unclipped when initialized inside clamps with `u=0`.
- **NOT established:** Exactness of `EXACT` on stiff/large-`dt` coupled trajectories (`S-01B`/`S-01C` retain genuine operator-splitting error); full-suite execution of the 1 deselected JSON-writing test; remediation of any deferred `P5–P8` issues; formal proof of absence of defects in untested config fields (`PrimaryConfig`, `SimulationConfig`) or unexercised CLI paths.

---

## 4. Reproducible Artifacts, Git Lineage & SHA-256 Manifest

### Git Lineage (`emo-ai-lab-p1p4/`)
- `6a900fb` (`main`, `pre-p1p4-baseline-6847a3bc`) — D006.1 Batch 1 (`engine_sha256 = 6847a3bc70e17ee9`)
- `4ba8344` (`p1-exact-exponential`) — P1 (`engine_sha256 = 4dd387b19489a7b5`)
- `cd92373` (`p2-baseline-clamps`) — P2 (`engine_sha256 = 60ea556c4470b5d2`)
- `b2a7f00` (`p3-bounded-hill-default`) — P3 (`engine_sha256 = df04acdadf59d63e`)
- `61d64dc` (`p4-permission-gated-escalation`) — P4 (`engine_sha256 = 6d0c9c66a6a8cb62`)
- `29f4138` (`p1-p4-stabilization`, `p1-p4-handoff-complete`) — Prior P1–P4 handoff (**preserved untouched**)
- **`75f78ebaf714d0c62c56f360966fea1abfcbf434`** (`p1-p4-strict-remediation`) — Code fixes `S-01`–`S-04` + docs `D-01`–`D-04` (`engine_sha256 = d0cd3b7bd3708a5c`)

### Changed File SHA-256 Manifest (at commit `75f78eb`)
| File | SHA-256 |
|---|---|
| `src/emo_ai/integration.py` | `3bf57443333f8863365f4c6a2595b8f9a2addb7fd8ab62c80c67c144a4b56289` |
| `src/emo_ai/primary_dynamics.py` | `4ce4723b4a765938c3d573177f79bd4c384539ad3c9d4b4a50896ee3dee46c3a` |
| `src/emo_ai/baselines.py` | `108795b53435b3ace363082f1587a0d08fb9a4d25318ad1b77a7f4cc975474e2` |
| `src/emo_ai/escalation.py` | `ed3a82c77fddf3e476da4ec48c9d975b4d494b590f5553afceb2674bea19952f` |
| `src/emo_ai/provenance.py` | `e0114a903e6f78222129c92e999b55d1ad60ddde5f50758ea09f070efe47a3aa` |
| `src/emo_ai/coordinates.py` | `b323a7a6e51a61741f17fef11ecaf59c665e2616f4ca961c998911c036cc735a` |
| `experiments/sensitivity_analysis.py` | `6925fd0ca3d2fd900bd02fb943da1599c3171caa57dce3f7aed5abf4d47a7b88` |
| `tests/test_p1p4_strict_audit.py` | `7fb0a4238cfacc4a4cdee88ed675ecbebe685139d54a746b31bcfa2de0d9d1f5` |
| `tests/test_p3_bounded_hill_default.py` | `114d1d1a69f711475d01dd900cbee5afb0ded3b349fd2acc5d9d6520f23ec3fd` |
| `MATHEMATICAL_SPECIFICATION.md` | `cac9e56b55206e3c8a9531a11c8e41f9f06f521f49c2a3a4655abd80e943ec47` |
| `change_control/stabilization/P1_P4_AUDIT_HANDOFF.md` | `512e2cd28c5358eba51ba7fa572c5d1686df849007e14fd43ffc1504bea15994` |
| `change_control/rollback/PRE_STRICT_REMEDIATION.bundle` | `3ff97976a7353f4bfb28aac7490e8fa64df25bbc15ee42c6077aa500b707793a` |
| `emo_ai_p1p4_strict_remediation.patch` | `ddcdad178a4d9ad7de7a3966fc2138613c95a89298fdb8867049526d81b22685` |

### Rollback Instructions
```bash
# Restore pre-remediation P1-P4 handoff state:
git checkout p1-p4-handoff-complete
# Or from standalone bundle:
git clone change_control/rollback/PRE_STRICT_REMEDIATION.bundle emo-ai-pre-strict
```

### Readiness Decision
The P1–P4 baseline on `p1-p4-strict-remediation` (`p1-p4-strict-verified`, `engine_sha256 = d0cd3b7bd3708a5c`) is now free of all confirmed P1–P4 defects (`S-01`–`S-04`) and documentation discrepancies (`D-01`–`D-04`) discovered during this strict re-audit, with 153/153 active tests passing. **It is ready for independent audit prior to authorizing P5–P8.**
