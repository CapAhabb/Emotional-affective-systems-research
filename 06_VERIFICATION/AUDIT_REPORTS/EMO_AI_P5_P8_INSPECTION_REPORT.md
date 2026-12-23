# Emo-AI — Item 1 Inspection Report (`p5-p8-implementation` & P8 Review Reconciliation)

**Date:** 2026-12-22  
**Mode:** Strictly Read-Only Inspection (**zero implementation, zero source modifications, zero commits, zero bundle updates**)  
**Branch Created / Checked Out:** `p5-p8-implementation` (inside `/app/applet/emo-ai-chronological/`)  
**Starting Commit:** `3c8a6a4030cfd44e99d8bbc7b41956085c41b853` (tag `20-p1-p4-strict-verified`, identical to `p1-p4-strict-remediation`)  
**Engine Fingerprint (`engine_sha256`):** `d0cd3b7bd3708a5c`  
**Original P5–P8 Proposal:** Preserved unchanged (`proposals/p5_p8/` on branch `p5-p8-proposal`, and `/public/outputs/EMO_AI_P5_P8_STABILIZATION_PROPOSAL.md`).

> **Critical Workspace Boundary Notice:**  
> You confirmed that **P5–P7 are already completed externally** (`5a5ca602`) and referenced a `p8-coordinate-local-persistence` branch (`d31a5866`). **Neither `5a5ca602` nor `d31a5866` exists in this workspace.** The latest verified state present on disk here is P1–P4 strict remediation (`3c8a6a4`, `engine_sha256 = d0cd3b7bd3708a5c`). In addition, **the two documents define "P8" differently**:
> - **This workspace's original proposal (`EMO_AI_P5_P8_STABILIZATION_PROPOSAL.md`):** `P8` = `Arch C` 1-step `θ_crit` mode lag + `G9` reproducibility metadata envelope (`D6` + `G9`).
> - **Your pasted `# P8 Review Summary`:** `P8` = coordinate-local persistence (`L ∈ {0, 1, 2}`, `0.5^L` cooldown decay scaling, `u_support`, `p8_low_dwell_time`, `max_substep`, normalized `R` marks `0.625 / 0.25`).
>
> Both are reconciled separately below without conflating them.

---

## 1. Branch and Baseline Integrity Report

| Check | Result |
|---|---|
| Repository | `/app/applet/emo-ai-chronological/` |
| Active branch | `p5-p8-implementation` (cleanly reset/checked out at `3c8a6a4030cfd44e99d8bbc7b41956085c41b853`) |
| Note on checkout hygiene | When first inspected, `p5-p8-implementation` already pointed to `3c8a6a4` while the working tree still held `main` (`2dc9e4e`, `git diff 2dc9e4e` empty, zero untracked files). `git checkout -f p5-p8-implementation` aligned the working tree cleanly to `3c8a6a4` with zero lost changes. |
| `git status -s` | Clean (empty) |
| Live `get_reproducibility_metadata()` | `engine_sha256 = d0cd3b7bd3708a5c`, `git_commit = 3c8a6a4030cfd44e99d8bbc7b41956085c41b853`, `python = 3.11.2`, `numpy = 2.4.6`, `scipy = 1.17.1`, `pytest = 8.4.2`, `hypothesis = 6.177.1`, `SALib = 1.6.0`, `PyYAML = 6.0.5`, `matplotlib = 3.11.2` |
| `emo-ai-lab-p1p4/` (untouched) | `e3b62b5` (`p1-p4-strict-remediation`, clean, `d0cd3b7bd3708a5c`) |
| `public/outputs/emo_ai_p1p4_strict_remediation.bundle` (untouched) | SHA-256: `5026e28cbc4ee3f440cd838d4e5082f1e5d4bb39defa1f68ead165e1d49a243e` |
| `public/outputs/emo_ai_chronological.bundle` (untouched) | SHA-256: `3931e5047e62b33f53e96aec1690393037a62fe547a26e214d78b7cd6f9bfffa` |
| `public/outputs/emo_ai_p1_p4.bundle` (untouched) | SHA-256: `9026d33f8e65d3c4989f2e41c0617ef679f2141ec56e6ae9015e3430719b43f7` |
| P8 persistence symbols in this repo | Zero matches for `p8_high_dwell`, `p8_low_dwell`, `P8Config`, `u_support`, `corr_p8`, `perm_esc`, or `coordinate_local_persistence`. |

---

## 2. Target Inspection Report (Verified Live on `3c8a6a4` / `d0cd3b7bd3708a5c`)

### 2A. Reconciliation of Your Pasted `# P8 Review Summary` (Coordinate-Local Persistence)

| Module / Claim | Live Status on `3c8a6a4` | Exact Evidence |
|---|---|---|
| **`provenance.py` (`permitted_for_escalation`)** | **CONFIRMED — Exposes Contradiction in Review Draft** | Under `STRICT_CORROBORATED` and `BINARY_TRUSTED_ONLY` (`provenance.py:103–140`), there is **no path** to `permitted_for_escalation = True` other than `event.corroborated == True` (rejected events return `False` at lines `106`, `116`). **However**, under `UNFILTERED_CONTROL` (`provenance.py:92–100`), `permitted_for_escalation` is unconditionally `True`. Verified live with `corroborated=False`: `strict_corroborated → esc=False`, `binary_trusted_only → esc=False`, `unfiltered_control → esc=True, eff0=0.800`. **Consequence:** dropping `corr_p8` and reusing `perm_esc` directly (as suggested in the top paragraph of the pasted review) **breaks Corroboration Gate #1 under `UNFILTERED_CONTROL`**. Keep `corr_p8` separate (built from `ev.corroborated and dec.permitted_for_primary and dec.effective_impulse > 0.0`). |
| **`integration.py` (`_exact_baseline_step` clamp-zeroing mismatch)** | **CONFIRMED (Valid Pre-Existing Defect)** | `baselines.py:88–92` zeroes `dB[i]` when `B[i] <= clamp_min and dB[i] < 0` or `B[i] >= clamp_max and dB[i] > 0`. `_exact_baseline_step()` (`integration.py:71–95`) omits this check. Verified live under `BOUNDED_ANCHOR` (`E=1.0, B=0.95, tau_B=5, tau_anchor=100, B_anchor=0.25, dt=5.0`): `compute_baseline_derivative` returns **`0.000000`** while `_exact_baseline_step` returns raw **`0.959287`** (`+0.009287` past `0.95`), and a coupled `dt=5.0` step gives `B_ex = 0.915861` vs `B_rk = 0.941570` (`|ΔB| = 0.025709`, `|ΔE| = 0.000113`). *(For `GATED_SLOW_EMA` with `E=0.99, B=0.95`, `B_raw=0.950000` matches `RK4`.)* |
| **`primary_dynamics.py:45` & `exact_primary_step:68–71`** | **CONFIRMED** | `dE = -lam * (E - target_B) + kap * u * (1.0 - E)` has no constant term. Passing `lam_eff = lam * decay` into both `_rhs` and the `EXACT` branch keeps `EXACT` closed-form (via `expm1`) with no `RK4` fallback needed, and leaves `kap * u * (1 - E)` untouched. |
| **`coordinates.py:71–83`** | **CONFIRMED** | Returns `R_pos = (E - B)/(1 - B)` above baseline and `R_neg = (B - E)/B` below. Live check at `E = B = 1.0` under `STRICT_EXACT`: `R_pos[0] = 0.0`, `zero_pos_headroom[0] = True` (high mark cannot fire). |
| **`baselines.py:71–82`** | **CONFIRMED** | Hard boolean displacement gate on absolute `|E - B| >= min_displacement` (`0.10` default). |
| **`state.py:35–48`** | **CONFIRMED** | `EmoState` has no `p8_high_dwell_time`, `p8_low_dwell_time`, or persistence level fields on this branch (only `dwell_on_time`, `dwell_off_time`, scalar `baseline_dwell_time`). |
| **`simulation.py`** | **CONFIRMED (Not Yet Implemented Here)** | No P8 persistence loop, no `max_substep` internal substepping, and no `u_support` threshold exist on `3c8a6a4`. |
| **Hand-arithmetic trace-input check** | **CONFIRMED** | Exact formula at `L=2, u=0.001, kap=0.2, lam=0.0125, B=0.2, E0=0.9, t=20`: `E_zero(20) = 0.745161`, `E_trace(20) = 0.745810`, `diff = +6.496433e-04` (matches the pasted `~6e-4` hand estimate). |
| **`u_support` validation** | **Valid Requirement** | `if not np.isfinite(self.u_support) or self.u_support <= 0.0: raise ValueError(...)`. Also validate `low_dwell_time` (`finite >= 0`) and `max_substep` (`finite > 0`). |

### 2B. Reconciliation of Workspace Original P5–P8 Proposal Items on `3c8a6a4`

*(Note: You stated P5–P7 are already completed externally on `5a5ca602`; this table records their verified state **on this workspace's `3c8a6a4` branch** for full traceability.)*

| ID | Status on `3c8a6a4` | Verified Live Evidence | Key Callers / Risks |
|---|---|---|---|
| **P5** (`D2`: scalar `baseline_dwell_time`) | **Valid & Open here** *(reported done externally on `5a5ca602`)* | `B[+Z]` drifts `0.200000 → 0.248398` (`+0.048398`) on a fresh `+Z` pulse when `+X` has `dwell=35s`. | `state.py`, `baselines.py`, `integration.py` (`_exact_baseline_step`), `simulation.py`, `tests/test_directive_006_batch1.py:125`. |
| **P6** (`D3+D4`: silent `P.shape`/`mode`/clock resets) | **Valid & Open here** *(reported done externally on `5a5ca602`)* | `B1→B2` broadcasts `[0.7, 0.7, 0.7]`; `B3→B1` zeroes `[0.0]`; `mode=1, dwell_on=4.0` resets `mode=0` while leaking `dwell_on=4.0`; `t=50, seq=50, ep=3` resets `t=0, seq=0` while keeping `ep=3`. | AST audit found **`63` total `EmoState.create()` calls (`36` omit `P=`)** across 13 files (note: original proposal wrote `61` total — updated to `63` after strict remediation tests). `tests/test_stateful_sequences.py:45–47` chains `final_state`. |
| **P7** (`D5+D1`: dup IDs, silent drops, `perm_base` OR-piggyback, provenance fields) | **Valid & Open here** *(reported done externally on `5a5ca602`)* | Dup `event_id="dup_001"` sums to `u_step[0]=1.8000` (`accepted=4`); zero-dur/oob events give `accepted=0, rejected=0, notes=[]`; mixed trusted `+X` + uncorroborated `+Z` drifts `B[+Z]` `0.200000 → 0.248398`; `MODEL_GENERATED + corroborated=True + SYNTHETIC + sig=0.0` gives `prim=True, esc=True, base=False, eff0=0.800`. | `provenance.py`, `simulation.py:210–222`. |
| **P8 (Original Proposal: `D6+G9`)** (`Arch C` 1-step `θ_crit` lag & `SimulationResult` metadata) | **Valid & Open here** | `Arch C` start at `P=0.86 >= 0.85, mode=0` runs step 1 in `mode=0` (`mode_hist=[0, 1, 1]`, `E1_m0=0.307299` vs `E1_m1=0.347061`, `Δ=0.039762`). `SimulationResult` fields: `['snapshots', 'E_hist', 'B_hist', 'P_hist', 'mode_hist', 't_hist', 'diagnostics', 'wall_time_sec', 'final_state']`. **5 standalone JSON writers** bypass `cli.py` metadata: `d003_exp_a`, `d003_exp_b`, `d003_exp_c`, `d003_exp_d`, `identifiability_analysis.py`. | `simulation.py:47–58, 231–271`, 5 `experiments/*.py` scripts. |

### Obsolete Findings Check
- **None** of the original P5–P8 findings were eliminated by P1–P4 strict remediation (`S-01..S-04`, `D-01..D-04`).
- One minor **stale count** corrected: total `EmoState.create()` calls is now **`63`** (up from `61`), still **`36`** omitting `P=`.
- Line numbers in `integration.py`, `baselines.py`, `provenance.py`, and `escalation.py` shifted slightly due to P1–P4 strict remediation (`S-01..S-03`) and must be anchored by symbol name rather than old line numbers.

---

## 3. Proposed Implementation Sequence & Dependencies

Since you stated **P5–P7 are already complete externally**, the immediate action depends on **which codebase P8 will land on**:

1. **Prerequisite — Reconcile Repository State:** Upload/attach the `5a5ca602` (P5–P7) and `d31a5866` (P8 persistence) repo bundle/diff if you want P8 implemented and regression-tested directly against that exact baseline rather than `3c8a6a4`.
2. **Pre-step Fix — `_exact_baseline_step` Clamp-Zeroing Parity (`integration.py`):** Small independent fix aligning `_exact_baseline_step` with `baselines.py:88–92` (affects baseline-only runs even without P8).
3. **P8 Implementation Order (Coordinate-Local Persistence — your proposed P8):**
   - `P8.1` — `P8Config` validation (`u_support > 0`, `low_dwell_time >= 0`, `max_substep > 0`, finite; R-unit marks `0.625 / 0.25`).
   - `P8.2` — `EmoState` additions (`p8_high_dwell_time`, `p8_low_dwell_time`, persistence level `(6,)` vector, validated).
   - `P8.3` — Keep **`corr_p8` separate from `perm_esc`** (closes `UNFILTERED_CONTROL` loophole confirmed above).
   - `P8.4` — Bounded internal substepping (`max_substep`) with start-of-substep level transition evaluation driving that same substep (removes 1-update lag and `dt`-dependence).
   - `P8.5` — Decay scaling on `lam` only (`lam_eff = lam * decay`, thresholded by `np.abs(u_step) >= u_support`), applied identically in `_rhs` and `EXACT` closed-form branch (no `RK4` fallback).
   - `P8.6` — Measure trace-input offset from live code (do not hardcode the `6e-4` hand estimate), rewrite affected tests, run all 6 gates + full suite, and update `P8.md` from *candidate* to *validated*.
4. **Separate Decision — Workspace Original `P8` (`D6` + `G9`):** Confirm whether `Arch C` pre-step `θ_crit` lag and `SimulationResult` / 5 standalone JSON writer metadata envelopes are already handled in your `5a5ca602` repo or should be tracked separately (e.g., as `P9`).

---

## 4. Unresolved Design Decisions

1. **CRITICAL — `perm_esc` vs `corr_p8` contradiction:** Your pasted `# P8 Review Summary` recommends **both** "drop `corr_p8` and pass `perm_esc` directly" (intro) **and** "why `corr_p8` is a separate mask" (design table & consequences). Live verification on `provenance.py:92–100` proves `perm_esc` is unconditionally `True` under `UNFILTERED_CONTROL` — **you MUST keep `corr_p8` separate** if Corroboration Gate #1 runs under `UNFILTERED_CONTROL`.
2. **Baseline code target:** Proceed against your external `5a5ca602` / `d31a5866` branch (needs upload/attachment), or port onto this workspace's `3c8a6a4`?
3. **P8 naming / `D6 + G9` disposition:** Are `Arch C` 1-step `θ_crit` lag (`D6`) and `G9` run metadata envelopes already done in `5a5ca602`, deferred to a new `P9`, or still in scope?
4. **Baseline absolute displacement gate (`baselines.py:71–82`):** Leave as absolute `|E - B| >= 0.10` (avoiding unrequested behavior drift) or add an opt-in normalized `R` flag?
5. **Substep cost budget:** Measure runtime of `max_substep = 0.1` across the full test suite before locking default `max_substep`.
6. **External `u_support` slope discontinuity:** Accept the `~0.75 * λ * (E - B)` (`≈ 0.0066` at `L=2, E-B=0.7`) slope jump at `|u_step| == u_support` and set explicit step-size test tolerance around the boundary.
7. **Original P5–P7 decisions** (only needed if ever re-applied on `3c8a6a4`): `Q-01`..`Q-06` in `proposals/p5_p8/DECISION_LOG.md`.

---

## 5. Proposed Tests & Acceptance Criteria (P8 Persistence + Optional `D6+G9`)

### P8 Coordinate-Local Persistence Gates (from your review, refined by live audit)
1. **Corroboration Gate (`UNFILTERED_CONTROL`):** Uncorroborated input (`corroborated=False`) leaves `level == 0`; corroborated input accumulates `p8_high_dwell_time` and `corr_p8[0] == True` on substep 1 and reaches `level >= 1`. *(Requires separate `corr_p8` mask.)*
2. **Trace-Input Offset Gate:** Measure `E_trace(20) - E_zero(20)` from live code at `u = 0.001 < u_support` and `L = 2`; verify persistence is **not** disabled (expected `~6.50e-04`, not full-rate `~0.459` cooling).
3. **Timestep-Invariance Gate:** For `dt ∈ {0.01, 0.1, 1.0, 10.0}` under substepping (`max_substep`), level transition times and sequence agree within one substep / transition window.
4. **No-Lag Gate:** A level activated at substep start governs that same substep's integrator call (verified against explicit pre-set level start with `diff == 0.0`).
5. **Baseline-Invariance Gate:** Normalized `R_pos`/`R_neg` marks (`0.625 / 0.25`) produce identical level sequences across `B ∈ {0.2, 0.5, 0.75}`, and `B = 1.0` under `STRICT_EXACT` (`R_pos == 0.0`) never triggers the high mark.
6. **`EXACT` vs `RK4` Clamp-Parity Gate:** Near `clamp_min = 0.05` and `clamp_max = 0.95` (including `BOUNDED_ANCHOR` where `dB_deriv == 0` while raw `_exact_baseline_step` overshoots `0.95`), `EXACT` and `RK4` agree cleanly without spurious overshoot clips.
7. **Config Validation Gate:** `u_support <= 0`, `NaN`, `Inf` (and invalid `low_dwell_time` / `max_substep`) raise `ValueError`.
8. **Full Regression Suite:** Every rewritten test + new gate + full pytest suite passes before changing `P8.md` status from *candidate* to *validated*.

### Optional `D6 + G9` Gates (if `Arch C` lag & metadata are still in scope)
- `Arch C` at `P=0.86 >= θ_crit=0.85, mode=0` with corroborated event matches `mode=1` start on step 1 (`diff == 0.0`) and increments `epoch` once; with `perm_esc == False` stays in `mode=0`.
- `SimulationResult` populates `config`, `events`, `custom_times`, and `reproducibility["engine_sha256"]`; the 5 standalone JSON writers emit self-describing envelopes into an isolated directory without touching historical `results/`.

---

## Exact Files Created or Modified
- **Created:** `/public/outputs/EMO_AI_P5_P8_INSPECTION_REPORT.md` (this report)
- **Modified:** `/public/outputs/index.json` (prepended link to this report so it is readable in the app UI)
- **Branch created/aligned:** `p5-p8-implementation` in `/app/applet/emo-ai-chronological/` at `3c8a6a4030cfd44e99d8bbc7b41956085c41b853` (`engine_sha256 = d0cd3b7bd3708a5c`), **zero source/test/config/experiment files modified, zero commits made, zero bundles updated**.
