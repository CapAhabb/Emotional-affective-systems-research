# Emo-AI Directive 002 — Multi-Protocol Excitation Design (Investigation C)

**Implementation:** `experiments/excitation_protocols.py` & `experiments/identifiability_analysis.py`  
**Evidence Source:** `results/metrics/d002_identifiability_2x2.json`  
**Visual Reference:** `results/plots/d002_identifiability_2x2.png` (Panel 3)

---

## 1. Controlled Excitation Protocol Library (`P1`–`P7`)

All protocols operate on the 6-coordinate `B1` model (`E_0 = 0.20, B_0 = 0.20`, `FROZEN` baseline to isolate primary-escalation dynamics cleanly), observing only $E_{+X}(t)$ (`P` strictly latent):

| ID | Stimulus Schedule & Initial State | Samples ($n$) | Intended Parameter Isolation |
| :--- | :--- | :---: | :--- |
| **`P0_BASELINE_SINGLE`** | 2 pulses (`[0,20]@0.80`, `[45,60]@0.55`), `0..120 s` every `5 s` | 25 | Directive 001 baseline benchmark |
| **`P1_BRIEF_HIGH`** | Short `5 s` pulse `@0.95`, dense `1 s` sampling `0..20 s` + `4 s` tail to `80 s` | 36 | Linear $\kappa_0$ onset slope & early un-escalated $\lambda_0$ |
| **`P2_SUSTAINED_MODERATE`** | Sustained `120 s` pulse `@0.28` + `60 s` tail, `5 s` sampling to `180 s` | 37 | Coupled $(E^*, P^*)$ equilibrium & steady gain $\kappa/\lambda$ |
| **`P3_REPEATED_PULSES`** | 5 pulses (`10 s` on, `15 s` off) `@0.55`, `4 s` sampling to `160 s` | 41 | Accumulation $\alpha_{\text{up}}$, inter-pulse retention, $(1-P)$ saturation |
| **`P4_VARIABLE_AMPLITUDE`** | Staircase `[0.08, 0.22, 0.48, 0.88]` (each `15 s` on, `15 s` off), `3 s` sampling to `140 s` | 47 | Straddles $\theta_{\text{rel}} = 0.30$ to separate linear gain from threshold onset |
| **`P5_ESCALATION_RECOVERY`** | `35 s` drive `@0.85` followed by `145 s` zero-input recovery (`4 s` tail sampling) | 44 | Slow decay tail $\alpha_{\text{down}}$ and recovery slowing ($m_\lambda / \delta_{\lambda,\max}$) |
| **`P6_INITIAL_P_VARIATION`** | Identical $(E_0, B_0) = 0.20$ with **$P(0) = 0.65$** and `12 s` probe `@0.45` (`[10,22]`) | 31 | Isolates $(m_\lambda, m_\kappa, \alpha_{\text{down}})$ independently of $\alpha_{\text{up}}, \theta_{\text{rel}}$ |
| **`P7_IRREGULAR_TIMING`** | 5 randomized durations/gaps (`seed=2026`), 40 nonuniform sample times over `150 s` | 40 | Robustness to realistic asynchronous interaction intervals |

---

## 2. Single-Protocol Identifiability Comparison

| Protocol | `ORIGINAL`: $\text{cond}(J)$ | `ORIGINAL`: $\sigma_{\min}$ | `ORIGINAL`: D-opt | `ORIGINAL`: `|r|>0.85` Pairs | `BOUNDED_HILL`: $\text{cond}(J)$ | `BOUNDED_HILL`: $\sigma_{\min}$ | `BOUNDED_HILL`: D-opt | `BOUNDED_HILL`: `|r|>0.85` Pairs |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `P0_BASELINE_SINGLE` | 837.53 | 0.00165 | -44.86 | 5 | 1310.52 | 0.00097 | -50.53 | 8 |
| `P1_BRIEF_HIGH` | 105155.55 | 0.00001 | -72.22 | 10 | 23671.67 | 0.00005 | -69.92 | 6 |
| `P2_SUSTAINED_MODERATE` | 235.70 | 0.00591 | -35.02 | 4 | 642.96 | 0.00235 | -42.37 | 8 |
| `P3_REPEATED_PULSES` | 670.43 | 0.00280 | -35.35 | 2 | 1963.30 | 0.00089 | -41.91 | 6 |
| **`P4_VARIABLE_AMPLITUDE`** | **249.96** | **0.00670** | **-34.37** | 2 | **372.99** | **0.00424** | **-37.64** | **1** |
| `P5_ESCALATION_RECOVERY` | 7101.32 | 0.00022 | -50.39 | 15 | 15306.59 | 0.00008 | -58.49 | 21 |
| `P6_INITIAL_P_VARIATION` | 45609.98 | 0.00003 | -72.75 | 6 | 106013.95 | 0.00001 | -86.29 | 13 |
| **`P7_IRREGULAR_TIMING`** | **268.29** | 0.00594 | -37.35 | **0** ($\max|r|=0.755$) | 366.11 | 0.00399 | -40.83 | **1** |

### Single-Protocol Insights
- Specialist probes (`P1`, `P5`, `P6`) are severely ill-conditioned *in isolation* (`cond = 7,101` to `106,014`) because each excites only a subset of modes.
- **`P4_VARIABLE_AMPLITUDE`** is the single best D-, A-, and E-optimal individual protocol on both laws because its amplitude staircase (`0.08 -> 0.88`) probes below, near, and above $\theta_{\text{rel}} = 0.30$ in one run.
- **`P7_IRREGULAR_TIMING`** achieves **zero collinear pairs (`max|r| = 0.7549`)** on `ORIGINAL` because varied pulse widths and rest gaps break fixed-duty-cycle phase locking, though its overall Fisher volume (`D-opt = -37.35`) is smaller than multi-protocol combinations.

---

## 3. Exact Combinatorial Optimal Subset Search ($2^7 - 1 = 127$ Subsets)

### `ORIGINAL` Law — Optimal Protocol Subsets by Size $k \in \{1..7\}$

| Size | D-Optimal Subset ($\max \log\det J^\top J$) | $\text{cond}$ | $\sigma_{\min}$ | D-opt | A-opt ($\text{tr}(J^\top J)^{-1}$) | Collinear | E-Optimal Subset ($\max \sigma_{\min}$) | $\text{cond}$ | $\sigma_{\min}$ |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| 1 | `[P4]` | 249.96 | 0.00670 | -34.37 | 33091.6 | 2 | `[P4]` | 249.96 | 0.00670 |
| 2 | `[P4, P6]` | 86.65 | 0.02464 | -23.06 | 2626.0 | 3 | `[P2, P3]` | 92.49 | 0.02525 |
| 3 | `[P3, P4, P6]` | 70.82 | 0.04006 | -19.22 | 1178.2 | 3 | `[P2, P5, P7]` | 52.26 | 0.04944 |
| **4** | **`[P1, P4, P5, P6]` (`Opt4`, also A-opt)** | **47.73** | **0.05981** | **-16.36** | **570.9** | **1** | `[P4, P5, P6, P7]` | 49.92 | 0.06087 |
| 5 | `[P1, P3, P4, P5, P6]` | 51.56 | 0.06607 | -14.66 | 470.8 | 1 | `[P2, P3, P4, P5, P7]` | 52.86 | **0.06761** (**0 col**) |
| 6 | `[P1, P2, P3, P4, P5, P6]` | 50.50 | 0.07285 | -13.49 | 394.5 | 1 | `[P2, P3, P4, P5, P6, P7]` | 51.78 | 0.07383 |
| 7 | `All7` (`P1..P7`) | 53.16 | 0.07537 | -12.64 | 349.4 | 1 | `All7` (`P1..P7`) | 53.16 | 0.07537 |

### `BOUNDED_HILL` Law — Optimal Protocol Subsets by Size $k \in \{1..7\}$

| Size | D-Optimal Subset | $\text{cond}$ | $\sigma_{\min}$ | D-opt | A-opt | Collinear | E-Optimal Subset | $\text{cond}$ | $\sigma_{\min}$ |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| 1 | `[P4]` | 372.99 | 0.00424 | -37.64 | 79997.0 | 1 | `[P4]` | 372.99 | 0.00424 |
| 2 | `[P2, P4]` | 246.90 | 0.00884 | -29.63 | 16214.6 | 2 | `[P3, P4]` | 195.14 | 0.01208 |
| 3 | `[P3, P4, P6]` | 144.66 | 0.01845 | -25.68 | 5531.9 | 3 | `[P2, P3, P5]` | 120.72 | 0.02159 |
| 4 | `[P1, P3, P4, P6]` | 152.78 | 0.01921 | -22.80 | 4010.3 | 1 | `[P2, P3, P4, P5]` | 121.63 | 0.02498 |
| 5 | `[P1, P2, P3, P4, P6]` | 152.66 | 0.02160 | -21.29 | 3174.2 | 1 | `[P2, P3, P4, P5, P6]` | 125.47 | 0.02624 |
| 6 | `[P1, P2, P3, P4, P6, P7]` | 158.99 | 0.02267 | -20.17 | 2691.1 | 1 | `[P2..P7]` | 133.48 | 0.02698 |
| 7 | `All7` (`P1..P7`) | 139.69 | 0.02715 | -19.24 | 2008.4 | 1 | `All7` (`P1..P7`) | 139.69 | 0.02715 |

### Minimal High-Identifiability Suite Recommendation
**`Opt4 = [P1_BRIEF_HIGH, P4_VARIABLE_AMPLITUDE, P5_ESCALATION_RECOVERY, P6_INITIAL_P_VARIATION]`** (158 total scalar observations across 4 orthogonal experiments) captures virtually all conditioning gains (`cond = 47.73` on `ORIG`, actually better conditioned than `All7` at `53.16`, and simultaneously D- and A-optimal for `ORIG`). Note also that if an experiment strictly forbids varying initial hidden state $P(0)$ (`P6`), the 5-protocol E-optimal suite **`[P2, P3, P4, P5, P7]`** achieves **`0` collinear pairs (`max|r| = 0.8363`)** on `ORIGINAL` using zero-$P(0)$ experiments alone.
