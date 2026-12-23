# Emo-AI Mathematical Experiment Laboratory — Final Experiment Report

**Project:** Emo-AI (`Coding Directive 001`)  
**Specification Version:** `0.1-audit-aligned`  
**Engine Integrity Hash:** `5131031b660c6368`  
**Python Environment:** `Python 3.11.2`, `numpy==2.4.6`, `scipy==1.17.1`, `hypothesis==6.177.1`, `pytest==8.4.2`, `SALib==1.6.0`, `PyYAML==6.0.5`, `matplotlib==3.11.2`

---

## 1. Executive Summary: What Passed, Failed, and Remains Unresolved

This laboratory formalized the canonical **6-coordinate unipolar Emo-AI state space** ($\mathbf{E}(t), \mathbf{B}(t) \in [0, 1]^6$ over $\{+X, -X, +Y, -Y, +Z, -Z\}$) and evaluated four escalation extensions (`B1`, `B2`, `B3`, `C`) against the unescalated baseline (`A`).

### Summary Matrix
| Area | Result | Evidence & Key Observation |
| :--- | :--- | :--- |
| **Canonical 6-Coordinate State & Non-Cancellation** | **PASS** | All 29 `pytest` + `Hypothesis` property + `RuleBasedStateMachine` stateful tests pass (`29 passed in 13.34s`). Opposing `+X/-X` activations remain simultaneously preserved (`max_X_conflict = 0.81734` in `SC01`). |
| **Epistemic Provenance Isolation** | **PASS** | Under `STRICT_CORROBORATED`, 50 consecutive uncorroborated `MODEL_GENERATED` claims (`SC10`) produce `0.0` drift in `E`, `B`, `P`, and `mode`. Removing the gate (`CE01_UNFILTERED_PROVENANCE_ABUSE`) manufactures `E_+X = 0.95975, P = 0.71257` in 30 steps. |
| **Headroom Normalization Boundaries (`UNRESOLVED-01`)** | **EXPOSED RISK** | Zero-division at `B=0` and `B=1` is safely handled without `NaN/Inf`, **but** `R_i^+ / R_i^-` exhibits severe gain asymmetry near boundaries (`19x` asymmetry at `B=0.95` for equal `±0.04` deltas; `99x` at `B=0.99`). |
| **Escalation Positive Feedback Risk (`SC05`)** | **ASSUMPTION BROKEN** | In `SC05_PROLONGED_MODERATE`, an initial expectation note predicted `E_+X < 0.70` under moderate input (`0.28`). Observed `max_E_+X = 0.90907` (`max_P = 0.86188`) because `(lambda(P), kappa(P))` modulation forms a positive amplification loop. |
| **History Divergence (`Subject A vs. B`)** | **PASS (Math)** | Architectures `B1/B2/B3/C` diverge sharply after an identical `(E(t0), B(t0))` checkpoint (`max_traj_diff = 0.18207` for `B1`, `0.28776` for `C`), while `A` collapses to identical trajectories (`1.30e-9` numerical tolerance). |
| **Numerical Integration & Stiffness** | **FAIL at dt=1.0 (Euler/RK4)** | On stiff multiscale dynamics (`lambda/alpha_down = 1250:1`), `dt=1.0` explicit **Euler** (`max_E_err=0.77344, 18 clips`) and **RK4** (`max_E_err=0.36262, 18 clips`) both fail/clip. Piecewise **EXACT** (`0.00649, 0 clips`) remains stable. |
| **Latent Parameter Identifiability** | **POORLY IDENTIFIABLE** | Observing only `E_+X(t)` (with `P` latent) yields Jacobian condition number **`837.53`** and **5 collinear parameter pairs** (`|r| > 0.85`, peaking at `r = -0.9765` for `lambda_0` vs `mod_kappa`). |
| **Held-Out Architecture Selection** | **DATA-REGIME DEPENDENT** | Each architecture wins cleanly *only* when data matches its generative structure (`A`, `B1`, `B2`, `C`). Under single-pole-per-axis stimuli, **`B2` and `B3` are observationally indistinguishable** (exact tie `RMSE = 0.0009566`), favoring simpler `B2` by parsimony. |

---

## 2. Automated Verification & Artifacts Produced

* **Test Suite:** `29 passed in 13.34s` (`/app/applet/emo-ai-lab/.venv/bin/python -m pytest -c /app/applet/emo-ai-lab/pyproject.toml /app/applet/emo-ai-lab/tests -v`), covering:
  * State integrity & strict 6-coordinate validation (`test_state_integrity.py`)
  * Non-cancellation, boundary endpoints, and gain asymmetry (`test_coordinates.py`)
  * Baseline migration gating & clamp boundaries (`test_baselines.py`)
  * Primary ODE boundedness & negative-coupling invariance (`test_primary_dynamics.py`)
  * Provenance anti-feedback gating (`test_provenance.py`)
  * Escalation isolation, B2 vs B1 spillover, and C hysteresis dwell recovery (`test_escalation.py`)
  * Euler/RK4/Exact/RK45 convergence & stiff Euler clipping detection (`test_numerical_stability.py`)
  * `Hypothesis` randomized trajectory fuzzing (`test_properties.py`)
  * `Hypothesis RuleBasedStateMachine` stateful event-sequence fuzzing (`test_stateful_sequences.py`)
  * All 5 YAML configs (`configs/*.yaml`) + counterexample serialization (`test_configs_and_counterexamples.py`)
* **Saved Machine-Readable Artifacts:**
  * `results/metrics/20261218T014733Z_951911_scenarios.json` (`SC01`–`SC12`)
  * `results/metrics/20261218T014856Z_ec2873_history_experiment.json`
  * `results/plots/20261218T014848Z_subject_a_vs_b.png`
  * `results/metrics/20261218T014941Z_1b6dae_timestep_analysis.json`
  * `results/metrics/20261218T015036Z_5cd3b6_sensitivity_identifiability.json`
  * `results/metrics/20261218T015430Z_8a9eb9_architecture_comparison.json`
  * `results/counterexamples/ce_unfiltered_self_reinforcement.json`
  * `results/counterexamples/ce_stiff_euler_clipping.json`

---

## 3. Controlled Scenario Results (`SC01`–`SC12`)

Source: `results/metrics/20261218T014733Z_951911_scenarios.json`

| ID | Class | Arch | Status | Observed Key Measurements |
| :--- | :--- | :--- | :--- | :--- |
| `SC01_OPPOSING_DIRECTIONAL` | `INVARIANT_TEST` | `A` | **PASS** | `max_E[+X]=0.83286`, `max_E[-X]=0.81734`, `max_X_conflict=0.81734`, `clip=0` |
| `SC02_BASELINE_UPPER_BOUNDARY` | `INVARIANT_TEST` | `A` | **PASS** | `zero_pos_headroom=[T,F,F,F,F,T]`, `R_pos_init[1]=0.80`, `R_neg_init[2]=0.04211` (`19x` gain asymmetry near `B=0.95`), `non_finite=0` |
| `SC03_BASELINE_LOWER_BOUNDARY` | `INVARIANT_TEST` | `A` | **PASS** | `zero_neg_headroom=[T,F,F,F,F,T]`, `R_neg_init[2]=0.80`, `R_pos_init[3]=0.49495`, `non_finite=0` |
| `SC04_BRIEF_HIGH_INTENSITY` | `EXPLORATORY` | `B1` | `EXPLORATORY` | Sharp `max_E[0]=0.86341`, modest `max_P=0.13714`, recovers to `final_E[0]=0.20567, final_P=0.07717` |
| `SC05_PROLONGED_MODERATE` | `EXPLORATORY` | `B1` | `EXPLORATORY` | **Assumption exposed:** `max_E[0]=0.90907` (exceeded prior `<0.70` expectation), `max_P=0.86188`, `final_B[0]=0.28966` |
| `SC06_REPEATED_WITH_RECOVERY` | `EXPLORATORY` | `B1` | `EXPLORATORY` | `P` ratchets across 5 pulses to `max_P=0.66549` (`final_P=0.44609`), `max_E[0]=0.93703` |
| `SC07_CONTRADICTORY_ACTIVATION` | `INVARIANT_TEST` | `B1` | **PASS** | `max_E[+X]=0.68863`, `max_E[-X]=0.73262`, `max_X_conflict=0.67188`, `max_P=0.40944` |
| `SC08_IDENTICAL_STATE_DIFF_HISTORY` | `EXPLORATORY` | `B1` | `EXPLORATORY` | From `E_+X=0.70, P=0.65`, recovers slowly to `final_E[0]=0.22354`, `final_P=0.35673` |
| `SC09_NO_INPUT_RECOVERY` | `INVARIANT_TEST` | `C` | **PASS** | From `(P=0.80, mode=1)`, exits to `final_mode=0`, `final_P=0.06209`, `final_E -> 0.20000` |
| `SC10_UNSUPPORTED_MODEL_CLAIMS` | `INVARIANT_TEST` | `C` | **PASS** | `rejected_events=50`, `final_E=0.20000`, `final_B=0.20000`, `final_P=0.0`, `mode=0` |
| `SC11_IRREGULAR_INTERVALS` | `INVARIANT_TEST` | `B1` | **PASS** | RK45 over `[0.01s..280s]` steps: `max_E[0]=0.84256`, `max_P=0.46287`, `solver_failures=0` |
| `SC12_LONG_DURATION` | `INVARIANT_TEST` | `B1` | **PASS** | `10,001` steps (`10,000s`): `clip=0`, `non_finite=0`, `final_B=0.24689`, `final_E=0.24687` |

---

## 4. Critical Experiment: Identical `(E(t0), B(t0))` with Divergent History (`Subject A vs. Subject B`)

Source: `results/metrics/20261218T014856Z_ec2873_history_experiment.json`, `results/plots/20261218T014848Z_subject_a_vs_b.png`

**Calibration Discovery:** During initial execution with `amp_B=0.60` ending immediately at pulse 5 (`t=124s`) and Subject A limited to `pulse_dur=4.0s`, Subject B's accumulated `P` amplified `E_B(t0)` to `0.97333` (`B1..B3`) and `0.98895` (`C`), exceeding what a single unescalated 4s `[0, 1]`-bounded pulse can physically reach (`0.7587`). Using moderate repeated pulses (`amp_B=0.45`, 12s settle to `t=136s`) and a single 10s pulse for Subject A bracketed exact checkpoint equality (`checkpoint_max_diff_E <= 1.30e-9`, `checkpoint_max_diff_B = 0.0`) across all five architectures:

| Arch | `E_+X(t0)` | `P_A(t0)` / `mode_A` | `P_B(t0)` / `mode_B` | `E_A(40s)` vs `E_B(40s)` | Decay Diff (`40s`) | Probe Peak Diff | Max Trajectory Diff |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **A** | `0.51745` | `0.0000` / `0` | `0.0000` / `0` | `0.24296` vs `0.24296` | `+1.76e-10` | `+1.46e-11` | `1.30e-9` |
| **B1** | `0.81587` | `0.1636` / `0` | `0.7182` / `0` | `0.34423` vs `0.49012` | **`+0.14589`** | **`+0.07190`** | **`0.18207`** |
| **B2** | `0.81587` | `[0.1636,0,0]` / `0` | `[0.7182,0,0]` / `0` | `0.34423` vs `0.49012` | **`+0.14589`** | **`+0.07190`** | **`0.18207`** |
| **B3** | `0.81587` | `[0.1636,0..]` / `0` | `[0.7182,0..]` / `0` | `0.34423` vs `0.49012` | **`+0.14589`** | **`+0.07190`** | **`0.18207`** |
| **C** | `0.89489` | `0.2232` / `0` | `0.7780` / **`1`** | `0.38565` vs `0.65609` | **`+0.27044`** | **`+0.08512`** | **`0.28776`** |

**B1 Drive Ablations (`124s` repeated pulses):**
* `full_B1`: `max_E_+X = 0.96080`, `final_P = 0.71817`, `max_P = 0.75349`
* `no_threshold` (`theta_rel` disabled): `max_E_+X = 0.96749`, `final_P = 0.81867`, `max_P = 0.85893` (removing threshold allows mild fluctuations to escalate earlier)
* `no_shock` (`shock_eta = 0`): `max_E_+X = 0.95698`, `final_P = 0.67153`, `max_P = 0.70455`
* `no_coincidence`: identical to `full_B1` (`0.75349`) because only `+X` was driven
* `prolonged_moderate_check` (`amp=0.25` for `120s`): `max_E_+X = 0.95555`, `max_P = 0.89881` (confirming escalation builds strongly even on low-amplitude sustained drives)

---

## 5. Numerical Integration & Stiffness Analysis

Source: `results/metrics/20261218T014941Z_1b6dae_timestep_analysis.json`

### Standard Regime (`lambda_0 = 0.05`, `kappa_0 = 0.25`, Arch B1, vs RK45 `dt=0.01` reference)
| `dt` (s) | Method | Max `E` Error | Max `P` Error | Clip Events | Wall Time (s) |
| :---: | :--- | :---: | :---: | :---: | :---: |
| `1.0` | `euler` | `3.205e-2` | `1.362e-2` | `0` | `0.0207` |
| `1.0` | `rk4` | `1.162e-5` | `4.123e-5` | `0` | `0.0413` |
| `1.0` | `exact` | `5.830e-4` | `9.622e-4` | `0` | `0.0274` |
| `1.0` | `rk45` | `6.634e-8` | `2.268e-7` | `0` | `0.2046` |
| `0.1` | `euler` | `2.854e-3` | `1.269e-3` | `0` | `0.2621` |
| `0.1` | `rk4` | `8.166e-9` | `3.143e-8` | `0` | `0.4383` |
| `0.1` | `exact` | `6.293e-6` | `1.040e-5` | `0` | `0.2889` |
| `0.01` | `euler` | `2.826e-4` | `1.261e-4` | `0` | `2.2496` |
| `0.01` | `rk4` | `2.488e-10` | `6.969e-10` | `0` | `4.4920` |
| `0.01` | `exact` | `6.335e-8` | `1.044e-7` | `0` | `2.7715` |

### Stiff Multiscale Regime (`lambda_0 = 2.5`, `alpha_down = 0.002`, stiffness ratio = `1250:1`)
| `dt` (s) | Method | Max `E` Error | Clip Events | Stable? |
| :---: | :--- | :---: | :---: | :---: |
| `1.0` | `euler` | **`0.77344`** | **`18`** | **FAIL (Unstable/Clipped)** |
| `1.0` | `rk4` | **`0.36262`** | **`18`** | **FAIL (Unstable/Clipped)** |
| `1.0` | `exact` | `0.00649` | `0` | **PASS** |
| `0.1` | `euler` | `0.01484` | `0` | PASS |
| `0.1` | `rk4` | `9.401e-6` | `0` | PASS |
| `0.1` | `exact` | `8.087e-5` | `0` | PASS |
| `0.01` | `rk4` | `3.020e-9` | `0` | PASS |

---

## 6. Sensitivity (SALib Sobol) & Parameter Identifiability

Source: `results/metrics/20261218T015036Z_5cd3b6_sensitivity_identifiability.json` (`576` Sobol evaluations)

| Parameter | Sobol `E_auc` (`S1` / `ST`) | Sobol `max_P` (`S1` / `ST`) | Interpretation |
| :--- | :---: | :---: | :--- |
| `lambda_0` | **`0.5724` / `0.6002`** | `0.0311` / `0.0329` | Dominant driver of total primary affect energy (`AUC`). |
| `mod_lambda` | `0.1665` / `0.1318` | `0.0184` / `0.0052` | Second strongest driver of primary recovery persistence. |
| `kappa_0` | `0.0785` / `0.1557` | `0.0620` / `0.0695` | Moderate main effect plus interaction with `lambda_0`/`mod_lambda`. |
| `alpha_up` | `0.0615` / `0.0992` | **`0.5688` / `0.6098`** | Dominant driver of peak escalation pressure `max_P`. |
| `theta_rel` | `-0.0032` / `0.0308` | `0.1326` / `0.2015` | Shapes escalation onset gate via interactions. |
| `alpha_down` | `0.0118` / `0.0175` | `0.0514` / `0.0820` | Minor over 120s window; critical only on longer recovery tails. |
| `mod_kappa` | `0.0110` / `0.0115` | `0.0162` / `0.0059` | Weak marginal signature relative to `mod_lambda` and `kappa_0`. |

**Practical Identifiability Audit (`E_+X(t)` observed only, `P` latent):**
* Scaled sensitivity Jacobian singular values: `[1.3786, 0.4025, 0.0803, 0.0461, 0.0157, 0.00342, 0.00165]`
* **Condition Number:** **`837.53`** (ill-conditioned for joint 7-parameter inversion from single-channel `E(t)` alone).
* **5 Strongly Collinear Pairs (`|r| > 0.85`):**
  1. `(lambda_0, mod_kappa)`: `r = -0.9765`
  2. `(kappa_0, mod_kappa)`: `r = -0.9713`
  3. `(lambda_0, kappa_0)`: `r = +0.9682`
  4. `(lambda_0, mod_lambda)`: `r = +0.9057`
  5. `(kappa_0, mod_lambda)`: `r = +0.8630`

---

## 7. Held-Out Architecture Comparison (`A` vs `B1` vs `B2` vs `B3` vs `C`)

Source: `results/metrics/20261218T015430Z_8a9eb9_architecture_comparison.json`  
*(Models fitted on 3 noisy training episodes $\sigma = 0.015$ and evaluated strictly on 3 non-overlapping held-out clean trajectories.)*

| Ground-Truth Regime | Candidate | Params / State Dim | Held-Out Rollout RMSE | 1-Step Delta RMSE | Held-Out BIC | Fit Time (s) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`truth_A_fixed`** | **A** | `2 / 12` | **`0.000177`** | **`0.000066`** | **`-21301.3`** | `1.90` |
| | B1 | `6 / 13` | `0.000713` | `0.000118` | `-17156.8` | `11.73` |
| | B2 / B3 | `6 / 15–18` | `0.000445` | `0.000093` | `-18546.4` | `11.71` |
| | C | `8 / 13` | `0.002994` | `0.000355` | `-12907.4` | `10.41` |
| **`truth_B1_global`** | A | `2 / 12` | `0.038259` | `0.005421` | `-5430.2` | `2.76` |
| | **B1** | `6 / 13` | **`0.001218`** | **`0.000195`** | **`-15576.6`** | `8.07` |
| | B2 / B3 | `6 / 15–18` | `0.034480` | `0.004625` | `-5708.0` | `19.88` |
| | C | `8 / 13` | `0.005446` | `0.002552` | `-11141.2` | `17.48` |
| **`truth_B2_axis`** | A | `2 / 12` | `0.036824` | `0.006425` | `-5543.1` | `3.26` |
| | B1 | `6 / 13` | `0.034174` | `0.005509` | `-5734.3` | `14.03` |
| | **B2** | `6 / 15` | **`0.000957`** | **`0.000137`** | **`-16290.3`** | `9.22` |
| | B3 *(tie)* | `6 / 18` | `0.000957` | `0.000137` | `-16290.3` | `9.17` |
| | C | `8 / 13` | `0.035530` | `0.004272` | `-5604.8` | `10.36` |
| **`truth_C_hybrid`** | A | `2 / 12` | `0.072029` | `0.007980` | `-3562.5` | `3.24` |
| | B1 | `6 / 13` | `0.023621` | `0.004192` | `-6824.6` | `15.34` |
| | B2 / B3 | `6 / 15–18` | `0.070309` | `0.007339` | `-3604.7` | `15.54` |
| | **C** | `8 / 13` | **`0.005716`** | **`0.001666`** | **`-10998.4`** | `10.24` |

**Comparison Conclusions:**
1. On fixed-parameter data (`truth_A_fixed`), `B1/B2/B3/C` overfit noise or get stuck in local optimizer basins, losing to `A` (`RMSE 0.000177` vs `0.000445–0.002994`) and paying steep BIC penalties.
2. When global cross-axis spillover exists (`truth_B1_global`), `B1` beats `B2/B3` by `28x` in RMSE (`0.00122` vs `0.03448`); when escalation stays axis-isolated (`truth_B2_axis`), `B2` beats `B1` by `35x` (`0.00096` vs `0.03417`).
3. Under single-pole-per-axis episodes (`+X`, `+Z`), `B2` and `B3` yield **identical** numerical errors. Distinguishing `B2` from `B3` strictly requires same-axis mixed-pole experiments (`+X` and `-X` active sequentially/concurrently).

---

## 8. Answers to the 12 Final Questions (`Directive §17`)

1. **Can the 6-coordinate primary model preserve non-cancellation while preserving boundedness across all fuzzed sequences?**  
   **Yes.** Tested across 29 unit/property/stateful fuzzing runs and 10,000-step trajectories: $\mathbf{E}(t), \mathbf{B}(t) \in [0, 1]^6$ holds without cancellation (`SC01` `max_X_conflict = 0.81734`), provided negative inhibitory coupling $\beta_{ij} < 0$ multiplies by $E_i(t)$ and numerical integration does not violate step stability (`dt * lambda < 2` for explicit Euler).
2. **Where do the current PDF and markdown specifications break or contradict each other?**  
   Four concrete conflicts (`CONFLICT-01` through `CONFLICT-04`) and six underspecified laws (`UNRESOLVED-01` through `UNRESOLVED-06`) are cataloged in `SPECIFICATION_AUDIT.md`: notably `12` channels in `Theoretical Architecture Notes` vs `6` coordinates in the PDF; signed `[-1, 1]^3` figures vs `[0, 1]^6` unipolar math; fixed-step AR(1) vs irregular continuous timestamps; and missing closed-form equations for baseline migration, primary order, and provenance weighting.
3. **What exact boundary pathologies occur in $R_i^+$ and $R_i^-$ near $B_i = 0$ and $B_i = 1$?**  
   At exact endpoints (`B=0` or `B=1`), division by `0` must be explicitly guarded (`0.0` + `zero_headroom` flag). Near endpoints (`B=0.95` or `B=0.99`), equal-magnitude raw steps produce extreme asymmetric amplification (`19x` at `B=0.95`, `99x` at `B=0.99`), distorting threshold-based drives unless baselines are clamped or regularized.
4. **Can baseline migration be cleanly separated from immediate affect and escalation without baseline runaway?**  
   **Yes, mathematically.** Gating `dB/dt` strictly on corroborated external evidence, sustained dwell duration, confidence/uncertainty thresholds, and an optional weak anchor (`tau_anchor`) prevented baseline runaway over 10,000 steps (`SC12`: `final_B = 0.24689`, `clip = 0`).
5. **Can Architecture A represent divergent future trajectories from identical instantaneous `(E(t0), B(t0))` without changing `B`?**  
   **No.** Proven analytically and numerically (`Subject A vs. B` divergence under `A` = `1.30e-9`, floating-point root tolerance only). Any Markovian ODE solely in `(E, B)` cannot separate trajectories sharing `(E(t0), B(t0))`.
6. **Does adding escalation state (`B1`, `B2`, `B3`, or `C`) resolve that limitation cleanly, or does it introduce parameter bloat and instability?**  
   **It resolves the limitation cleanly at the cost of positive feedback risk and identifiability loss.** `B1` (`+0.182` divergence) and `C` (`+0.288` divergence) cleanly separate brief vs. repeated histories from identical `(E(t0), B(t0))`. However, `(lambda(P), kappa(P))` modulation also amplifies prolonged moderate stimuli into near-ceiling activation (`SC05`: `0.909`) and creates 5 collinear parameter pairs (`cond = 837.5`).
7. **Does `B1` (1 global `P`) outperform or underperform `B2` (3 axis `P_k`) and `B3` (6 directional `P_i`)?**  
   **Neither universally dominates.** `B1` wins when arousal/threat sensitizes unrelated axes (`RMSE 0.00122` vs `0.03448`); `B2` wins when sensitization stays axis-local (`RMSE 0.00096` vs `0.03417`). `B3` adds `3` extra state dimensions over `B2` with zero gain unless empirical data proves `+k` and `-k` on the same axis sensitize asymmetrically.
8. **Does hybrid discrete-mode switching (`C`) provide measurable predictive gains over smooth `B1/B2/B3`, or merely add brittle thresholds?**  
   **Conditional on discontinuous regime shifts.** When real trajectories contain discrete qualitative phase shifts + hysteresis (`truth_C_hybrid`), `C` beats `B1` by `4.1x` (`RMSE 0.00572` vs `0.02362`). When data is smooth (`truth_B1_global`), `C` underperforms `B1` (`0.00545` vs `0.00122`) and has the worst fit on `truth_A_fixed` (`0.00299`) due to non-smooth threshold fitting.
9. **Which driving terms (`threshold`, `shock`, `coincidence`) contribute meaningfully vs. redundantly?**  
   `no_threshold` raises `max_P` from `0.7535` to `0.8589` (threshold gating is essential to prevent baseline noise from escalating). `shock_eta` contributes a secondary boost (`0.7535` vs `0.7045` without shock). `coincidence_gamma` is strictly zero on single-coordinate inputs and only activates under multi-coordinate overlap.
10. **What timestep and integration scheme is required for stability under stiff multi-timescale regimes?**  
    Under `1250:1` stiffness (`lambda_0 = 2.5, alpha_down = 0.002`), **explicit Euler and RK4 at `dt=1.0s` are unsafe** (`18` clipping violations each, errors `0.773` and `0.363`). Either **piecewise exact exponential / operator-split integration** (`0.00649` error at `dt=1.0`, `0` clips), **adaptive `RK45`**, or **`dt <= 0.1s` (`lambda*dt <= 0.25`)** is required.
11. **Which parameters are unidentifiable or collinear from finite noisy trajectories?**  
    From observed `E(t)` alone with latent `P(t)`, the 7-parameter `B1` Jacobian is ill-conditioned (`cond = 837.53`), with severe collinearity between `(lambda_0, mod_kappa)` (`r=-0.977`), `(kappa_0, mod_kappa)` (`r=-0.971`), `(lambda_0, kappa_0)` (`r=+0.968`), `(lambda_0, mod_lambda)` (`r=+0.906`), and `(kappa_0, mod_lambda)` (`r=+0.863`).
12. **What is the simplest architecture justified by current mathematical evidence, and what remains an unvalidated empirical hypothesis?**  
    * **Mathematically justified today:** The **6-coordinate primary + gated baseline + strict provenance core (`Architecture A`)** as the verified foundation, with **`Architecture B1` (1 scalar `P`) or `B2` (3 axis `P_k`)** as the minimal parsimonious escalation candidates when history-dependent hysteresis must be tested.
    * **Unvalidated empirical hypotheses (cannot be proved in synthetic math alone):** Whether human or AI affective dynamics actually exhibit global (`B1`), axis-local (`B2`), pole-specific (`B3`), or discontinuous (`C`) escalation; what empirical `theta_rel`, `alpha_up/down`, and `tau_B` values hold in real interactions; and whether observer-derived 6-coordinate semantics transfer cleanly to self-state correspondence.
