# Emo-AI P8 Audit Report (`d31a5866` on P5–P7 `5a5ca602`)

**Target Baseline (Untouched):**
- P5–P7 baseline: `5a5ca602`
- Existing P8 baseline: `d31a5866` (`p8-coordinate-local-persistence`)
- Remediation target: **new follow-up branch off `d31a5866`** (do **not** port P5–P7 onto local `3c8a6a4`).

**Method & Honesty Note:**
This is a static line-by-line code and contract audit of the pasted `d31a5866` files. Because the full `d31a5866` repository is not present in the local container, `d31a5866`'s pytest suite was **not** executed here; the `22 P8 / 213 total passing tests` claim comes from `P8.md` and reflects the current v1 behavior rather than the hardened target contract. Findings are strictly separated into **Bucket A** (bugs violating `P8.md` or existing engine invariants) and **Bucket B** (intentional v1 choices in `P8.md` recommended for upgrade via a spec update on the follow-up branch).

---

## 1. Scope Audited

- `src/emo_ai/__init__.py`
- `src/emo_ai/state.py`
- `src/emo_ai/provenance.py`
- `src/emo_ai/baselines.py`
- `src/emo_ai/escalation.py`
- `src/emo_ai/integration.py` *(partial lower section truncated across context compaction; verified symbols/logic preserved from full review, no speculative line numbers cited)*
- `src/emo_ai/simulation.py`
- `P8.md`
- Two pasted P8 test modules (`Test File 1` with unused `ev()` helper; `Test File 2` with parametrized `EXACT` check)

---

## 2. Executive Verdict

**Not ready to freeze as accepted P8.** `d31a5866` keeps the core architecture clean (6-coordinate `p8_level ∈ {0,1,2}`, `0.5^L` decay scaling, coordinate-local `B3` masks matching between `escalation.py` and `integration.py`, `EXACT` fallback forwarding `p8_level` to `RK4`, disabled-by-default `P8Config`). However, it has **2 Critical, 4 High, 5 Medium, and several Low** issues across validation, `dt`-invariance, epistemic isolation, baseline clamp consistency, and test strength.

---

## 3. Master Finding Table

| ID | Severity | Bucket | File(s) | Summary |
|---|---|---|---|---|
| **P8-01** | CRITICAL | B (Contract) | `simulation.py`, `provenance.py` | Zero corroboration gate on P8 high-dwell; `UNFILTERED_CONTROL` sets `permitted_for_escalation=True` unconditionally (do not reuse `perm_esc`) |
| **P8-02** | CRITICAL | B (Contract) | `simulation.py`, `P8.md` | Hysteresis evaluates raw `state.E[i]` instead of headroom-normalized `R_pos[i]` (e.g., `E=0.9, B=0.9` gives `R_pos=0.0` yet still climbs) |
| **P8-03** | HIGH | B (Contract) | `integration.py`, `simulation.py`, `P8.md` | Hardcoded `u <= 0.0` gating in both `_rhs` and `EXACT`; no `u_support` parameter (trace positive `u=0.001` defeats cooldown; negative `u` treated as inactive) |
| **P8-04** | HIGH | B (Contract) | `simulation.py`, `state.py`, `P8.md` | Instantaneous step-down per simulation update (no `low_dwell_time` / `p8_low_dwell_time`); cooldown drop duration is `dt`-dependent |
| **P8-05** | HIGH | A (Bug) | `simulation.py` | `while` loop allows multi-level jumps (`0 → 2`) on large `step_dt` while `integrate_step` runs the full step with stale start-of-step `p8_level` |
| **P8-06** | HIGH | A (Bug) | `state.py`, `integration.py`, `simulation.py` | Weak integer validation on `p8_level` (casts before dtype check; accepts `bool` and `.0` floats in `state.py`; silently truncates arbitrary floats in `integration.py`; `max_level != 2` accepts `2.0`) |
| **P8-07** | MEDIUM | A (Bug) | `integration.py` | `dt == 0.0` early return bypasses `p8_level` / `u` / permission validation |
| **P8-08** | MEDIUM | A (Bug) | `integration.py`, `baselines.py` | `_exact_baseline_step` omits `compute_baseline_derivative` clamp-zeroing under `BOUNDED_ANCHOR` |
| **P8-09** | MEDIUM | A/B (Policy) | `simulation.py` | `p8.enabled=False` hides P8 from dynamics (`p8_level=None`) but still propagates stale nonzero `initial_state.p8_level` and `p8_high_dwell_time` in snapshots/history |
| **P8-10** | MEDIUM | A (Bug) | `escalation.py` | `update_hybrid_mode` crashes with `ValueError` if passed the annotated `NDArray[np.bool_]` |
| **P8-11** | MEDIUM | A (Bug) | `state.py` | `dwell_on_time` / `dwell_off_time` skip `isfinite`; `mode` accepts `bool`/`float` (`create()` truncates via `int(mode)`); arrays on `frozen=True` state/configs remain writable |
| **P8-12** | LOW | A (Quality) | `__init__.py`, `simulation.py`, `baselines.py`, `provenance.py`, `escalation.py` | Bottom `from .simulation import P8Config` import risk; missing `p8_high_dwell_time_hist`; unchecked `duration >= 0` and finite `dt > 0`; minor direct-caller validation & immutability gaps |
| **P8-13** | LOW | A (Test/Doc) | `P8.md`, P8 Tests | Test asserts `P_hist` equality across all 6 columns under `B3` (coord `0` `P[:, 0]` must diverge); weak `<` decay test hid silent climbing; missing trace-input, substep, and `EXACT` fallback-note assertions |

---

## 4. Detailed Findings by File

### `src/emo_ai/simulation.py`
- **P8-01 (CRITICAL — Zero corroboration gate):** The `if cfg.p8.enabled:` loop checks no provenance flag. Uncorroborated events and `events=[]` climb `p8_level` from `0 → 1 → 2`. Do **not** reuse `perm_esc` as the fix because `UNFILTERED_CONTROL` sets `permitted_for_escalation=True` unconditionally. Track a separate coordinate-local `corr_p8` / `permitted_for_p8` mask strictly gated on `ev.corroborated` plus quality/confidence/uncertainty thresholds.
- **P8-02 (CRITICAL — Raw `E[i]` thresholds):** Evaluates `state.E[i] >= cfg.p8.high_mark[i]` and `state.E[i] < cfg.p8.low_mark[i]` instead of `R_pos[i]`. High baseline states (`E=0.9, B=0.9`, `R_pos=0.0`) still escalate. Default `0.70 / 0.40` are E-scale values (equivalent to `R_pos = 0.625 / 0.25` at `B=0.2`). Also review whether `high_mark == 1.0` should be disallowed under clamped headroom.
- **P8-04 (HIGH — Instantaneous step-down):** `if state.E[i] < cfg.p8.low_mark[i] and p8_level_next[i] > 0: p8_level_next[i] -= 1` drops one level per simulation update regardless of `step_dt` (`2 → 0` takes `0.5s` at `dt=0.25` vs `2.0s` at `dt=1.0`). Add `low_dwell_time` to `P8Config` and `p8_low_dwell_time` to state/snapshots/history.
- **P8-05 (HIGH — Multi-level jumps & stale level across step):** `while p8_dwell_next[i] >= cfg.p8.high_dwell_time:` lets a large `step_dt` jump `0 → 2` in one update while `integrate_step` runs the full `step_dt` using start-of-step `state.p8_level`. Add `max_substep` (finite `> 0`) to `P8Config` and substep integration + hysteresis transitions.
- **P8-03 (HIGH — Missing `u_support` wiring):** `run_simulation` passes no `p8_u_support` to `integrate_step(...)`.
- **P8-06 (HIGH — `P8Config` validation gaps):** `if self.max_level != 2:` accepts float `2.0`; `high_dwell_time` doesn't reject `bool`; `high`/`low` arrays lack `setflags(write=False)`; missing `u_support`, `low_dwell_time`, and `max_substep` fields/validation.
- **P8-09 (MEDIUM — Disabled P8 stale state):** When `cfg.p8.enabled=False`, `integrate_step` receives `p8_level=None`, yet `state.p8_level`, `snapshots`, and `p8_level_hist` continue emitting caller-supplied nonzero `initial_state.p8_level` / `p8_high_dwell_time`. Choose and enforce one contract: reject nonzero initial P8 state when disabled, or explicitly zero it in snapshots.
- **P8-12 (LOW):** `SimulationResult` omits `p8_high_dwell_time_hist` (and future `p8_low_dwell_time_hist`). `SimulationConfig` / `run_simulation` do not validate `duration >= 0` or finite `dt > 0`.

### `src/emo_ai/integration.py`
- **P8-03 (HIGH — Hardcoded `u <= 0.0` duplicated):** Both `_rhs` and the `EXACT` branch scale via `np.where(u <= 0.0, np.power(0.5, levels), 1.0)`. Any trace positive input (`0 < u < u_support`, e.g., `0.001`) completely disables P8 persistence, and any negative `u` is treated as inactive. Extract a shared `_apply_p8_decay(lam, u, p8_level, u_support)` helper and accept validated `p8_u_support` (finite `> 0`).
- **P8-06 (HIGH — Silent truncation & bool acceptance):** `np.asarray(p8_level, dtype=np.int64)` silently truncates floats (e.g., `0.5 → 0`) and accepts booleans for direct `integrate_step` callers. Check `raw.shape == (6,)` and `raw.dtype.kind in ("i", "u")` before casting and checking `[0, 2]`.
- **P8-07 (MEDIUM — `dt == 0.0` validation bypass):** Returning early on `dt == 0.0` skips validation of `p8_level`, `u`, and permission masks. Validate before the early return.
- **P8-08 (MEDIUM — `_exact_baseline_step` clamp-zeroing mismatch):** Omits `baselines.py`'s clamp-zeroing check. Under `BOUNDED_ANCHOR` when `B` sits on a clamp with outward net `dB` (e.g., `B=0.95, E=1.0, tau_B=5, tau_anchor=100, B_anchor=0.25`, where `(E-B)/tau_B = +0.01`, `-(B-B_anchor)/tau_anchor = -0.007`, net `dB = +0.003 > 0`), `compute_baseline_derivative` returns `0.0` while `_exact_baseline_step` still steps `B` outward before clamping. Check the sign of net `dB` at `B_start[i]` against `clamp_min`/`clamp_max` before advancing.

### `src/emo_ai/state.py`
- **P8-06 (HIGH — Cast-before-check on `p8_level`):** `np.asarray(self.p8_level, dtype=np.int64)` executes before inspecting `raw_level`. `[True, False, 0, 1, 2, 0]` passes, `[1.0, 0.0, ...]` passes the `==` check, and `NaN`/`Inf`/`1e30` risk invalid-cast warnings, wraparound, or `OverflowError`. Inspect `raw_level.shape == (6,)` and `raw_level.dtype.kind in ("i", "u")` first.
- **P8-04 (HIGH — Missing `p8_low_dwell_time`):** Not present on `EmoState`, `EmoState.create`, or `AffectSnapshot`.
- **P8-11 (MEDIUM):**
  - `dwell_on_time` / `dwell_off_time` check `< 0.0` without `np.isfinite(...)` (`NaN` and `+inf` pass).
  - `mode not in (0, 1)` accepts `True`, `False`, `0.0`, `1.0`; `EmoState.create` runs `int(mode)` (silently truncating `1.9 → 1`).
  - Copied arrays on `frozen=True` `EmoState` are writable without `setflags(write=False)`.
  - Minor: `validate_vector6` coerces booleans to `1.0`.

### `src/emo_ai/provenance.py`
- **P8-01 (HIGH — Confirms `perm_esc` cannot be reused for P8):** Under `ProvenancePolicy.UNFILTERED_CONTROL`, `evaluate_provenance_gate` returns `permitted_for_escalation=True` unconditionally—even for uncorroborated `MODEL_GENERATED` events. Add `permitted_for_p8: bool` to `ProvenanceDecision` enforcing `bool(event.corroborated)` plus quality/confidence/uncertainty thresholds across **all** policies.
- **P8-12 (LOW):** `effective_impulse` lacks `setflags(write=False)`; `raw_appraisal` coerces booleans via `validate_vector6`. `can_shift_baseline` uses hardcoded `0.5` thresholds (existing P5–P7 contract—leave untouched).

### `src/emo_ai/baselines.py`
- **P8-08 (MEDIUM — Reference side of `_exact_baseline_step` mismatch):** `compute_baseline_derivative` correctly zeroes outward `dB[i]` at `clamp_min`/`clamp_max`; fix belongs in `integration.py`.
- **P8-12 (LOW):** Direct callers passing `NaN` in `baseline_dwell_time` silently disable `coord_gate`; `permitted_for_baseline` coerces arbitrary types to `bool`; `tau_B`/`tau_anchor`/`B_anchor` lack `setflags(write=False)`. Note: `B_anchor ∈ [0, 1]` while clamps lie in `(0, 1)` (safe due to clamp-zeroing).

### `src/emo_ai/escalation.py`
- **P8-10 (MEDIUM — `update_hybrid_mode` array crash):** Annotated `permitted_for_escalation: bool | NDArray[np.bool_]`, but `if permitted_for_escalation and ...` raises `ValueError` on multi-element arrays. Normalize with `allowed = bool(np.any(np.asarray(permitted_for_escalation, dtype=bool)))` or narrow the annotation to `bool`.
- **P8-12 (LOW):** Config arrays lack `setflags(write=False)`; `update_hybrid_mode` does not validate `dt` finite `>= 0`. Note: `mode1_coupling` silently zeroes its diagonal (existing baseline convention).

### `src/emo_ai/__init__.py`
- **P8-12 (LOW — Circular-import risk):** Bottom-of-file `from .simulation import P8Config` increases circular-import fragility as package import order evolves. Move cleanly or lazy-export if needed.

### `P8.md` & Test Suite
- **P8-02 / P8-03 / P8-04 are documented as v1 behavior in `P8.md`:** Changing them requires updating `P8.md` on the follow-up branch.
- **P8-13 — P8 test suite defects:**
  1. `ev()` helper in Test File 1 is defined and never called (`events=[]` used in escalation/history/coupling tests—passes only because corroboration isn't gated).
  2. `test_p8_hysteresis_escalates_locally_after_continuous_high_dwell` uses `E=0.9, B=0.9` (`R_pos=0.0`—double-broken once corroboration and `R_pos` gates are enforced).
  3. `test_p8_does_not_create_cross_coordinate_coupling` asserts `enabled.P_hist == disabled.P_hist` across all 6 columns under `B3`; coordinate `0` (`P[:, 0]`) **must** diverge once `E[0]` decays more slowly—assert `[:, 1:]` only.
  4. Step-down tests (`0.5s` for `2 → 0`; `1.0s` for `2 → 1, 1 → 0`) assume instant per-step drops and must be updated for time-based `low_dwell_time`.
  5. `test_p8_cooldown_multiplier_is_1x_2x_4x_and_coordinate_local` weak `<` assertion hid silent `L=0 → 1 → 2` climbing during cooldown. With `events=[]` under corroborated code, assert exact values `0.624571, 0.745161, 0.817748`.
  6. Active-input tests only check `u=0.5`/`0.8` (`>> u_support`), missing trace-input tests (`u=0.001 < u_support`).
  7. `test_p8_level_two_eventually_cools_and_returns_to_level_zero` checks absolute `E[0] < 0.4` instead of `R_pos[0] < low_mark`.
  8. Missing config/domain validation tests: `u_support <= 0`, `low_dwell_time < 0`, `max_substep <= 0`, `NaN`, `Inf`, `high_mark >= 1.0`, `-1`, `bool`, `.0` floats, and `dt == 0.0` direct `integrate_step` calls.
  9. `test_p8_levels_are_integer_and_clamped_to_supported_domain` asserts `ValueError` (rejection, not clamping)—rename for accuracy.
  10. `test_exact_cooldown_matches_p8_decay_multiplier` should assert `"EXACT fell back to RK4"` is absent from `diag.notes`.

---

## 5. Verified Good Invariants (Keep Untouched)

- `escalation.py`'s `compute_escalation_derivative` and `integration.py`'s `_exact_escalation_step` use matching `allowed = tuple(i for i in ... if permission[i])` subset filtering across `B1`/`C`, `B2`, and `B3`.
- Both `integrate_step` and `compute_escalation_derivative` properly reject scalar permission masks under `ArchitectureType.B3`.
- `EXACT` correctly forwards `p8_level=p8_level` into the `RK4` fallback when `beta_eff != 0`, and stays closed-form with scaled `lam` when `beta_eff == 0`.
- `P8Config` defaults to `enabled=False`, keeping legacy runs unchanged.
- `require_coordinate_independence` enforces `B3`, zero `beta_coupling`, and zero `mode1_coupling`.
- `baselines.py` preserves `tau_anchor = +inf` to disable anchor pull and remains independent of `P(t)` and P8.
- `provenance.py` strictly blocks uncorroborated `MODEL_GENERATED` inputs under `STRICT_CORROBORATED` and `BINARY_TRUSTED_ONLY`.
- `escalation.py` preserves positive `lam` across all `ModulationLaw` variants (`delta_lambda_max < 1.0`, `mode1_lambda_scale > 0.0`).
- `get_reproducibility_metadata()` hashes all sorted `*.py` files.
- `AffectSnapshot` stores `p8_level` and `p8_high_dwell_time` as immutable tuples.

---

## 6. Recommended Follow-Up Branch Plan (Off `d31a5866`)

### Bucket A — Mandatory Fixes (All Modes)
1. Tighten `p8_level` validation (`raw.dtype.kind in ("i", "u")` before casting) in `state.py` and `integration.py`, validate before `dt == 0.0` return, and tighten `max_level` / `high_dwell_time` / `mode` / `dwell_on_time` / `dwell_off_time` / `duration` / `dt` checks.
2. Add `max_substep` substepping in `simulation.py` to prevent multi-level jumps and stale-level steps.
3. Fix `_exact_baseline_step` clamp-zeroing mismatch in `integration.py`.
4. Fix `update_hybrid_mode` `NDArray[np.bool_]` handling in `escalation.py`.
5. Lock config/state numpy arrays with `setflags(write=False)`, record `p8_high_dwell_time_hist`, and clean up `__init__.py` import order.
6. Fix P8 test assertions (`P[:, 1:]`, exact decay checks, `EXACT` fallback-note check, validation edge cases).

### Bucket B — Contract Upgrades (Update `P8.md` Simultaneously)
1. Add `permitted_for_p8` to `ProvenanceDecision` (strict `event.corroborated` + provenance thresholds across **all** policies including `UNFILTERED_CONTROL`) and gate high-dwell on `corr_p8`.
2. Switch hysteresis evaluation from raw `E[i]` to `R_pos[i]` with R-scale defaults (e.g., `0.625 / 0.25`, matching `E=0.70/0.40` at `B=0.2`).
3. Add `low_dwell_time` to `P8Config` and `p8_low_dwell_time` to `EmoState`, `AffectSnapshot`, and `SimulationResult`.
4. Add `u_support` to `P8Config`, pass `p8_u_support` to `integrate_step`, and extract `_apply_p8_decay(lam, u, p8_level, u_support)` using `abs(u) < u_support`. (Also decide whether high-dwell climbing requires `effective_impulse[i] >= u_support` or `> 0.0`.)
5. Define explicit behavior when `p8.enabled=False` and `initial_state.p8_level` is nonzero (reject with `ValueError` vs zero in snapshots).

### Acceptance Checklist
- [ ] All Bucket A + chosen Bucket B items implemented on a new branch off `d31a5866` (`5a5ca602` and `d31a5866` untouched).
- [ ] `P8.md` updated to match exact implemented contract.
- [ ] Full P8 test suite + full regression suite executed on the follow-up branch with zero skips/regressions.
- [ ] `EXACT`, `EULER`, `RK4`, and `RK45` agree on `dt`-refinement convergence (including `low_dwell_time`, `high_dwell_time`, trace input `< u_support`, and `BOUNDED_ANCHOR` clamp boundaries).
