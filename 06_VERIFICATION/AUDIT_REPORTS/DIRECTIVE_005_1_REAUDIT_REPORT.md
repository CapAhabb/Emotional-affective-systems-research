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
