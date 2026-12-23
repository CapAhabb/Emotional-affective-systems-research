# Emo-AI Directive 002 — Parameter Identifiability Analysis (Investigations B & D)

**Evidence Source:** `results/metrics/d002_identifiability_2x2.json` (`experiments/identifiability_analysis.py`)  
**Visual Reference:** `results/plots/d002_identifiability_2x2.png`  
**Parameter Vector ($\theta \in \mathbb{R}^7$):**
- `ORIGINAL`: $[\lambda_0, \kappa_0, \alpha_{\text{up}}, \alpha_{\text{down}}, \theta_{\text{rel}}, m_\lambda, m_\kappa] = [0.05, 0.30, 0.07, 0.005, 0.30, 2.0, 1.5]$
- `BOUNDED_HILL`: $[\lambda_0, \kappa_0, \alpha_{\text{up}}, \alpha_{\text{down}}, \theta_{\text{rel}}, \delta_{\lambda,\max}, \delta_{\kappa,\max}] = [0.05, 0.30, 0.07, 0.005, 0.30, 0.55, 0.45]$ with fixed half-saturation constants $(K_\lambda = 0.35, K_\kappa = 0.20)$.

All sensitivity matrices $J_{tj} = \theta_j \frac{\partial E_{+X}(t)}{\partial \theta_j}$ use log-parameter scaling so dimensionless ratios and $\text{s}^{-1}$ rates are directly comparable.

---

## 1. Structural vs. Practical Identifiability

| Diagnostic Case (on `Opt4 = [P1, P4, P5, P6]`) | $n_{\text{obs}}$ | Numerical Rank | $\text{cond}(J)$ | $\sigma_{\min}$ | D-opt ($\log\det J^\top J$) | Collinear Pairs (`|r|>0.85`) | $\max |r|$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `ORIG`, `E`-only (`dt = 1.0 s`) | 158 | **7 / 7** | **47.73** | 0.05981 | -16.36 | **1** | 0.9229 |
| `ORIG`, `E`-only (`dt = 0.5 s` hi-res) | 158 | **7 / 7** | **47.72** | 0.05980 | -16.35 | **1** | 0.9221 |
| `STAB` (`BOUNDED_HILL`), `E`-only (`dt = 1.0 s`) | 158 | **7 / 7** | **154.06** | 0.01710 | -23.51 | **1** | 0.9115 |
| `STAB` (`BOUNDED_HILL`), `E`-only (`dt = 0.5 s` hi-res) | 158 | **7 / 7** | **153.93** | 0.01711 | -23.48 | **1** | 0.9095 |
| `STAB` **9-param** (floating $K_\lambda, K_\kappa$), `E`-only | 158 | 9 / 9 | **211.80** | 0.01255 | -40.39 | 2 | 0.9419 |
| `ORIG`, observing **both $E(t)$ and $P(t)$** | 316 | 7 / 7 | **21.76** | 0.17950 | -3.35 | 2 | 0.9598 |
| `STAB`, observing **both $E(t)$ and $P(t)$** | 316 | 7 / 7 | **33.62** | 0.10886 | -4.95 | 2 | 0.9613 |

### Key Structural & Practical Findings
1. **Structural identifiability (7-parameter fixed-$K$ regime):** Across both `ORIGINAL` and `BOUNDED_HILL`, the noiseless Jacobian has full column rank $7/7$ and stabilizes to 4 significant figures between `dt = 1.0 s` and `dt = 0.5 s` (`47.73` vs `47.72`; `154.06` vs `153.93`). Thus the Directive 001 ill-conditioning (`cond = 837.53`, 5 collinear pairs) was **practical unidentifiability caused by an under-exciting single protocol (`P0`)**, not a rank-deficient structural symmetry of the 7-parameter ODE.
2. **Half-saturation constants $(K_\lambda, K_\kappa)$ should remain fixed structural priors:** Floating $(K_\lambda, K_\kappa)$ alongside $(\delta_{\lambda,\max}, \delta_{\kappa,\max})$ expands $\theta$ to 9 parameters and drops D-optimality from `-23.51` to `-40.39` ($\sigma_{\min} = 0.01255$, weakest singular direction `0.833 * k_sat_kappa + 0.296 * k_sat_lambda - 0.413 * alpha_down`), producing a Hill plateau-vs-slope trade-off ridge.
3. **Why $\alpha_{\text{up}}$ and $\theta_{\text{rel}}$ remain correlated ($r \approx +0.91\text{–}0.92$):** Because `simulation.py` evaluates `perm_esc` only during active events and `shock_eta * u` drives $P$ unconditionally during every pulse, raising $\theta_{\text{rel}}$ reduces the $(R^+ - \theta_{\text{rel}})^p$ component of $F_{\mathcal{I}}$, which an increase in $\alpha_{\text{up}}$ largely compensates for during driven intervals. Even with `Opt4`, $(\alpha_{\text{up}}, \theta_{\text{rel}})$ remains the sole `|r| > 0.85` pair.
4. **Latent $P(t)$ observability bottleneck:** Observing $P(t)$ directly alongside $E(t)$ improves $\sigma_{\min}$ by **$3.0\times$** on `ORIG` (`0.0598` $\to$ `0.1795`) and **$6.4\times$** on `STAB` (`0.0171` $\to$ `0.1089`), proving that the dominant uncertainty resides in inferring latent $P$ dynamics solely through its second-order effect on $E(t)$.

---

## 2. Combined 2x2 Study Results (`Ref`, `A`, `B`, `A+B`)

Tested via `scipy.optimize.least_squares` with synthetic Gaussian observation noise ($\sigma \in \{0.005, 0.010\}$ clipped to $[0,1]$) starting from $\pm 30\%$ random initial perturbations around truth (`seeds = 101, 202`):

| Condition | Protocols | $\text{cond}(J)$ | $\sigma_{\min}$ | Collinear Pairs (`|r|>0.85`) | $\max |r|$ | Mean Rel Err ($\sigma=0.005$) | Mean Rel Err ($\sigma=0.010$) | Worst Param Err ($\sigma=0.010$) | Clean Traj RMSE ($\sigma=0.010$) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`Reference`** (`Orig + P0`) | `P0` | 837.53 | 0.00165 | 5 | 0.9765 | 13.14% | **23.05%** | **79.30%** | 0.00564 |
| **`A`** (`Stab + P0`) | `P0` | 1310.52 | 0.00097 | 8 | 0.9964 | 17.63% | **42.81%** | **227.36%** | 0.00577 |
| **`B`** (`Orig + Opt4`) | `P1, P4, P5, P6` | **47.73** | **0.05981** | **1** | 0.9229 | **1.92%** | **3.84%** | **11.30%** | **0.00182** |
| **`A+B`** (`Stab + Opt4`) | `P1, P4, P5, P6` | **154.06** | **0.01710** | **1** | 0.9115 | **4.66%** | **9.62%** | **28.71%** | **0.00183** |

### Per-Parameter Empirical Mean Relative Error at $\sigma = 0.010$ & Asymptotic 95% CI Half-Width

| Parameter | `Ref (Orig+P0)` Err / CI95 | `A (Stab+P0)` Err / CI95 | `B (Orig+Opt4)` Err / CI95 | `A+B (Stab+Opt4)` Err / CI95 |
| :--- | :---: | :---: | :---: | :---: |
| $\lambda_0$ | 13.14% / $\pm 267.9\%$ | 3.27% / $\pm 481.7\%$ | **1.52%** / $\pm 3.9\%$ | **2.03%** / $\pm 4.4\%$ |
| $\kappa_0$ | 3.84% / $\pm 40.3\%$ | 13.19% / $\pm 17.5\%$ | **1.54%** / $\pm 2.6\%$ | **2.07%** / $\pm 3.4\%$ |
| $\alpha_{\text{up}}$ | 16.95% / $\pm 446.7\%$ | 116.34% / $\pm 1735.8\%$ | **7.30%** / $\pm 19.7\%$ | **18.24%** / $\pm 46.3\%$ |
| $\alpha_{\text{down}}$ | 23.74% / $\pm 185.1\%$ | 62.26% / $\pm 635.8\%$ | **6.24%** / $\pm 31.8\%$ | **19.96%** / $\pm 111.4\%$ |
| $\theta_{\text{rel}}$ | 42.70% / $\pm 1083.2\%$ | 38.02% / $\pm 1163.6\%$ | **3.86%** / $\pm 23.7\%$ | **14.24%** / $\pm 48.9\%$ |
| $m_\lambda$ / $\delta_{\lambda,\max}$ | 41.21% / $\pm 190.1\%$ | 20.34% / $\pm 547.0\%$ | **1.49%** / $\pm 10.2\%$ | **0.55%** / $\pm 9.1\%$ |
| $m_\kappa$ / $\delta_{\kappa,\max}$ | 19.77% / $\pm 498.6\%$ | 46.25% / $\pm 384.2\%$ | **4.91%** / $\pm 10.4\%$ | **10.27%** / $\pm 21.3\%$ |

---

## 3. Core Scientific Findings from the 2x2 Matrix

1. **Multi-protocol excitation (`B` and `A+B`) dominates single-protocol tuning (`Ref` and `A`):** Moving from `P0` to `Opt4` cuts $\text{cond}(J)$ by **$17.5\times$** on `ORIGINAL` (`837.5` $\to$ `47.7`) and **$8.5\times$** on `BOUNDED_HILL` (`1310.5` $\to$ `154.1`), eliminates 4 to 7 collinear pairs (leaving only `alpha_up <-> theta_rel`), and shrinks mean parameter recovery error at $\sigma=0.01$ by **$6.0\times$** (`23.05%` $\to$ `3.84%`) on `ORIG` and **$4.45\times$** (`42.81%` $\to$ `9.62%`) on `STAB`.
2. **Fundamental Stabilization-vs-Observability Trade-off (`A` vs `Ref`, `A+B` vs `B`):** Stabilizing the feedback loop with `BOUNDED_HILL` prevents moderate-input runaway saturation, **but** saturating $(\lambda(P), \kappa(P))$ at $2.32\times$ max gain with $K_\kappa = 0.20, K_\lambda = 0.35$ compresses the sensitivity of $E(t)$ to escalation parameters $(\alpha_{\text{up}}, \alpha_{\text{down}}, \theta_{\text{rel}})$. Consequently, `A_Stab_P0` performs *worse* on identifiability than `Reference` (`cond = 1310.5` vs `837.5`, worst error `227.4%` vs `79.3%`), and `A+B` requires ~2.5x lower noise or additional protocols/measurements to match the `alpha_down` precision of `B` (`19.96%` vs `6.24%` error; asymptotic CI95 `111.4%` vs `31.8%`).
3. **Why $\delta_{\lambda,\max}$ stays super-accurate (`0.55%`) in `A+B` while $\delta_{\kappa,\max}$ (`10.27%`) and $\alpha_{\text{down}}$ (`19.96%`) lag:** `P5` and `P6` expose clean zero-input exponential decay tails governed directly by $\lambda_0(1 - \delta_{\lambda,\max} g_\lambda(P))$, pinpointing $\delta_{\lambda,\max}$ to `<1%`, whereas $K_\kappa = 0.20$ causes $g_\kappa(P) = P/(0.20 + P)$ to saturate quickly near `0.8`, blunting the distinction between `P=0.6` and `P=0.9` during driven pulses.
