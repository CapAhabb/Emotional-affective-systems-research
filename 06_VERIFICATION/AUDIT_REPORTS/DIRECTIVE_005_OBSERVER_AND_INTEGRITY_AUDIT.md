# Emo-AI — Directive 005: Observer Architecture & Simulation Integrity Verification

**Audit Type:** Repository-wide, read-only verification audit  
**Modifications to `emo-ai-lab/`:** None (zero source, equation, config, test, or result files modified)  
**Repository Root:** `/app/applet/emo-ai-lab`  
**Repository Revision:** No `.git` directory in `emo-ai-lab/` or workspace root (`git_commit = "no_git_repo"`)  
**Engine SHA-256 (16-char prefix, `get_reproducibility_metadata()`):** `8b0a88a388d7ae29`  
**Spec Version:** `0.1-audit-aligned`  
**Environment:** Python `3.11.2`, `numpy==2.4.6`, `scipy==1.17.1`, `hypothesis==6.177.1`, `pytest==8.4.2`, `SALib==1.6.0`, `PyYAML==6.0.5`, `matplotlib==3.11.2` (installed into isolated `/tmp/d005_venv` from `emo-ai-lab/requirements.lock.txt`)

---

## 1. Executive Summary

1. **Observer Architecture (Part I):** The intuitive observer / perception / appraisal pathway **is not implemented** in `emo-ai-lab/`. There is no perception module, pattern-recognition stage, intuitive appraisal generator, suggestion/interpretation layer, reasoning engine, memory store, decision gate, or outcome-tracking/calibration loop. The codebase implements only the **downstream affective state dynamics engine** (`E, B, P, m`) plus a binary/multiplicative provenance gate (`evaluate_provenance_gate()`) that receives already-quantified 6-vector `ObservationEvent.raw_appraisal` values injected directly by callers/experiments. Three upstream specification documents referenced in `SPECIFICATION_AUDIT.md:4–6` (`Emo_AI_Master_Detail_Specification_Michael_E_Anderson_AIL.pdf`, `docs/Emo_AI_Theoretical_Architecture_Notes.md`, and `docs/Emo_AI_Computational_Embodiment_and_Dynamical_Correspondence.md`) are **not present in the repository**.
2. **Six-Coordinate vs. Twelve-Channel Discrepancy:** The prompt requests preserving both the six-coordinate `B1` architecture and twelve independent directional channels. In code, only **six** independent directional coordinates (`+X, -X, +Y, -Y, +Z, -Z` in `[0, 1]^6`) and **six** baselines (`B in [0, 1]^6`) exist (`src/emo_ai/state.py:10–12, 38–39`). `SPECIFICATION_AUDIT.md:51–55` (`CONFLICT-01`) explicitly records this unresolved conflict between the external PDF (6 coordinates) and external Theoretical Architecture Notes (12 directional activations `[A1+, A1-, ..., A6+, A6-]`), noting Directive 001 locked the implementation to 6 coordinates.
3. **Directive 004 Verification (Part II):** All **10** audit areas from Directive 004 were independently inspected and tested via read-only inline Python scripts (`PYTHONDONTWRITEBYTECODE=1`). **Every core risk identified in Directive 004 is Confirmed**, and verification uncovered **two additional high-value defects**:
   - **New Finding A (`integration.py:109–115`):** `IntegrationMethod.EXACT` comments `"Exact exponential update for B & P holding E_mid fixed"`, but actually performs **explicit midpoint Euler** (`P_next = P + dt * dP_mid`, `B_next = B + dt * dB_mid`). At `dt=500`, `P=0.9` with zero input **freezes at `0.900000`** instead of decaying to `0.006064`, with `clip_events=0`.
   - **New Finding B (`experiments/excitation_protocols.py:126–146` + `simulation.py:121–124`):** In `P7_IRREGULAR_TIMING`, `custom_times` drops all 5 exact event boundaries and **completely skips Event #1 `[2.0, 6.968] @ 0.72` (0 midpoint hits)**, producing `max |E_custom - E_dt1_bounds| = 0.297991`. That artificially produced the celebrated `"0 collinear pairs (max|r|=0.755)"` result for `P7` on `ORIGINAL`; with event boundaries included, `P7` actually has **2 collinear pairs** on `ORIGINAL` (`(alpha_up, theta_rel) r=0.9309`, `(lambda_0, kappa_0) r=0.8968`) and **3 collinear pairs** on `BOUNDED_HILL`.
4. **Impact on Prior Key Findings:** Neither **`Opt4 = [P1, P4, P5, P6]`** nor **`ZeroOracle_Eopt4 = [P2, P4, P8, P10]`** contains `P7`, and all Directive 002/003 identifiability runs use `BaselinePolicy.FROZEN` with `IntegrationMethod.RK4` and `dt=1.0`, so their core comparative conclusions are **not invalidated** by the `P7 custom_times`, RK4 double-dwell, or `EXACT` midpoint-Euler defects. However, **`P7` standalone metrics, subsets containing `P7`, `SC11`, and any `EXACT`/`GATED_SLOW_EMA`/`Architecture C` experiment claims** require qualification or re-verification after fixes.
5. **Test Execution (Part III):** Executed `pytest` in read-only mode (deselecting only the 1 file-writing counterexample test): **`41 passed, 1 deselected in 131.15s`**. None of the Directive 004/005 defects are caught by the existing test suite.

---

## 2. Part I — Observer Architecture Map

### 2.1 Repository-Wide Search Summary

Searched `src/`, `experiments/`, `tests/`, `configs/`, and all `*.md` files for observer/cognitive-layer concepts (`observ`, `percept`, `perceiv`, `apprais`, `intuiti`, `gut`, `suggest`, `interpret`, `impress`, `cue`, `pattern`, `reason`, `memory`, `decid`, `decision`, `outcome`, `calibrat`, `corroborat`, `confidence`, `uncertain`, `belief`, `salience`, `attent`, `self_appraisal`, `subject_report`, `synthetic`, `external_observed`, `model_generated`, `evidence_type`, `significance`, `event_id`).

**Result:** No module, class, function, config key, or test implements an intuitive observer, perception front-end, pattern recognizer, intuitive appraisal generator, reasoning module, memory subsystem, decision-maker, or calibration/outcome feedback loop. The only matches are:
- **`ObservationEvent` (`src/emo_ai/provenance.py:36–58`)** — a passive dataclass holding pre-scored `raw_appraisal` vectors and provenance metadata.
- **`EvidenceType.SELF_APPRAISAL` (`src/emo_ai/provenance.py:23`)** — an enum label never inspected by `evaluate_provenance_gate()`.
- **`SPECIFICATION_AUDIT.md:21, 23, 44`** — conceptual mentions of `ED-06` (model interpretations `R(t)` cannot self-promote into `X(t+1)`), `ED-08` (observer-window metadata), and a conceptual `memory_eligibility` formula (all referencing external docs absent from this repository).
- **`MATHEMATICAL_SPECIFICATION.md:61`**, **`EXPERIMENT_REPORT.md:212`** — prose mentions of `"self-interpretation"` and `"observer-derived 6-coordinate semantics"`.
- **`rejection_reason` / `reasons` / `observe_P` / `obs_sigma`** — unrelated string fields or experiment-harness variables for synthetic parameter-recovery scripts.

### 2.2 Functional Layer Separation & Actual Data Flow

| Conceptual Layer (Directive 005) | Present in Repo? | Actual Component / Location | Actual Behavior & Data Flow |
| :--- | :---: | :--- | :--- |
| **Inputs & Available Cues** | **No** | External caller constructs `ObservationEvent` (`provenance.py:36–58`) | Receives already-quantified `raw_appraisal: tuple[float, ...]` (length 6, in `[0,1]^6`), `t_start`, `t_end`, `source_type`, `evidence_type`, `quality`, `confidence`, `uncertainty`, `corroborated`, `significance`, `event_id`. No raw text, signals, or cue streams exist. |
| **Perception & Pattern Recognition** | **No** | — | Absent. No feature extraction, cue parsing, temporal pattern detection, or multi-window observer aggregator (`ED-08` is documentation-only). |
| **Intuitive Appraisal ("gut feeling")** | **No** | — | Absent. `raw_appraisal` is supplied directly by test/experiment scripts; no module computes an initial impression or candidate interpretation. |
| **Suggestions & Interpretations** | **No** | — | Absent. No proposal object, alternative hypothesis list, or non-authoritative suggestion channel exists. |
| **Confidence & Uncertainty** | **Partial (metadata only)** | `ObservationEvent.{quality, confidence, uncertainty, significance}` (`provenance.py:44–48`); `evaluate_provenance_gate()` (`provenance.py:100–112`) | Scalar inputs in `[0, 1]` are **caller-supplied**, never estimated or updated. Used only as static threshold gates (`q>=0.25, c>=0.25, u<=0.85` for primary/esc; `q>=0.5, c>=0.5` for baseline) and multiplicative weight `q * c * (1 - u)` under `STRICT_CORROBORATED`. `significance` is validated in `[0, 1]` and **never read anywhere**. |
| **Routing into Reasoning & Evidence Evaluation** | **Partial (gate only, no reasoning)** | `evaluate_provenance_gate()` (`provenance.py:70–127`), called in `run_simulation()` (`simulation.py:194`) | Applies a single rule blocking `MODEL_GENERATED` when `not corroborated`, plus threshold checks. No reasoning layer reviews, refines, accepts, or rejects suggestions. |
| **Direct Alteration of Affective State / Baseline** | **N/A (no observer layer); Direct via event gate** | `simulation.py:194–215` -> `integrate_step()` (`integration.py:66–181`) | There is no observer suggestion pathway. Accepted `ObservationEvent`s flow directly into `u_step` (`dE/dt`), `perm_esc` (`dP/dt`), and `perm_base` (`dB/dt`). Under `UNFILTERED_CONTROL`, even uncorroborated `MODEL_GENERATED` events drive `E`, `P`, and `B` directly (`provenance.py:80–88`). |
| **Subject Affect State** | **Yes** | `EmoState` (`state.py:35–96`), `primary_dynamics.py`, `escalation.py`, `baselines.py` | 6-coordinate `E(t) in [0,1]^6`, 6-coordinate `B(t) in [0,1]^6`, escalation `P(t)` (`1D` in `A/B1/C`, `3D` in `B2`, `6D` in `B3`), discrete `mode in {0,1}` (used only in `C`). |
| **Reasoning** | **No** | — | Absent. |
| **Memory** | **No** | — | Absent. `memory_eligibility` appears only as an unimplemented conceptual equation in `SPECIFICATION_AUDIT.md:44`. `SimulationResult.snapshots` / `*_hist` are output logs, not cognitive memory fed back into simulation. |
| **Decision-Making** | **No** | — | Absent. No action selection, policy choice, or commitment stage exists. |
| **Feedback, Calibration & Outcome Tracking** | **No (runtime)** | Offline only: `experiments/*` (`least_squares` parameter fitting) | No runtime prediction-vs-outcome comparison, observer calibration, or confidence updating exists. `experiments/d003_exp_*.py` and `identifiability_analysis.py` perform offline synthetic ODE parameter fitting only. |
| **Persistent vs. Transient State** | **N/A (no observer)** | `EmoState` (`state.py:35–47`) | Only subject dynamical state (`E, B, P, mode, dwell_on_time, dwell_off_time, baseline_dwell_time, epoch, sequence`) persists across steps. Provenance decisions (`ProvenanceDecision`) are transient per `(step, event)` and discarded after updating `u_step`, `perm_esc`, `perm_base`, and scalar `accepted_count`/`rejected_count`. |

### 2.3 Actual Runtime Data-Flow Diagram

```text
[Caller / Experiment Script]
   └─ Constructs pre-scored ObservationEvent(raw_appraisal[6], source_type, evidence_type, quality, confidence, uncertainty, corroborated)
        │  (NO perception, NO pattern recognition, NO intuitive appraisal, NO reasoning, NO memory, NO decision layer)
        ▼
[simulation.py:188-201] Midpoint filter (ev.t_start <= t_mid <= ev.t_end and ev.t_end > ev.t_start)
        │
        ▼
[provenance.py:70-127] evaluate_provenance_gate(ev, policy)
        ├─ Blocks ONLY: (MODEL_GENERATED and not corroborated) OR (q<0.25 or c<0.25 or u>0.85)
        ├─ Ignores: evidence_type, significance, event_id
        └─ Returns: ProvenanceDecision (transient; discarded after step)
        │
        ▼  (OR-aggregated perm_esc / perm_base; unclipped sum u_step)
[simulation.py:204-224]
        ├─ Global baseline_dwell_time update (np.any(|E-B| >= min_displacement))
        ├─ integrate_step(E, B, P, step_dt, u_step, mode, perm_esc, perm_base, new_base_dwell, ...)
        │     ├─ primary_dynamics.py -> dE/dt (or exact_primary_step)
        │     ├─ baselines.py        -> dB/dt (independent of P; shares global dwell)
        │     └─ escalation.py       -> dP/dt (uses R_pos & u_step when perm_esc=True)
        └─ (Arch C only, AFTER integration) update_hybrid_mode(P_next[0], ...)
        │
        ▼
[state.py:35-121] New immutable EmoState + AffectSnapshot (output log only; no observer feedback)
```

---

## 3. Part II — Directive 004 Verification Matrix

All checks were reproduced read-only using:
```bash
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/app/applet/emo-ai-lab:/app/applet/emo-ai-lab/src /tmp/d005_venv/bin/python - <<'PY' ... PY
```

| # | Area | Source Location | Status | Observed Reproduction Evidence (Exact Output) |
| :--- | :--- | :--- | :---: | :--- |
| 1 | **Protocol-state `P_init` shape handling & silent resets/broadcasts** | `simulation.py:145–151, 158` | **Confirmed** | • `B2 P=[0.7, 0.4, 0.2] -> B1`: `P_hist[0] = [0.]` (silently zeroed)<br>• `B3 P=[0.9..0.4] -> B2`: `P_hist[0] = [0. 0. 0.]` (silently zeroed)<br>• `B1 P=[0.65] -> B2`: `P_hist[0] = [0.65 0.65 0.65]` (silently broadcast)<br>• `B1 P=[0.65] -> A`: `P_hist[0] = [0.65]`, `final P = [0.65]` (retained though `A` ignores `P`)<br>• `C mode=1 -> B1`: `mode_hist[0] = 0` (silently reset) |
| 2 | **Custom time-grid event boundaries** | `simulation.py:121–124, 188–193` | **Confirmed** | • Synthetic `[2.0, 4.0] @ 1.0` with `custom_times=[0, 1, 5, 10]`: `max E_+X = 0.615912, max P = 0.073689, accepted=1` vs. with bounds `max E_+X = 0.457233, max P = 0.031381, accepted=2` (duration stretched by midpoint rule!).<br>• **`P7_IRREGULAR_TIMING`:** `5/5` events missing exact bounds; Event #1 `(2.0, 6.97)` gets **0 midpoint hits**; `max |E_custom - E_dt1_bounds| = 0.297991`.<br>• Zero-duration `[2.0, 2.0] @ 1.0`: `max E_+X = 0.2, accepted=0, rejected=0` (silently dropped by `ev.t_end > ev.t_start`). |
| 3 | **Event sampling, overlapping impulses & permission aggregation** | `simulation.py:188–201` | **Confirmed** | • Overlapping `2 x 0.9` trusted + `1` uncorroborated `MODEL_GENERATED` over `[0, 5]`, `dt=1.0`: `snap[1].effective_impulse[0] = 1.8` (unclipped sum `> 1.0`), `accepted_count = 10` (2 events × 5 steps), `rejected_count = 5` (1 event × 5 steps) — counts are per-(event, step), not unique events.<br>• OR-gate: `E_+X=0.9` + tiny `-Z=0.01` trusted event → `P_next = 0.032411` vs. no-event `P_next = 0.000000` (any single accepted event authorizes `R_pos`-driven escalation on *all* coordinates in `B1/C`).<br>• Touching events `[0, 1]` and `[1, 2]`: midpoint sampling yields clean `u_step[1] = 0.5, u_step[2] = 0.5` when exact boundary `1.0` is in the grid. |
| 4 | **Provenance & `evidence_type` handling** | `provenance.py:13–25, 48–49, 70–127` | **Confirmed** | • `SUBJECT_REPORTED + SELF_APPRAISAL + corroborated=False`: `prim=True, esc=True, base=False, u0=0.6480`.<br>• `MODEL_GENERATED + SYNTHETIC + corroborated=True`: `prim=True, esc=True, base=False, u0=0.6480`.<br>• `EXTERNAL_OBSERVED + SYNTHETIC + corroborated=False`: `prim=True, esc=True, base=False, u0=0.6480`.<br>• `EXTERNAL_OBSERVED + SYNTHETIC + corroborated=True`: `prim=True, esc=True, base=True, u0=0.6480`.<br>• `permitted_for_primary` and `permitted_for_escalation` are always identical (`lines 83–84, 93–94, 102–103, 122–123`). `evidence_type` and `significance` are never checked. |
| 5 | **Baseline dwell advancement through integration stages** | `simulation.py:204–208`; `integration.py:133, 138, 143, 156` | **Confirmed** | Starting from `baseline_dwell_time = 25.0`, `step_dt = 4.0`, `min_dwell_time = 30.0` (so `new_base_dwell = 29.0 < 30.0` at end of step):<br>• `EULER`: `B_+X_next = 0.2000000000` (`moved=False`)<br>• `EXACT`: `B_+X_next = 0.2000000000` (`moved=False`)<br>• **`RK4`: `B_+X_next = 0.2029510356` (`moved=True`)**<br>• **`RK45`: `B_+X_next = 0.2026438070` (`moved=True`)**<br>Outer loop adds `step_dt`, then `RK4`/`RK45` add `0.5*dt`/`dt`/`t_local` **a second time** (`29 + 2 = 31 >= 30`, `29 + 4 = 33 >= 30`). |
| 6 | **Coordinate-specific vs. global dwell eligibility (and gap resets)** | `simulation.py:204–208`; `baselines.py:56–66` | **Confirmed** | • Cross-coordinate dwell inheritance: `+X` dwelled `35s`, `+Z` just shifted to `0.4` (`disp=0.2 >= 0.10`) → **`dB_+Z = 0.0003248686`** immediately (without `+Z` dwelling `30s`).<br>• Gap reset: `E_+X=0.8, B_+X=0.2`, `baseline_dwell_time=50.0`, 1 step with no events (`perm_base=False`) → `baseline_dwell_time = 0.0` (hard reset despite `|E-B| = 0.6`). |
| 7 | **Hybrid mode transition timing (`Arch C`)** | `simulation.py:210–224`; `escalation.py:225–251` | **Confirmed** | • Starting at `P(0)=0.90 >= theta_crit=0.85, mode=0 (dt=1.0)`: step `[0, 1]` integrates with `mode=0`; snapshot switches to `mode=1, epoch=1` only at `t=1.0`.<br>• Dynamic crossing (`P(0)=0.848, u=1.0`): `dt=1.0` switches at `t=1.00` (`E_+X(t=1)=0.863567, E_+X(t=3)=0.953584`); `dt=0.1` switches at `t=0.90` (`E_+X(t=1)=0.866580, E_+X(t=3)=0.954526`). Note: `update_hybrid_mode` is discrete at step end; lag scales with `step_dt`. |
| 8 | **`EXACT`/Split semantics & integration fallback** | `integration.py:90–116` | **Confirmed (Expanded)** | • `EXACT` with `beta_coupling != 0` falls back to `RK4` with **`diag.notes == []`** (contradicts comment `"log note once"` on line 103).<br>• **New Defect:** Comment on line 109 says `"Exact exponential update for B & P holding E_mid fixed"`, but lines 114–115 execute explicit midpoint Euler (`P + dt * dP_mid`, `B + dt * dB_mid`). At `u=0, P=0.9, alpha_down=0.01`:<br>  – `dt=150`: `P_next = 0.562500` (true `0.9 * e^-1.5 = 0.200817`), `clip_events = 0`<br>  – `dt=500`: **`P_next = 0.900000`** (true `0.9 * e^-5.0 = 0.006064`), `clip_events = 0` (decay **completely stalls** because `P_mid` clips to `0.0`!). |
| 9 | **Clipping diagnostics & non-finite values** | `integration.py:171–181`; `baselines.py:72–76` | **Confirmed (Expanded)** | • `EULER` `B_next` overshoot (`B=0.85, E=1.0, tau_B=0.5, dt=10, clamp_max=0.95`, raw `B_next=3.85`): **clipped to `1.0` (exceeding `clamp_max=0.95`!) with `clip_events = 0, notes = []`**.<br>• `EULER` `P_next` overshoot (`P=0.5, alpha_down=0.01, dt=500`, raw `P_next=-2.0`): `clip_events = 1`, note reports only `max_E=0.200000, min_E=0.200000` (omits `P`).<br>• `NaN` input `u`: raised `ValueError: E contains NaN or Inf` inside `validate_vector6` **before** line 172, leaving **`diag.non_finite_events = 0`**. |
| 10 | **Continuation behavior & reproducibility metadata** | `simulation.py:51–85, 153–164, 248–258` | **Confirmed** | • `r1.final_state`: `t=5.0, epoch=4, seq=5, mode=1, base_dwell=4.0`. Passing `r1.final_state` to `r2`: `r2.snapshots[0]` has **`t=0.0, seq=0` (reset)** while keeping **`epoch=4, mode=1`**, and `base_dwell` reset to `0.0` on step 1 without events.<br>• `SimulationResult` omits `cfg`, `seed`, `events`, `custom_times`, and `get_reproducibility_metadata()`.<br>• `get_reproducibility_metadata()` returns `git_commit='no_git_repo'`, `engine_sha256='8b0a88a388d7ae29'`. |

---

## 4. Experiment-Validity Assessment

| Experiment / Report Claim | Uses Affected Pathway? | Validity Status | Quantitative Impact / Justification |
| :--- | :--- | :---: | :--- |
| **Directive 003 — `Opt4` (`[P1, P4, P5, P6]`) & `ZeroOracle_Eopt4` (`[P2, P4, P8, P10]`)** | `RK4`, `dt=1.0`, `BaselinePolicy.FROZEN`, `custom_times=None`, `B1`, non-overlapping single-axis events | **Unaffected** | Does not invoke `P7`, `custom_times`, `GATED_SLOW_EMA`, `EXACT`, `beta_coupling`, or `ArchitectureType.C`. |
| **Directive 002 — `P7_IRREGULAR_TIMING` & subsets containing `P7`** (`EXCITATION_PROTOCOL_DESIGN.md:37, 42, 54–58, 66–70`; `EXPERIMENT_REPORT_002.md:19`) | **`custom_times=p7.sample_times`** | **Invalidated / Must Re-run** | Event #1 `[2.0, 6.968] @ 0.72` received **0 midpoint hits**; `max |E_custom - E_dt1_bounds| = 0.297991`. Verified impact:<br>• `ORIGINAL P7`: `cond` `268.29 -> 293.98`, `collinear_pairs` **`0 -> 2`** (`(lambda_0, kappa_0) r=0.8968`, `(alpha_up, theta_rel) r=0.9309`), `d_opt` `-37.35 -> -35.11`.<br>• `BOUNDED_HILL P7`: `cond` `366.11 -> 367.24`, `collinear_pairs` **`1 -> 3`** (`+ (lambda_0, delta_kappa_max) r=-0.8566`, `(alpha_up, theta_rel) r=0.9018`), `d_opt` `-40.83 -> -40.00`. |
| **Directive 001 — `SC11_IRREGULAR_INTERVALS`** (`EXPERIMENT_REPORT.md:69`) | **`custom_times`** (`[0..400]`), `RK45` | **Partially Affected (Qualified)** | `accepted_custom = 1` vs. `accepted_with_bounds = 5`; `max |E_custom - E_bounds| = 0.008280`. `E_+X` at `t=15.0` happens to agree (`0.842558`) because `[10.0, 15.0]` are both in `custom_times`, though midpoint interval count differs. |
| **Directive 001 — `SC12_LONG_DURATION`** (`EXPERIMENT_REPORT.md:70`) | **`EXACT`**, `dt=1.0`, `BOUNDED_ANCHOR` | **Low Impact (Needs `dt` Check)** | At `dt=1.0` with slow `tau_B=600, alpha_down=0.005`, midpoint Euler in `EXACT` tracks closely (`clip_events=0, final_B=0.246891`), **but** does not test true exponential `B`/`P` updates or large `dt`. |
| **Directive 001 — `timestep_analysis.py` (`EXACT` row)** (`EXPERIMENT_REPORT.md:106–123`) | **`EXACT`** (`dt=1.0, 0.1, 0.01`), `B1`, `GATED_SLOW_EMA` | **Qualified** | Reported errors reflect **exact `E` + midpoint-Euler `B, P`**, not exact exponential `B, P`; would break catastrophically at large `dt` (`dt >= 100s`). |
| **Directive 001 — `architecture_comparison.py`** | Default `GATED_SLOW_EMA`, `dt=2.0`, `RK4`, `Arch C` | **Qualified** | Checked on seed `101`: `max|B-0.2| = 0.00000000` (pulses are `5–18s < 30s` dwell so baseline didn't trigger), **but** `Arch C` mode switches incur 1-step (`2.0s`) post-integration lag. |
| **Directive 002 — `feedback_stability.py` (`GATED_SLOW_EMA` comparison)** | `GATED_SLOW_EMA`, `dt=1.0`, `RK4` | **Qualified** | `RK4` double-dwells by up to `+1.0s` (`dt=1.0`) when crossing `min_dwell_time=30.0s`; minimal magnitude (`~1/600` scale) on `300s` run (`prolonged_max_E = 0.95445` vs. `FROZEN` `0.93220`), yet not strictly consistent with `EULER`/`EXACT`. |

*(Note: `test_directive_002.py` and `test_directive_003.py` passed, confirming reproducibility of existing code outputs, NOT absence of the `P7` bug.)*

---

## 5. Defects vs. Design Decisions vs. Observability Gaps

| Category | Items |
| :--- | :--- |
| **Clear Implementation Defects (Bugs)** | 1. `build_time_grid` omits `ev.t_start`/`ev.t_end` when `custom_times` is provided (`simulation.py:121–124`).<br>2. `baseline_dwell_time` double-advances inside `RK4` and `RK45` substeps (`simulation.py:206` + `integration.py:133, 138, 143, 156`).<br>3. `EXACT` implements midpoint Euler for `B`/`P` instead of exponential update, stalling `P` decay to zero at large `dt` (`integration.py:109–115`).<br>4. `EXACT -> RK4` fallback on `beta_eff != 0` fails to append to `diag.notes` despite comment (`integration.py:102–107`).<br>5. `diag.clip_events` omits `B_next`, allows single-step `B_next` to clip to `1.0` above `clamp_max=0.95`, and omits `P` values from note text (`integration.py:177–179`).<br>6. `validate_vector6` raises `ValueError` on `NaN` `u` before `diag.non_finite_events` increments (`integration.py:171–174`).<br>7. Silent `P_init` zeroing/broadcasting and `mode` resetting on mismatched `EmoState` vs. `ArchitectureType` (`simulation.py:146–151, 158`). |
| **Intentional Design Decisions (Needs Explicit Verification/Sign-Off)** | 1. Six canonical coordinates (`[+X,-X,+Y,-Y,+Z,-Z]`) rather than twelve channels (`CONFLICT-01`).<br>2. `STRICT_CORROBORATED` multiplicative attenuation `q * c * (1 - u)` and thresholds (`0.25/0.25/0.85` and `0.5/0.5`).<br>3. Midpoint rule for piecewise-constant event evaluation (once event boundaries are always in the grid).<br>4. `Arch C` post-step discrete hybrid switching (versus event-detected mid-step switching).<br>5. Continuation resets `t=0.0, sequence=0` if treated as an independent episode, OR should preserve continuous clocks if treated as resume. |
| **Observability & Specification Gaps** | 1. Missing intuitive observer / perception / appraisal / reasoning / memory / decision architecture (Part I).<br>2. Unused `ObservationEvent.evidence_type`, `significance`, and `event_id`.<br>3. `SimulationResult` omits config, seed, event list, `custom_times`, and reproducibility metadata.<br>4. `accepted_evidence_count` / `rejected_uncorroborated_count` report per-step-event evaluations rather than distinct event IDs.<br>5. No `.git` history in repository (`git_commit = "no_git_repo"`).<br>6. External source documents cited in `SPECIFICATION_AUDIT.md` are absent from the workspace. |

---

## 6. Dependency Order for Corrections (Proposal Only — Do Not Execute Yet)

1. **Time-Grid & Event Semantics (`simulation.py:121–133, 188–201`)** — Must come first so all downstream experiments (`P7`, `SC11`, irregular intervals) evaluate the actual stimulus schedule before re-benchmarking.
2. **State Validation & Continuation Contract (`simulation.py:145–164`)** — Decide strict errors vs. explicit conversion helpers for `P_init`/`mode` mismatches and continuation clocks (`t`, `sequence`, `epoch`).
3. **Baseline Dwell Semantics (`simulation.py:204–208`, `baselines.py:56–66`, `integration.py:133,138,143,156`)** — Fix double-advancement first; settle per-coordinate vs. global dwell and gap-reset behavior before any `GATED_SLOW_EMA` comparisons.
4. **Integrator Correctness & Diagnostics (`integration.py:102–116, 171–181`)** — Fix `EXACT` exponential update (or rename accurately), log `EXACT -> RK4` fallback, check `B_next` clipping (and `clamp_min/clamp_max`), log `P` & `B` in notes, and catch non-finite `u`/`dE`/`dB`/`dP` in `diag.non_finite_events`.
5. **Provenance & Evidence-Type Policy (`provenance.py:70–127`, `simulation.py:190–201`)** — Align `SUBJECT_REPORTED`, `SELF_APPRAISAL`, `SYNTHETIC`, corroborated `MODEL_GENERATED`, `significance`, and OR-gate / `perm_esc` behavior with project-owner specification.
6. **Hybrid Mode Transition Semantics (`simulation.py:210–224`)** — Decide step-end update vs. pre-step / event-detected switching (including `P(0) >= theta_crit` on step 0).
7. **Re-run Affected Analyses (`P7`, subsets containing `P7`, `SC11`, `SC12`, `timestep_analysis`, `feedback_stability` `GATED_SLOW_EMA`)** and attach full reproducibility metadata to `SimulationResult`.
8. **Design (Separate Directive) the Intuitive Observer Layer** strictly outside `primary_dynamics.py` / `baselines.py` / `escalation.py` once the simulation core is hardened.

---

## 7. Proposed Isolated Test & Correction Sequence

Each fix should be paired with an isolated regression test (written in a new `tests/test_directive_005_integrity.py` without altering reference tests):

1. **Patch A (`build_time_grid`):** Always merge `ev.t_start`/`ev.t_end` when `custom_times` is provided; add policy flag or warning for zero-duration events (`t_start == t_end`). *Test:* Event `[2.0, 4.0]` with `custom_times=[0, 1, 5, 10]` hits exact boundaries; `P7` hits all `5/5` events.
2. **Patch B (`baseline_dwell_time`):** Pass `state.baseline_dwell_time` (not `new_base_dwell`) into `RK4`/`RK45` substeps so end-of-step dwell matches `EULER`/`EXACT`. *Test:* `start=25, dt=4, min_dwell=30` yields `B_next == 0.2` across all 4 methods.
3. **Patch C (`integration.py`):** Implement true analytical exponential updates for `B` and `P` inside `EXACT` (when frozen/linear), append `"EXACT fell back to RK4 (beta_eff != 0)"` once to `diag.notes`, include `B_next` (and `clamp_min`/`clamp_max`) in `diag.clip_events`, include `P`/`B` ranges in notes, and validate `u` / non-finite derivatives before `validate_vector6`. *Tests:* `EXACT dt=500` matches `0.9 * exp(-5)`; `beta_coupling != 0` logs note; `B_next` overshoot increments `clip_events`; `NaN` `u` increments `non_finite_events`.
4. **Patch D (`simulation.py` validation & metadata):** Raise `ValueError` on `P_init` shape mismatch (unless caller uses an explicit `adapt_state_for_architecture()` helper); add `continue_from=False` flag for preserving `t`/`sequence`; attach `SimulationConfig` + `get_reproducibility_metadata()` to `SimulationResult`.
5. **Patch E (Spec-gated only):** Only after owner sign-off, update `provenance.py` (`evidence_type`, `SUBJECT_REPORTED`, per-coord `perm_esc`), `baselines.py` (6-element `baseline_dwell_time`), `simulation.py` (pre-step `theta_crit` / event-detected `Arch C` switch, `u_step` cap vs. sum).
6. **Re-run & Report:** Re-run `pytest`, `identifiability_analysis.py` (`P7` + all subsets containing `P7`), `scenarios.py` (`SC11`, `SC12`), `timestep_analysis.py`, and `feedback_stability.py`.

---

## 8. Unresolved Decisions Requiring Project-Owner Input

1. **6 Coordinates vs. 12 Channels (`CONFLICT-01`):** Should `src/emo_ai/` remain at 6 directional coordinates `[+X, -X, +Y, -Y, +Z, -Z]`, or is a 12-channel layer (`[A1+, A1-, ..., A6+, A6-]`) intended in a separate module/revision?
2. **Intuitive Observer Contract:** Where should the intuitive observer sit (separate upstream package feeding candidate `ObservationEvent`s into a reasoning/review stage before `evaluate_provenance_gate()`)? Should its outputs be tagged `MODEL_GENERATED` (requiring corroboration) or a distinct `INTUITIVE_APPRAISAL` source type?
3. **Provenance & `evidence_type` Semantics:**
   - Should uncorroborated `SUBJECT_REPORTED` and `EXTERNAL_OBSERVED` + `SYNTHETIC` events still pass primary and escalation gates?
   - Should corroborated `MODEL_GENERATED` remain allowed for primary/escalation?
   - How should `EvidenceType` and `significance` participate in gating or weighting?
   - Should `perm_esc` remain coupled (`== perm_base`? no, currently `== perm_primary`) and OR-aggregated across events, or be scoped per-coordinate / per-event?
4. **Overlapping Impulse Aggregation:** Should simultaneous events sum unclipped (`u_step = 1.8`), clip to `[0, 1]`, or combine via probabilistic union (`1 - prod(1 - u_i)`)?
5. **Baseline Dwell Semantics:** Should dwell be tracked **per coordinate** (`shape (6,)`) or globally (`float`), and should brief unpermitted event gaps reset dwell to `0.0`, pause it, or decay it?
6. **`EXACT` Integration Definition:** Should `EXACT` use analytical exponential updates for `B` and `P` (fixing the comment/code mismatch), or be renamed `OPERATOR_SPLIT_MIDPOINT`?
7. **`P_init` & Continuation Semantics:** Should mismatched `(P, mode)` raise `ValueError` strictly, and should `run_simulation(prev.final_state, ...)` default to resetting `t`/`sequence` or continuing monotonically?
8. **Hybrid Mode Switching (`Arch C`):** If `P(0) >= theta_crit`, should mode flip to `1` immediately before integrating step `[0, dt]`, or only at step boundaries?

---

## 9. Part III — Test Coverage & Executed Verification

### 9.1 Exact Command & Result

```bash
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/app/applet/emo-ai-lab:/app/applet/emo-ai-lab/src \
  /tmp/d005_venv/bin/pytest emo-ai-lab/tests -v -p no:cacheprovider \
  -k "not test_counterexample_serialization_on_negative_controls"
```

- **Exit code:** `0`
- **Result:** **`41 passed, 1 deselected in 131.15s (0:02:11)`**
- **Reason for deselection:** `test_counterexample_serialization_on_negative_controls` writes JSON files into `emo-ai-lab/results/counterexamples/`, which was skipped to strictly preserve read-only audit integrity.
- **Repository revision:** `no_git_repo` (no `.git` folder present). `engine_sha256 = 8b0a88a388d7ae29`.

### 9.2 Existing Tests (42 Total) vs. Coverage of Directive 004/005 Findings

- `test_baselines.py` (3): `test_frozen_baseline_never_moves`, `test_baseline_requires_dwell_and_permission`, `test_baseline_respects_clamp_boundaries` *(unit-tests `compute_baseline_derivative` directly; bypasses `simulation.py` dwell loop & `RK4/RK45` substeps).*
- `test_configs_and_counterexamples.py` (2): `test_all_yaml_configs_load_and_simulate`, `test_counterexample_serialization_on_negative_controls` *(deselected for read-only audit).*
- `test_coordinates.py` (4): non-cancellation, boundary endpoints, corner gain asymmetry, Hypothesis boundedness.
- `test_directive_002.py` (7): bounded modulation laws, no runaway, post-input recovery, baseline independence, provenance rejection + convergence, `Opt4` recovery, Hypothesis stabilized invariants.
- `test_directive_003.py` (6): `hill_n` validation, Exp B Pareto region, Exp A misspecified/joint `P6`, Exp C `ZeroOracle_Eopt4`, Exp D rank deficiency vs. full local rank, YAML config parse.
- `test_escalation.py` (3): unsupported claims cannot escalate, `B2` isolation vs. `B1` spillover, `Arch C` hysteresis & recovery.
- `test_numerical_stability.py` (2): `RK4/Euler/Exact` convergence on `A` (`dt=0.1`), Euler large-`dt` `E` overshoot logging *(does not test `B` or `P` clipping).*
- `test_primary_dynamics.py` (3): no-input recovery, Hypothesis `exact_primary_step`, negative coupling at zero.
- `test_properties.py` (1): Hypothesis fuzz across architectures *(checks finite/bounded/determinism only; does not assert event-boundary inclusion, `B` dwell consistency across solvers, or `clip_events`).*
- `test_provenance.py` (2): uncorroborated `MODEL_GENERATED` blocked; low-conf/high-unc blocked.
- `test_state_integrity.py` (8): canonical `(6,)` shape, invalid vector rejection (6 parameterized), defensive copy/immutability.
- `test_stateful_sequences.py` (1): Hypothesis `RuleBasedStateMachine` on `B1` with `RK4`, `dt=0.5`.

### 9.3 Missing Tests (Directly Tied to Verified Findings)

1. **`build_time_grid` with `custom_times`:** Verify event `t_start`/`t_end` are preserved and short events strictly between custom samples are not skipped (regression test for `P7_IRREGULAR_TIMING` Event #1 drop).
2. **Zero-duration events `[t, t]`:** Explicit contract test (drop with warning vs. reject vs. impulse).
3. **Overlapping events & `u_step > 1.0`:** Verify impulse aggregation rule, mixed `(accepted + rejected)` OR-permission isolation, and unique-event vs. per-step-event counting.
4. **Provenance matrix:** Explicit tests for uncorroborated `SUBJECT_REPORTED`, corroborated `MODEL_GENERATED`, `EXTERNAL_OBSERVED` + `SYNTHETIC`, `EvidenceType` branches, and `significance`.
5. **Cross-solver `baseline_dwell_time` consistency:** Verify `EULER`, `EXACT`, `RK4`, and `RK45` agree when `baseline_dwell_time + step_dt < min_dwell_time` (no substep double-advancement).
6. **Per-coordinate vs. global dwell & gap resets:** Verify whether calm/newly shifted coordinate `+Z` can inherit `+X`'s dwell, and whether a 1-step unpermitted gap resets dwell to `0.0`.
7. **`Arch C` initial `P(0) >= theta_crit` and step-size sensitivity of mode switching.**
8. **`EXACT` large-`dt` decay of `P` and `B`:** Verify `EXACT` does not stall `P` decay (`dt=500`), and `beta_coupling != 0` logs its `RK4` fallback note.
9. **Clipping & non-finite diagnostics:** Verify `B_next` clipping (and exceeding `clamp_max`), `P_next` note content, and `NaN` input `u` incrementing `diag.non_finite_events`.
10. **`P_init` / `mode` mismatch handling and continuation runs:** Verify `B2 -> B1`, `B3 -> B2`, `B1 -> B2`, `B1 -> A`, `C mode=1 -> B1`, and `t`/`sequence`/`epoch` continuity.
11. **Observer-layer tests:** None exist because no observer layer exists.

---

*End of Directive 005 Read-Only Audit Report. Stopping as instructed; awaiting explicit authorization before making any changes to `emo-ai-lab/`.*
