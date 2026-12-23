# Emo-AI — Directive 006: Correction Planning

**Repository:** `/app/applet/emo-ai-lab`  
**Reference:** Directive 005.1 Complete Read-Only Re-Audit (`engine_sha256 = 8b0a88a388d7ae29`)  
**Mode:** Read-only planning (**Modification Authorization: NONE**)  
**Canonical v0.1 Scope Locked:** 3 paired axes (`X, Y, Z`), 6 independent directional coordinates `E(t) ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling opposing activations. No 12-dimensional expansion. No Recursive Adaptive State Spaces (RASS). No observer implementation.

---

## 1. Preservation Requirements (Before Any Modification)

1. **Freeze pre-correction snapshot externally:** Archive the entire `/app/applet/emo-ai-lab/` directory plus its verified SHA-256 manifest (`76` original files, engine hash `8b0a88a388d7ae29`) to a read-only backup location outside the repo (e.g., `/tmp/emo_ai_backup_8b0a88a3/` or external archive). Note: `5` untouched `.pytest_cache/` files currently exist (`81` total on disk); exclude cache directories from the source snapshot.
2. **Do not invent Git history:** No `.git` directory exists (`git_commit = "no_git_repo"`). Do not fabricate prior commits or revisions. If version control is desired going forward, explicitly approve initializing a **new** repository with the frozen `8b0a88a388d7ae29` baseline as its sole initial commit.
3. **Preserve historical audit and experiment artifacts intact:** Never overwrite the existing `13` JSONs or `7` PNGs under `results/` (including the `5` Directive 001 JSONs carrying older hash `5131031b660c6368`, the `2` counterexamples matching `8b0a88a388d7ae29`, and the `6` Directive 002/003 JSONs).
4. **Isolate future verification outputs:** Write future test/revalidation runs to a separate versioned directory (e.g., `results/revalidation_d006/`) or `/tmp/`, and do not run `test_counterexample_serialization_on_negative_controls` against `results/counterexamples/`.
5. **Pre-edit verification:** Confirm current SHA-256 manifest matches Part 1 (`76/76` original files intact) immediately before authorized Batch 1 edits begin.

---

## 2. Outstanding Owner Decisions (Approval Required)

Only unresolved policy/contract choices requiring project-owner approval are listed below. None are assumed in this plan.

| ID | Topic (005.1 Ref) | Alternatives | Technical Consequence | Blocks Batch 1? |
| --- | --- | --- | --- | :---: |
| **D1** | **Zero-duration / out-of-horizon events** (`001b`) | **A)** Keep silently dropping<br>**B)** Drop with explicit counter + diagnostic note<br>**C)** Reject with `ValueError` | **A:** masks caller errors.<br>**B:** safe, backwards-compatible observability.<br>**C:** strict; may break tests/protocols with boundary events. | No |
| **D2** | **Baseline dwell scope & interruption** (`002b`, `008`) | **A)** Global scalar dwell + hard reset to `0.0` (current)<br>**B)** Per-coordinate `(6,)` dwell + hard reset<br>**C)** Per-coordinate `(6,)` dwell + pause/decay during brief gaps | **A:** one held axis lets another axis drift immediately (`+Z` case).<br>**B:** enforces `min_dwell_time` independently per coordinate; changes `EmoState` schema.<br>**C:** adds grace/decay parameters; larger spec change. | No |
| **D3** | **Mismatched `initial_state.P.shape` & `mode`** (`005`) | **A)** Raise `ValueError` on mismatch<br>**B)** Require explicit opt-in adapter helper (e.g., `convert_state_for_arch()`)<br>**C)** Keep silent broadcast/zero-reset with warning | **A/B:** eliminates silent history loss (`B2/B3→B1/C`) and fabricated uniform escalation (`B1→B2/B3`).<br>**C:** preserves legacy calls but keeps risky implicit conversion. | No |
| **D4** | **Continuation contract (`t`, `sequence`, event clock)** (`006a`) | **A)** Enforce fresh-episode semantics (document `t=0, seq=0`; reject non-zero `t` or rename `run_episode`)<br>**B)** True continuation (preserve `t`, `sequence`, and match event times against `[t0, t0+duration]`) | **A:** smallest change; callers shift event times externally.<br>**B:** genuine resume support; requires clear contract for `t_end` vs `duration`. | No |
| **D5** | **Provenance, weighting & event aggregation** (`007a/b/c`, `UNRESOLVED-04`) | Approve: (i) role of unused `EvidenceType` & `significance`; (ii) whether `MODEL_GENERATED + corroborated=True` may drive `E`/`P`; (iii) step-wide `OR` vs per-event `perm_esc`/`perm_base`; (iv) duplicate `event_id` dedup vs sum; (v) `u_step` cap `[0, 1]` vs unclipped; (vi) unique-event vs per-step-event counters | Directly determines epistemic isolation guarantees and high-event forcing behavior. No change should be made without explicit sign-off. | No |
| **D6** | **Hybrid mode-transition timing (`Arch C`)** (`009`) | **A)** Keep post-step discrete update (current)<br>**B)** Pre-step check when `P(0) >= theta_crit`<br>**C)** Event-detected mid-step switching | **A:** lags threshold crossings by up to `dt` (`P0=0.850001` misses `mode=1` at `dt=1`).<br>**B:** fixes initial critical-state lag with minor change.<br>**C:** most accurate but adds ODE event-root logic. | No |
| **D7** | **`EXACT` method contract for `B` & `P`** (`003a`) | **A)** Implement true analytical exponential updates for `B` and `P` (holding `E_mid` fixed, keeping `EXACT` name)<br>**B)** Rename method (e.g., `STRANG_MIDPOINT`) and keep midpoint math<br>**C)** Keep `EXACT` name and add hard stability guard (`alpha_down*dt < 0.5`) | **A:** eliminates `P` decay stall and `B→0` collapse completely while matching existing doc/comment intent.<br>**B:** honest naming, breaks callers using `EXACT`.<br>**C:** prevents silent stall without fixing large-`dt` accuracy. | **Yes, if fixing `003a` in Batch 1** *(recommended: confirm A)* |
| **D8** | **Baseline `clamp_min`/`clamp_max` enforcement** (`004a`) | **A)** Enforce `[clamp_min, clamp_max]` in final `np.clip` (when policy != `FROZEN`)<br>**B)** Enforce `[0.0, 1.0]` only and treat `clamp_*` as derivative-only soft stops | **A:** prevents `B_raw=3.90` landing at `1.0 > clamp_max=0.95`.<br>**B:** keeps current domain clip but makes `clamp_max` misleading under stiff steps. | **Yes, if enforcing `clamp_*` in Batch 1** *(logging `B_next` clip is unblocked either way)* |

---

## 3. Recommended First Correction Batch (Batch 1)

**Design principle:** Smallest sensible batch of **confirmed, unambiguous implementation defects** with **zero policy changes, zero refactoring, zero new features, and zero observer work**.

| Item | Confirmed Defect (005.1) | Proposed Fix | Why Safe Without Policy Redesign |
| --- | --- | --- | --- |
| **B1.1** | `001a` — `build_time_grid()` omits `ev.t_start`/`ev.t_end` when `custom_times` is provided (`simulation.py:121-133`) | Merge in-range rounded `ev.t_start` and `ev.t_end` into the returned sorted grid for `custom_times` exactly as already done for uniform grids (lines `127-131`). Leave zero-duration / out-of-horizon handling unchanged pending **D1**. | Directly restores event-boundary consistency already implemented for `custom_times=None`. |
| **B1.2** | `002a` — `run_simulation()` pre-increments `new_base_dwell` and passes it into `integrate_step()`, where `RK4`/`RK45` add `t_local` again (`simulation.py:204-215`, `integration.py:131-158`) | Hold `base_dwell` fixed at the step's evaluated `new_base_dwell` across `RK4` (`k2/k3/k4`) and `RK45` (`ivp_fun`) substeps *(instead of adding `0.5*dt`/`dt`/`t_local`)*, so all four solvers share the exact same step-constant dwell gate (`EULER`/`EXACT`/`RK4`/`RK45` all agree identically on whether `B` moves on every step). *(Alternative: pass `state.baseline_dwell_time` and let `RK4`/`RK45` advance `+t_local`, which eliminates double-advancement while differing slightly from `EULER`/`EXACT` at exact straddle steps like `dw0=26, dt=4`.)* | Eliminates solver-dependent double-advancement without changing global-vs-per-coordinate policy (**D2**). |
| **B1.3** | `003b` — `EXACT → RK4` fallback on `beta_eff != 0` logs nothing (`integration.py:102-107`) | Append one note string to `diag.notes` on fallback (e.g., `"EXACT fell back to RK4 (non-zero beta_eff)"`). | Matches existing inline comment (`# ... and log note once`) with zero numerical change. |
| **B1.4** | `004a/b/c` — `B_next` omitted from `clip_events`/notes; `P` omitted from note text; `u=NaN/Inf` bypasses `diag.non_finite_events` under `RK4`/`EXACT`; `dt < 0` silently returns unchanged state (`integration.py:85-86, 171-181`) | 1. Raise `ValueError` for `dt < 0.0` (keep `dt == 0.0` as no-op).<br>2. Check `np.all(np.isfinite(u))` up front (incrementing `diag.non_finite_events` and raising `FloatingPointError` consistently across all solvers before `validate_vector6` runs).<br>3. Include `B_next` in the `clip_events` condition and report `max_E/min_E`, `max_B/min_B`, and `max_P/min_P` in `diag.notes`.<br>*(Leave `[clamp_min, clamp_max]` clipping change pending **D8** and `EXACT` exponential rewrite pending **D7** — or include them immediately if you approve **D7=A** and **D8=A** together with Batch 1.)* | Pure diagnostic/validation bug fixes matching existing docstring intent (`with failure logging`). |

### Explicitly Excluded from Batch 1
- **No** provenance/aggregation/deduplication changes (**D5**).
- **No** `P` shape mismatch or continuation clock changes (**D3**, **D4**).
- **No** per-coordinate dwell or gap-reset changes (**D2**).
- **No** hybrid mode-transition timing changes (**D6**).
- **No** `SimulationResult` / D002/D003 metadata serialization changes (schedule right after Batch 1 or with Batch 2 before reruns).
- **No** experiment reruns writing into `results/`.
- **No** documentation syncs (defer until after Batch 1/2 settle so comments match code).
- **No** observer design/implementation, 12-dimension changes, or RASS work.

---

## 4. Required Regression Tests (Batch 1 Verification)

Add a focused new test file (e.g., `tests/test_directive_006_batch1.py`) plus run the existing non-writing test suite (`41` tests):

1. **`test_custom_times_includes_event_boundaries` (B1.1):**
   - Coarse `custom_times=[0, 2, 5, 10]` with `[2.1, 2.9]` and `[8, 15]` hits exact boundaries (`accepted > 0`, matches `custom_times=None` within method tolerance).
   - `P7_IRREGULAR_TIMING` with `custom_times=p7.sample_times` hits **all `5/5`** events (no zero-hit `ev0`) and matches `custom_times + event bounds` exactly.
2. **`test_baseline_dwell_no_double_advance_across_solvers` (B1.2):**
   - `run_simulation(dw0=25.0, dt=4.0, end_dw=29.0 < 30.0)` keeps `B[0] == 0.2` identically across `EULER`, `RK4`, `RK45`, `EXACT`.
   - Direct `integrate_step` at `base_dwell=26.0, dt=4.0` and `29.999, dt=1.0` matches exact step-constant dwell gate across all 4 solvers.
   - Multi-step `dt=1.0` `B1` (`T=60`, trusted `[0,30]`) no longer causes `RK4` alone to drift `B` early relative to `RK45`.
3. **`test_exact_fallback_logs_note` (B1.3):**
   - Both `PrimaryConfig(beta_coupling[0,1]=0.05)` and `Arch C mode=1, EscalationConfig(mode1_coupling[0,1]=0.05)` append a fallback note to `diag.notes`.
4. **`test_negative_dt_rejected_and_zero_dt_noop` (B1.4):**
   - `dt = -1.0` / `-5.0` raises `ValueError`; `dt = 0.0` returns unchanged state without error.
5. **`test_non_finite_u_increments_counter_all_solvers` (B1.4):**
   - `u = NaN` and `u = Inf` raise `FloatingPointError` and set `diag.non_finite_events == 1` across **all 4 solvers** (`EULER`, `RK4`, `RK45`, `EXACT`).
6. **`test_clip_diagnostics_include_B_and_P` (B1.4):**
   - Euler `B` overshoot (`B_raw=3.90`) increments `diag.clip_events == 1` and logs `B` bounds in `diag.notes`.
   - Euler `P` overshoot (`P_raw=-1.20`) increments `diag.clip_events == 1` and logs `P` bounds in `diag.notes`.
   - *(If **D7=A** approved: add `EXACT` `P` decay test at `alpha_down=0.05, dt=500` matching `0.9*exp(-25)` and `B` test matching `E - (E-B0)*exp(-dt/tau_B)` with `clips=0`.)*
   - *(If **D8=A** approved: add `B_next <= clamp_max` assertion on Euler `B` overshoot.)*
7. **Existing suite regression check:**
   - Run `pytest emo-ai-lab/tests -v -p no:cacheprovider -k "not test_counterexample_serialization_on_negative_controls"` inside `/tmp/d005_venv` and record exact results. Verify no unintended file writes occur.

---

## 5. Dependencies and Risks

### Execution Order
1. **External frozen backup + SHA-256 verification** (mandatory gate before edits).
2. **Batch 1 corrections** (`B1.1–B1.4`; optionally include `D7=A` / `D8=A` if approved up front).
3. **Batch 1 regression tests + existing suite verification** (run in `/tmp/d005_venv`).
4. **Decision-gated Batch 2** (after owner answers **D1–D6**, plus `D7`/`D8` if deferred) + **reproducibility metadata** (`SimulationResult`, D002/D003 writers, `G9`).
5. **Revalidation reruns** (isolated output path: `P7_IRREGULAR_TIMING`, `SC11`, `SC12`, `timestep_analysis`, `feedback_stability`, `architecture_comparison`).
6. **Documentation sync** (`README.md`, `SPECIFICATION_AUDIT.md`, Dec 18, 2026 resolution record).
7. **Observer interface design** — strictly separate future directive.

### Key Risks
- **Lack of `.git` rollback:** Skipping the external backup makes reverting edits error-prone.
- **Subtle test expectations:** Existing tests could assert legacy behavior (e.g., `dt < 0` no-op or `EXACT` fallback `notes == []`); check failures carefully rather than weakening assertions.
- **`P7` & `GATED_SLOW_EMA` output shifts:** Fixing `001a` changes `P7` trajectories (`ΔE ≈ 0.38`) and collinearity counts — expected bug fix, not regression. Fixing `002a` shifts `RK4` baseline drift onset by `~1` step (`~1e-4` in `feedback_stability`).
- **Scope creep:** Mixing policy decisions (**D2–D6**), metadata refactors, or observer stubs into Batch 1 would obscure root-cause verification.
- **Note deduplication for `B1.3`:** On repeated coupled steps under `EXACT`, append the fallback note **once per `IntegrationDiagnostics` instance** (matching comment `"log note once"`) to avoid unbounded `notes` growth in long runs.

---

## 6. Exact Files Likely to Require Modification

### Batch 1 (minimal scope — only after approval)
- `src/emo_ai/simulation.py` — `build_time_grid()` (`B1.1`) and `run_simulation()` dwell argument / ordering (`B1.2`)
- `src/emo_ai/integration.py` — `EXACT` fallback note (`B1.3`), `dt < 0` check, finite `u` check, `B_next` clip detection, `B`/`P` diagnostic note text (`B1.4`; plus `EXACT` exponential update only if **D7=A**, `clamp_*` clip only if **D8=A**)
- `tests/test_directive_006_batch1.py` *(new file)* — regression tests for `B1.1–B1.4`

### NOT in Batch 1 (deferred to later approved batches)
- **Decision-gated engine edits (Batch 2):** `src/emo_ai/provenance.py` (**D5**), `src/emo_ai/baselines.py` (**D2**, **D8**), `src/emo_ai/escalation.py` (**D6**), `src/emo_ai/state.py` (**D2**, **D3**)
- **Reproducibility metadata (`G9`):** `src/emo_ai/simulation.py` (`SimulationResult`), `experiments/feedback_stability.py`, `experiments/identifiability_analysis.py`, `experiments/d003_exp_a_initial_conditions.py`, `experiments/d003_exp_b_stability_surface.py`, `experiments/d003_exp_c_protocol_opt.py`, `experiments/d003_exp_d_identifiability_levels.py`
- **Revalidation reruns (into isolated new output paths only):** `experiments/identifiability_analysis.py` (`P7`), `experiments/d003_exp_c_protocol_opt.py` (`P7`), `experiments/scenarios.py` (`SC11`, `SC12`), `experiments/timestep_analysis.py`, `experiments/feedback_stability.py`, `experiments/architecture_comparison.py`
- **Documentation sync (`G2`):** `README.md`, `SPECIFICATION_AUDIT.md`, `MATHEMATICAL_SPECIFICATION.md`
- **Never modified in Batch 1/2:** Historical `results/**` artifacts; observer modules (none exist).

---

*Read-only planning complete. Zero repository files were modified (`76/76` original SHA-256 hashes verified unchanged). Awaiting your explicit approval on Batch 1 (and optionally **D7** / **D8**) before making any changes.*
