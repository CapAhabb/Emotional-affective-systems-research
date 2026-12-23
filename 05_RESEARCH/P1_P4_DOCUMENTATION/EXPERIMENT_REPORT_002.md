# Emo-AI Directive 002 — Master Experiment Report: Escalation Feedback Stability & Parameter Identifiability

**Engine Integrity (Pre-Directive 002 Baseline):** `5131031b660c6368`  
**Verified Regression + Property Test Suite:** `36 passed in 35.82s` (`pytest tests/ -v`)  
**Reproducible Artifacts:**
- Baseline Audit: `EXPERIMENT_DIRECTIVE_002_BASELINE.md`
- Investigation A: `FEEDBACK_STABILITY_ANALYSIS.md`, `results/metrics/d002_feedback_stability.json`, `results/plots/d002_feedback_stability.png`
- Investigation B & D: `PARAMETER_IDENTIFIABILITY_ANALYSIS.md`, `results/metrics/d002_identifiability_2x2.json`, `results/plots/d002_identifiability_2x2.png`
- Investigation C: `EXCITATION_PROTOCOL_DESIGN.md`, `experiments/excitation_protocols.py`
- New Regression & Hypothesis Suite: `tests/test_directive_002.py`

---

## 1. Executive Answer to Directive 002

1. **Can escalation feedback instability be resolved without changing the `B1` / 6-coordinate architecture?**  
   **Yes.** Replacing the unbounded multiplicative feedback law $(\lambda_0/(1+m_\lambda P),\,\kappa_0(1+m_\kappa P))$ (max gain amplification **$7.50\times$**, moderate-input equilibrium $E^*(0.28) = \mathbf{0.9031}$, discontinuous jump to $0.7600$ at $u=0.10$) with the opt-in **`ModulationLaw.BOUNDED_HILL`** law ($\delta_{\lambda,\max}=0.55, \delta_{\kappa,\max}=0.45, K_\lambda=0.35, K_\kappa=0.20$; max gain amplification **$2.32\times$**) stabilizes moderate-input equilibrium at **$E^*(0.28) = 0.7711$** (frozen $B$) / **$0.8306$** (gated $B$), eliminates the `u=0.10` cliff jump (`0.7600` $\to$ `0.5554`), preserves positive $\lambda(P) \ge 0.45\,\lambda_0 > 0$, maintains history divergence (`0.0587`), and logs `0` numerical clip events.
2. **Can parameter collinearity (`cond = 837.53`, 5 collinear pairs) be resolved through excitation design without changing the architecture?**  
   **Mostly yes, with one structural-practical caveat.** Moving from single-protocol `P0` to the D-/A-optimal 4-protocol suite **`Opt4 = [P1, P4, P5, P6]`** shrinks $\text{cond}(J)$ by **$17.5\times$** (`837.53` $\to$ **`47.73`**) on `ORIGINAL`, cuts collinear pairs from `5` to `1`, and lowers $\sigma=0.01$ parameter recovery error by **$6.0\times$** (`23.05%` $\to$ **`3.84%`**; worst parameter `11.30%`). Adding `P7` (`[P2, P3, P4, P5, P7]`) reaches `0` collinear pairs (`max|r| = 0.836`).
3. **What happens when BOTH fixes (`A + B`) are combined?**  
   The 2x2 study exposes a **genuine mathematical trade-off between feedback stabilization and latent-state observability**: bounding $(\lambda(P), \kappa(P))$ at $2.32\times$ with early Hill saturation attenuates how strongly latent $P(t)$ perturbs observable $E(t)$. Consequently, `A + B` (`BOUNDED_HILL + Opt4`) remains far better than Reference (`cond = 154.06` vs `837.53`; mean recovery error **`9.62%`** vs `23.05%`), **but** is $2.5\times$ less precise than `B` (`ORIGINAL + Opt4`, `3.84%`), with `alpha_down` (`19.96%` empirical error, `111.4%` asymptotic CI95) and `alpha_up` (`18.24%`) absorbing most of the observability loss.

---

## 2. Original vs. Stabilized Mathematical Equations (B1 Preserved)

Unchanged across all experiments (`E, B in [0,1]^6`, `P in [0,1]`, baseline isolated from `P`, provenance gating strictly enforced):
$$\frac{dE_i}{dt} = -\lambda_i(P)\,(E_i - B_i) + \kappa_i(P)\,u_i\,(1 - E_i)$$
$$\frac{dP}{dt} = \alpha_{\text{up}}\,\mathbb{I}_{\text{perm\_esc}}\,F_{\mathcal{I}}(R^+, u)\,(1 - P) - \alpha_{\text{down}}\,P$$

- **Original Modulation Law (`ModulationLaw.ORIGINAL`, default preserved):**
  $$\lambda_i(P) = \frac{\lambda_{i,0}}{1 + m_{\lambda,i} P}, \qquad \kappa_i(P) = \kappa_{i,0}\,(1 + m_{\kappa,i} P)$$
- **Recommended Stabilized Law (`ModulationLaw.BOUNDED_HILL`, opt-in):**
  $$\lambda_i(P) = \lambda_{i,0}\left(1 - \delta_{\lambda,\max,i}\frac{P}{K_\lambda + P}\right), \qquad \kappa_i(P) = \kappa_{i,0}\left(1 + \delta_{\kappa,\max,i}\frac{P}{K_\kappa + P}\right)$$
  with enforced invariant $\delta_{\lambda,\max,i} \in [0, 1)$, $K_\lambda, K_\kappa > 0$ (fixed structural priors `(0.35, 0.20)` during 7-parameter inference).

---

## 3. Summary of Experimental Evidence

### 3.1 Investigation A — Causal Feedback Ablation & Candidate Stabilization (`u = 0.28`, Frozen `B = 0.20`)
- Disabling $R^+$ feedback (`use_r_feedback=False`) drops $P^*(0.28)$ from `0.8882` to `0.4726`: **47% of steady escalation comes from the internal $E \to R^+ \to F \to P$ loop**.
- Halving $\alpha_{\text{up}}$ or doubling $\alpha_{\text{down}}$ still leaves $E^*(0.28) = 0.8911$.
- Disabling $m_\kappa$ drops $E^*$ by `-0.1017`; disabling $m_\lambda$ drops $E^*$ by `-0.1298` and cuts recovery $t_{1/2}$ from `37 s` to `14 s`.
- **`M3_bounded_hill`** reduces steady-state pinning (`0.9031` $\to$ `0.7711`), eliminates the `u = 0.10` cliff (`0.7600` $\to$ `0.5554`), and preserves distinct history divergence (`0.0587`) vs Arch `A` (`0.0000`).

### 3.2 Investigations B, C, D — 2x2 Matrix Summary (`Opt4 = [P1, P4, P5, P6]`)

| Condition | Feedback Law | Excitation | $\text{cond}(J)$ | $\sigma_{\min}$ | Collinear Pairs | Mean Err ($\sigma=0.005$) | Mean Err ($\sigma=0.010$) | Worst Param Err ($\sigma=0.010$) | Traj RMSE ($\sigma=0.010$) |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`Reference`** | `ORIGINAL` | `P0` | 837.53 | 0.00165 | 5 | 13.14% | 23.05% | 79.30% | 0.00564 |
| **`A`** | `BOUNDED_HILL` | `P0` | 1310.52 | 0.00097 | 8 | 17.63% | 42.81% | 227.36% | 0.00577 |
| **`B`** | `ORIGINAL` | `Opt4` | **47.73** | **0.05981** | **1** | **1.92%** | **3.84%** | **11.30%** | **0.00182** |
| **`A + B`** | `BOUNDED_HILL` | `Opt4` | **154.06** | **0.01710** | **1** | **4.66%** | **9.62%** | **28.71%** | **0.00183** |

---

## 4. Remaining Mathematical Limitations & Evidence-Based Recommendation

### Remaining Limitations Exposed (Not Masked)
1. **Persistent `alpha_up <-> theta_rel` Ridge ($r \approx +0.91\text{–}0.92$):** Because `simulation.py` resets `perm_esc = False` on zero-input steps and `shock_eta * u` drives $P$ unconditionally while active, `theta_rel` only enters when $R^+ > \theta_{\text{rel}}$ during driven pulses—leaving a partial compensation between $\alpha_{\text{up}}$ and $\theta_{\text{rel}}$ even on `Opt4`.
2. **Stabilization-vs-Observability Coupling:** Lowering modulation gains caps $E$ runaway but weakens the signal-to-noise ratio of latent $P(t)$ inside $E(t)$ observations (requiring either cleaner measurements $\sigma \le 0.005$, where `A+B` achieves `4.66%` mean error, or direct observation/readout of $P(t)$, which improves `BOUNDED_HILL` $\sigma_{\min}$ by `6.4x` to `0.1089`).
3. **Half-Saturation Priors:** Floating $(K_\lambda, K_\kappa)$ alongside $(\delta_{\lambda,\max}, \delta_{\kappa,\max})$ introduces a 9-parameter plateau-vs-slope collinearity (`cond = 211.80`, weakest singular weight `0.833` on `k_sat_kappa`); $(K_\lambda, K_\kappa)$ should stay fixed design constants.

### Recommendation
- **Existing `B1` architecture does NOT require replacing with `B2/B3/C` or adding extra state dimensions** to resolve Directive 001's numerical issues: **`B1` + `ModulationLaw.BOUNDED_HILL` (with fixed $K_\lambda=0.35, K_\kappa=0.20$) + multi-protocol calibration (`Opt4`)** resolves both the moderate-input feedback runaway and severe 5-pair collinearity within the existing 6-coordinate architecture.
- Only two narrow refinements warrant consideration in future directives, depending on deployment needs:
  1. If inference of $(\alpha_{\text{up}}, \alpha_{\text{down}}, \theta_{\text{rel}})$ from noisy (`sigma >= 0.01`) $E$-only trajectories under stabilized feedback must hit `<5%` worst-case error, pair `Opt4` with either higher-SNR averaging ($\sigma \le 0.005$) or an explicit observable/telemetry proxy of $P(t)$.
  2. Decide explicitly at the specification level whether `perm_esc` should remain strictly active-event-gated (preventing post-stimulus self-ignition) or latch while corroborated elevated $R^+$ decays (which would give $\theta_{\text{rel}}$ an observable off-stimulus signature).
