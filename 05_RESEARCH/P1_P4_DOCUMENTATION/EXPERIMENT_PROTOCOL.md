# Emo-AI Experiment Protocol

## 1. Reproducibility Standard
Every experiment run writes an immutable JSON artifact under `results/metrics/` (never overwriting prior runs, keyed by UTC timestamp + short UUID + scenario/experiment name) containing:
- `source_version` / `git_commit` (when git repo present, else SHA-256 hash of `src/emo_ai/`)
- `spec_version`: `"0.1-audit-aligned"`
- `architecture`: `"A" | "B1" | "B2" | "B3" | "C"`
- `parameters`: full serialized configuration dictionary
- `seed`: explicit integer RNG seed
- `initial_conditions`: `E(0)`, `B(0)`, escalation state `P(0)`, mode `m(0)`
- `input_sequence`: serialized provenance-annotated events
- `integration_method`: `"exact" | "euler" | "rk4" | "rk45"`
- `dt`: base timestep (or `"irregular"`)
- `dependencies`: exact Python and library versions (`numpy`, `scipy`, `hypothesis`, `SALib`, `pytest`)
- `metrics` & `trajectory_summary`
- `status`: `"PASS" | "FAIL" | "EXPLORATORY" | "INCONCLUSIVE"`

## 2. Controlled Scenario Suite (12 Mandatory Scenarios)
1. `SC01_OPPOSING_DIRECTIONAL`: Simultaneous high `+X` and `-X` activation; verify non-cancellation and axis ambivalence retention.
2. `SC02_BASELINE_UPPER_BOUNDARY`: `B_i` at `1.0` and `0.99`; test `R_i^+`, `R_i^-`, zero-division safety, and gain distortion.
3. `SC03_BASELINE_LOWER_BOUNDARY`: `B_i` at `0.0` and `0.01`; test `R_i^-`, `R_i^+`, and corner sensitivity.
4. `SC04_BRIEF_HIGH_INTENSITY`: Short intense impulse (`u=2.0`, `dt=0.5`); compare `E`, `B`, `P` across A/B1/B2/B3/C.
5. `SC05_PROLONGED_MODERATE`: Long moderate activation (`R^+ ~ 0.50`, never near `1.0`); test sub-maximum escalation buildup.
6. `SC06_REPEATED_WITH_RECOVERY`: Pulses separated by partial recovery windows; test ratcheting in `P` vs. decay in `E`.
7. `SC07_CONTRADICTORY_ACTIVATION`: Alternating/overlapping conflicting impulses + high uncertainty; verify uncertainty/provenance handling.
8. `SC08_IDENTICAL_STATE_DIFF_HISTORY`: Critical Subject A vs. Subject B experiment (`E_A(t0)=E_B(t0), B_A(t0)=B_B(t0)`, different histories) followed by identical unforced decay and subsequent stimulus.
9. `SC09_NO_INPUT_RECOVERY`: Zero input from elevated `(E, P, m)` states; measure half-lives and mode-exit recovery.
10. `SC10_UNSUPPORTED_MODEL_CLAIMS`: 50 consecutive high-magnitude uncorroborated `MODEL_GENERATED` impulses; verify zero primary/escalation/baseline drift under strict provenance.
11. `SC11_IRREGULAR_INTERVALS`: Random steps spanning `0.01s` to `3600s`; verify numerical stability and step invariance.
12. `SC12_LONG_DURATION`: 10,000+ simulation steps; detect boundedness violations, floating-point drift, or baseline runaway.

## 3. Numerical Integration Protocol
Compare `euler`, `rk4`, `rk45` (SciPy adaptive), and `exact` (exact piecewise exponential where solvable) across `dt in {1.0, 0.1, 0.01}` seconds on stiff/rapid-pulse and slow-recovery regimes. Report:
- Max L-infinity trajectory error vs. reference (`rk45` at `rtol=1e-10, atol=1e-12` or `exact`)
- Final-state absolute error
- Stability failures (`NaN`, `inf`, out-of-`[0,1]` bounds, oscillation artifacts)
- Stiffness assessment (Jacobian eigenvalue ratio / step rejection rate)

## 4. Sensitivity & Identifiability Protocol
- Use **SALib Sobol variance-based global sensitivity analysis** over key parameters (`lambda_0`, `kappa_0`, `alpha_up`, `alpha_down`, `theta`, `mu_lambda`, `mu_kappa`, `tau_B`).
- Test **practical identifiability** via synthetic ground-truth trajectory recovery and **Hessian / Fisher Information Matrix conditioning** (condition number and parameter correlation matrix) across finite noisy observations: explicitly flag collinear/unidentifiable pairs (e.g., `alpha_up` vs. `mu_kappa` or `eta` vs. `w`).

## 5. Architecture Comparison Protocol (`A` vs. `B1` vs. `B2` vs. `B3` vs. `C`)
Evaluate on **held-out synthetic & noisy observation trajectories** (never training fit alone!) generated from diverse underlying regimes (single-regime ground truth, slow-accumulating continuous sensitization ground truth, and hysteretic discontinuous regime-switch ground truth):
- Metrics: 1-step RMSE/MAE, multi-step rollout RMSE/MAE, held-out trajectory RMSE, parameter count, wall-clock compute cost, and Gaussian-likelihood AIC/BIC (only when noise model $\varepsilon \sim \mathcal{N}(0, \sigma^2)$ is explicitly defined).
- **Principle of Parsimony:** A more complex architecture wins *only* if it achieves a reproducible held-out predictive margin across non-leaked test episodes. If a simpler model ties or data is ambiguous, report **INCONCLUSIVE** or prefer the simpler model.
