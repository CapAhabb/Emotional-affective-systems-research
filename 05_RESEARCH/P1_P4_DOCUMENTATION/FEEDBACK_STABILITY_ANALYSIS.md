# Emo-AI Directive 002 — Escalation Feedback Stability Analysis (Investigation A)

**Evidence Source:** `results/metrics/d002_feedback_stability.json` (`experiments/feedback_stability.py`)  
**Visual Reference:** `results/plots/d002_feedback_stability.png`  
**Nominal Reference Setup:** Architecture `B1`, $\lambda_0 = 0.05\,\text{s}^{-1}$, $\kappa_0 = 0.20\,\text{s}^{-1}$, $\alpha_{\text{up}} = 0.08\,\text{s}^{-1}$, $\alpha_{\text{down}} = 0.005\,\text{s}^{-1}$, $\theta_{\text{rel}} = 0.30$, $\eta = 0.20$, $p = 1.5$, $B_0 = 0.20$, `RK4`, `dt = 1.0 s`.

---

## 1. Root-Cause Mechanism of Instability in the Original $E \leftrightarrow P$ Loop

In the unmodified `B1` reference engine (`ModulationLaw.ORIGINAL`):
$$\lambda_i(P) = \frac{\lambda_{i,0}}{1 + m_{\lambda,i} P}, \qquad \kappa_i(P) = \kappa_{i,0}\,(1 + m_{\kappa,i} P)$$
Under constant stimulus $u_i > 0$ with fixed baseline $B_i$, the primary coordinate equilibrium depends on the effective input-to-decay gain ratio:
$$\frac{\kappa_i(P)}{\lambda_i(P)} = \frac{\kappa_{i,0}}{\lambda_{i,0}}\,(1 + m_{\kappa,i} P)(1 + m_{\lambda,i} P)$$
$$E_i^*(P) = \frac{B_i + \frac{\kappa_i(P)}{\lambda_i(P)} u_i}{1 + \frac{\kappa_i(P)}{\lambda_i(P)} u_i}$$

With defaults $m_\lambda = 2.0$ and $m_\kappa = 1.5$, the two modulation factors multiply **quadratically in $P$**, inflating $\kappa/\lambda$ up to **$7.50\times$** at $P=1$. Moreover, because $R_i^+(t) > \theta_{\text{rel}}$ feeds back superlinearly into $dP/dt$ via $(R_i^+ - \theta_{\text{rel}})^p$, even a small sustained input bootstraps itself across $\theta_{\text{rel}}$ via the direct shock term $\eta u_i$:

- At **`u = 0.10`**: Unescalated Architecture `A` equilibrates at **$E^*_A = 0.4286$** ($R^+ = 0.2857 < \theta_{\text{rel}} = 0.30$). Yet `M0_original` seeds $P$ via $\eta u = 0.02$, slows $\lambda$ and boosts $\kappa$ enough to push $R^+$ past $0.30$, and jumps discontinuously on the dose-response curve to **$E^* = 0.7600$**, **$P^* = 0.8137$** ($5.834\times$ gain amplification).
- At **`u = 0.28`** (prolonged moderate benchmark): `M0_original` reaches **$E^* = 0.9031$**, **$P^* = 0.8882$** ($6.475\times$ gain) with frozen $B = 0.20$, and **$E_{\max} = 0.9331$** under `GATED_SLOW_EMA` baseline drift.

---

## 2. Controlled Causal Ablation Results (Frozen $B = 0.20$, $u = 0.28$)

| Ablation Condition | $E^*(0.28)$ | $P^*(0.28)$ | Steady Gain Ratio | Max Gain ($P=1$) | $t_{1/2}$ Recovery (s) | Repeated-Pulse $\max P$ | History Divergence |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `orig_full` (baseline `M0`) | **0.9031** | **0.8882** | **6.48x** | **7.50x** | 37.0 | 0.6175 | 0.1343 |
| `ablate_kappa_mod_off` ($m_\kappa = 0$) | 0.8014 | 0.8519 | 2.70x | 3.00x | 36.0 | 0.5056 | 0.0755 |
| `ablate_lambda_mod_off` ($m_\lambda = 0$) | 0.7733 | 0.8387 | 2.26x | 2.50x | 14.0 | 0.5087 | 0.0940 |
| `ablate_alpha_up_halved` (`0.04`) | 0.8911 | 0.7932 | 5.66x | 7.50x | 34.0 | 0.3244 | 0.1027 |
| `ablate_alpha_down_doubled` (`0.010`) | 0.8911 | 0.7932 | 5.66x | 7.50x | 33.0 | 0.5144 | 0.0954 |
| `ablate_r_feedback_off` (`use_r_feedback=False`) | 0.8306 | **0.4726** | 3.32x | 7.50x | 26.0 | 0.2688 | 0.0696 |

### Causal Conclusions
1. **Halving $\alpha_{\text{up}}$ or doubling $\alpha_{\text{down}}$ alone fails to fix moderate-input pinning:** Even an $8\times$ ratio ($\alpha_{\text{up}}/\alpha_{\text{down}} = 8$ vs $16$) still drives $E^*(0.28) = 0.8911$ ($P^* = 0.7932$) whenever $F(E^*, u)$ remains large.
2. **Multiplicative $(\lambda, \kappa)$ co-modulation is super-additive:** Removing $m_\kappa$ drops $E^*$ by $-0.1017$; removing $m_\lambda$ drops $E^*$ by $-0.1298$; removing both drops $E^*$ to Arch `A` (`0.6226`, total drop $-0.2805 > 0.1017 + 0.1298$). Note also that $m_\lambda$ specifically controls recovery half-time (`37.0 s` $\to$ `14.0 s`), whereas $m_\kappa$ primarily inflates steady-state gain without extending post-input persistence.
3. **$E \to R^+ \to F \to P$ self-feedback supplies ~47% of steady $P^*$:** Disabling $R^+$ feedback cuts $P^*(0.28)$ nearly in half (`0.8882` $\to$ `0.4726`), leaving only direct shock forcing $\eta u$.

---

## 3. Stabilized Modulation Laws & Head-to-Head Comparison

All candidate laws preserve $\lambda(P) > 0$, $\kappa(P) \ge \kappa_0$, `0` integration clip events, and clean post-stimulus recovery ($E \to B$, $P \to 0$) without altering the `B1` state space or adding dimensions:

1. **`M1_michaelis_menten_damped`:** $g_k(P) = \frac{P}{K_k + P}$ inside $\frac{\lambda_0}{1 + m_\lambda g_\lambda}$, $\kappa_0(1 + m_\kappa g_\kappa)$ with $(m_\lambda, m_\kappa, K_\lambda, K_\kappa) = (1.2, 0.45, 0.35, 0.25)$.
2. **`M2_exp_saturating_damped`:** $g_k(P) = 1 - e^{-P/K_k}$ with $(1.2, 0.45, 0.35, 0.25)$.
3. **`M3_bounded_hill` (Recommended Candidate):**
   $$\lambda_i(P) = \lambda_{i,0}\left(1 - \delta_{\lambda,\max}\frac{P}{K_\lambda + P}\right), \qquad \kappa_i(P) = \kappa_{i,0}\left(1 + \delta_{\kappa,\max}\frac{P}{K_\kappa + P}\right)$$
   with $\delta_{\lambda,\max} = 0.55$ ($\le 2.22\times$ decay slowing), $\delta_{\kappa,\max} = 0.45$ ($\le +45\%$ sensitivity boost), $K_\lambda = 0.35$, $K_\kappa = 0.20$.
4. **`M4_bounded_hill_inertia_only`:** Bounded Hill with $\delta_{\kappa,\max} = 0.0, \delta_{\lambda,\max} = 0.65, K_\lambda = 0.30$ (pure persistence modulation).

### Comparison at Moderate ($u = 0.28$) and Graded Dose-Response ($u \in [0.05, 0.85]$)

| Candidate Law | $E^*(0.10)$ | $E^*(0.28)$ Frozen $B$ | $E_{\max}(0.28)$ Gated $B$ | Max Gain ($P=1$) | $t_{1/2}$ Recovery (s) | History Divergence | $E^*(0.85)$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Arch `A` (no escalation) | 0.4286 | 0.6226 | — | 1.00x | — | 0.0000 | 0.8182 |
| `M0_original` | **0.7600** (cliff) | **0.9031** | **0.9331** | **7.50x** | 37.0 | 0.1343 | 0.9666 |
| `M1_michaelis_menten_damped` | 0.5855 | 0.7889 | 0.8454 | 2.57x | 26.0 | 0.0613 | 0.9166 |
| `M2_exp_saturating_damped` | 0.6285 | 0.8170 | 0.8680 | 3.07x | 29.0 | 0.0790 | 0.9294 |
| **`M3_bounded_hill`** | **0.5554** | **0.7711** | **0.8306** | **2.32x** | **23.0** | **0.0587** | **0.9082** |
| `M4_bounded_hill_inertia_only` | 0.5157 | 0.7452 | 0.8078 | 2.00x | 27.0 | 0.0502 | 0.8953 |

### Stability Assessment
- **`M3_bounded_hill` resolves the feedback instability:** It eliminates the sharp low-input `u = 0.10` cliff jump (`0.760` $\to$ `0.555`), prevents near-ceiling pinning under moderate sustained stimulus (`0.903` $\to$ `0.771`), guarantees $\lambda(P) \ge 0.45\,\lambda_0 > 0$ and $\kappa/\lambda \le 2.32\,\kappa_0/\lambda_0$ for all $P \in [0, 1]$, preserves measurable history divergence (`0.0587`), and recovers smoothly to baseline (`E(500s) = 0.2007` frozen / `0.4153` gated).
- **Important downstream trade-off:** As proven in Investigation B/D (`PARAMETER_IDENTIFIABILITY_ANALYSIS.md`), bounding the gain ratio from `7.50x` down to `2.32x` with early saturation ($K_\kappa = 0.20$) reduces the observable footprint of $P(t)$ on $E(t)$, making escalation parameters harder to infer from $E(t)$ alone.
