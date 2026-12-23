# Emo-AI Mathematical Specification

**Status:** Reference mathematical formalization for reproducible experimentation (`Directive 001`).  
**Primary Canonical Model:** Six separately represented, non-cancelling directional coordinates in $[0,1]^6$ with six adaptive baselines in $[0,1]^6$. Dynamical independence is conditional on architecture, permission gates, and coupling configuration.

---

## 1. Coordinate & State Definitions (Established Core)

Let the canonical directional coordinate index set be:
$$\mathcal{I} = \{+X,\; -X,\; +Y,\; -Y,\; +Z,\; -Z\}, \qquad |\mathcal{I}| = 6$$
arranged conceptually as three paired axes $\mathcal{A} = \{X, Y, Z\}$ where axis $X = (+X, -X)$, $Y = (+Y, -Y)$, $Z = (+Z, -Z)$.

### 1.1 Primary State & Baseline
* **Primary Activation Vector:** $\mathbf{E}(t) \in [0, 1]^6$
* **Adaptive Baseline Vector:** $\mathbf{B}(t) \in [0, 1]^6$

**Non-Cancellation Invariant:** Opposing coordinates $(E_{+k}, E_{-k})$ are separately represented values in $[0,1]^2$ and never cancel in stored state. This does not assert that all supported architectures are dynamically independent. Subtraction $S_k = E_{+k} - E_{-k}$ may only exist as an explicit, non-destructive read-only diagnostic summary; it never replaces $(E_{+k}, E_{-k})$ and never feeds back into state dynamics.

### 1.2 Relative Expression & Boundary Handling (`UNRESOLVED-01`)
For each coordinate $i \in \mathcal{I}$:
$$D_i(t) = E_i(t) - B_i(t) \in [-1, 1]$$

Documented directional headroom ratios (`PDF §3.1`):
$$R_i^+(t) = \begin{cases} \dfrac{E_i(t) - B_i(t)}{1 - B_i(t)} & \text{if } E_i(t) > B_i(t) \text{ and } B_i(t) < 1 \\ 0 & \text{otherwise} \end{cases}$$
$$R_i^-(t) = \begin{cases} \dfrac{B_i(t) - E_i(t)}{B_i(t)} & \text{if } E_i(t) < B_i(t) \text{ and } B_i(t) > 0 \\ 0 & \text{otherwise} \end{cases}$$

**Boundary Analysis & Policies Exposed:**
* At $B_i = 1.0$, upward headroom $(1 - B_i) = 0$. Since $E_i \in [0,1]$, $E_i > B_i$ is impossible; $R_i^+$ is defined as **0.0** (zero upward excursion possible), **never** `NaN` or `inf`, and an explicit flag `zero_positive_headroom = True` is emitted.
* At $B_i = 0.0$, downward headroom $B_i = 0$. Since $E_i \in [0,1]$, $E_i < B_i$ is impossible; $R_i^-$ is defined as **0.0**, with `zero_negative_headroom = True`.
* **Sensitivity Pathology Tested (`UNRESOLVED-01`):** For $B_i \in (1-\delta, 1)$ (e.g., $B_i = 0.99$), a tiny perturbation $\Delta E_i = +0.005$ yields $R_i^+ = 0.50$ while $\Delta E_i = -0.005$ yields $R_i^- = 0.00505$ ($99\times$ gain asymmetry). The engine isolates three selectable policies so fuzzers can quantify this effect:
  1. `STRICT_EXACT` (exact PDF formula with safe $0/0 \to 0.0$ endpoint definition when $E_i = B_i$).
  2. `CLAMPED_BASELINE` (baselines constrained to $[b_{\min}, b_{\max}] \subset (0,1)$, e.g. $[0.05, 0.95]$; **note:** $D_i = E_i - B_{\text{eff},i}$ uses clamped $B_{\text{eff}}$, which differs from raw $E_i - B_i$ if a `FROZEN` state starts outside $[b_{\min}, b_{\max}]$, while non-`FROZEN` policies hard-clamp $B_{\text{next}}$ into $[b_{\min}, b_{\max}]$ unconditionally on every step and log `clip_events`).
  3. `EPSILON_REGULARIZED` (denominator $\max(1 - B_i, \varepsilon)$ with finite $\varepsilon > 0$ explicitly logged, noting this breaks strict `[0,1]` scaling near endpoints).

Derived non-destructive excursion summaries per coordinate:
* Active upward excursion: $R_i^+ \in [0, 1]$
* Active downward excursion: $R_i^- \in [0, 1]$
* Signed relative excursion (per single coordinate, NOT cross-pole): $r_i = R_i^+ - R_i^- \in [-1, 1]$
* Axis conflict / ambivalence metric: $C_k = \min(E_{+k}, E_{-k}) \in [0, 1]$ for $k \in \{X, Y, Z\}$

---

## 2. Provenance & Evidence Gating (`UNRESOLVED-04`)

Each incoming event $e$ carries explicit metadata:
* `timestamp`: $t \in \mathbb{R}_{\ge 0}$
* `source_type`: $\in \{\text{EXTERNAL\_OBSERVED}, \text{SUBJECT\_REPORTED}, \text{MODEL\_GENERATED}\}$
* `evidence_type`: $\in \{\text{SENSOR}, \text{TOOL\_LOG}, \text{HUMAN\_CORROBORATED}, \text{SELF\_APPRAISAL}, \text{SYNTHETIC}\}$
* `raw_appraisal`: $\mathbf{a} \in [0, 1]^6$ (directional impulse magnitudes)
* `quality`: $q \in [0, 1]$
* `confidence`: $c \in [0, 1]$
* `uncertainty`: $\sigma \in [0, 1]$
* `corroborated`: $\text{bool}$

**Core Anti-Feedback Law (`STRICT_CORROBORATED`, default):**
An event is rejected (`permitted_for_primary = permitted_for_escalation = permitted_for_baseline = False`) if:
- $\text{source\_type} = \text{MODEL\_GENERATED}$ and not `corroborated`, **or**
- `quality < min_quality` (default `0.25`), `confidence < min_confidence` (default `0.25`), or `uncertainty > max_uncertainty` (default `0.85`).

For accepted events:
- `permitted_for_primary = True`
- `permitted_for_escalation = bool(corroborated)` (uncorroborated `EXTERNAL_OBSERVED` / `SUBJECT_REPORTED` events drive $E(t)$ only, never $P(t)$ or $B(t)$)
- `permitted_for_baseline = bool(corroborated and source_type != MODEL_GENERATED and quality >= 0.5 and confidence >= 0.5)`

Effective validated impulse on coordinate $i$:
$$u_i(e) = g_{\text{primary}}(e) \cdot q \cdot c \cdot (1 - \sigma) \cdot a_i$$
*(An ablation mode `UNFILTERED_CONTROL` sets all three permissions to `True` explicitly as a negative control only; `BINARY_TRUSTED_ONLY` sets $w = 1.0$ for accepted events.)*

---

## 3. Primary Coordinate Dynamics (`Architecture A`, Baseline Core)

To guarantee exact $\Delta t$-invariance across irregular timestamps while preserving boundedness in $[0,1]^6$ (`UNRESOLVED-03`), the reference primary engine models each coordinate $i \in \mathcal{I}$ via a bounded continuous-time leaky integrator:
$$\frac{dE_i}{dt} = -\lambda_{i,0}\,\big(E_i(t) - B_i(t)\big) + \kappa_{i,0}\,u_i(t)\,\big(1 - E_i(t)\big) + \sum_{j \ne i} \beta_{ij}\,E_j(t)\,\big(1 - E_i(t)\big)$$
* **Established Parameters:** $\lambda_{i,0} > 0$ (recovery rate back to baseline $B_i$), $\kappa_{i,0} > 0$ (input sensitivity), $\beta_{ij}$ (cross-coordinate coupling, **default `0.0`** per `UNRESOLVED-05`).
* **Domain Invariance Proof:**
  * At $E_i = 0$ (with $B_i \ge 0, u_i \ge 0, \beta_{ij} \ge 0$): $\dot{E}_i \ge \lambda_{i,0} B_i \ge 0$.
  * At $E_i = 1$: $(1 - E_i) = 0 \implies \dot{E}_i = -\lambda_{i,0}(1 - B_i) \le 0$.
  * Therefore $E_i(t) \in [0, 1]$ is positively invariant for all $t \ge 0$ when $\beta_{ij} \ge 0$ (and if negative inhibitory coupling $\beta_{ij} < 0$ is enabled experimentally, we multiply by $E_i$ to guarantee $\dot{E}_i \ge 0$ at $E_i=0$).
* **Exact Analytical Update (for piecewise-constant $u_i, B_i$ over step $\Delta t$, when $\beta_{ij} = 0$):**
  Let $k_{\text{eff}} = \lambda_{i,0} + \kappa_{i,0} u_i$ and equilibrium $E_i^* = \frac{\lambda_{i,0} B_i + \kappa_{i,0} u_i}{k_{\text{eff}}}$. Then:
  $$E_i(t + \Delta t) = E_i^* + \big(E_i(t) - E_i^*\big)\,e^{-k_{\text{eff}}\Delta t}$$
  This gives an **exact reference benchmark** against Fixed-Step Euler and RK45.

---

## 4. Adaptive Baseline Dynamics (`UNRESOLVED-02`)

Because the primary specification does not freeze a baseline ODE (`UNRESOLVED-02`), baseline migration is strictly separated from both immediate activation and escalation pressure, and gated by corroboration/duration/uncertainty:
$$\frac{dB_i}{dt} = g_{\text{base}}(t)\,\frac{1}{\tau_{B,i}}\,\big(E_i(t) - B_i(t)\big) - \frac{1}{\tau_{\text{anchor},i}}\,\big(B_i(t) - B_{i,0}\big)$$
where:
* $\tau_{B,i} \gg 1/\lambda_{i,0}$ (slow timescale, e.g., $20\times$–$100\times$ slower than $E_i$).
* $g_{\text{base}}(t) \in \{0, 1\}$ requires: corroborated/trusted evidence only, minimum sustained duration above hysteresis threshold, confidence $\ge c_{\min}$, and uncertainty $\le \sigma_{\max}$.
* Optional weak anchor $\tau_{\text{anchor},i}$ (`inf` disables anchor; finite value prevents permanent extreme saturation).
* Baseline $B_i(t)$ is **never** directly driven by escalation state $P(t)$ (`Directive §3.3`).

---

## 5. Experimental Escalation Architectures (Stage 4 Hypotheses)

All escalation variables are bounded in $[0, 1]$ and strictly separated from $B(t)$.

### 5.1 Escalation Driving Signal $F(t)$ (Ablatable Components & Active-Corroborated Gate)
For any coordinate subset $S \subseteq \mathcal{I}$ (global $S = \mathcal{I}$; axis $S = \{+k, -k\}$; single coordinate $S = \{i\}$):
$$F_S(t) = \sum_{i \in S} w_i \cdot \max\!\big(0,\, R_i^\uparrow(t) - \theta_i\big)^p + \eta \sum_{i \in S} u_i^{\text{esc}}(t) + \gamma_{\text{co}} \sum_{\substack{j, k \in S \\ j < k}} R_j^\uparrow(t)\,R_k^\uparrow(t)$$
where:
* $u_i^{\text{esc}}(t)$ aggregates **only** impulses from active events whose provenance decision grants `permitted_for_escalation = True` (preventing uncorroborated sibling impulses from piggybacking on an overlapping corroborated event). Primary state $E(t)$ uses the separate accepted-primary vector `u_step` (excluding rejected/quarantined events).
* Escalation permission is coordinate-local. Define $\mathcal{I}_{\mathrm{esc}}(t)$ as the coordinates receiving positive effective impulse from active events whose provenance decision grants `permitted_for_escalation = True`. The drive for a state covering subset $S$ is evaluated only over $S \cap \mathcal{I}_{\mathrm{esc}}(t)$. A corroborated +X event therefore cannot unlock R-feedback generated by uncorroborated -Z input.
* Baseline permission is also coordinate-local: $g_{\mathrm{base},i}(t)=1$ only when coordinate $i$ receives positive effective impulse from an active baseline-permitted event. Each coordinate has its own dwell accumulator $\tau_{B,i}$; it advances only while its own permission and displacement gates are both satisfied, otherwise it resets to zero.
* For every architecture, uncorroborated events may drive accepted primary activation $E(t)$ under the provenance policy, but cannot contribute their own $R_i^+$ or impulse to escalation drive. B1/C retain one shared P state and B2 retains one state per opposing pair; coordinate-local evidence gates do not make those architectures dynamically independent.
* Ablation flags allow turning off relative threshold ($p=1, \theta=0$), direct shock ($\eta=0$), or coincidence ($\gamma_{\text{co}}=0$) independently. `UNFILTERED_CONTROL` remains strictly a negative control.

### 5.2 Architecture B1 — One Global Continuous Escalation State $P(t) \in [0, 1]$
$$\frac{dP}{dt} = \alpha_{\text{up}}\,g_{\text{esc}}(t)\,F_{\mathcal{I}}(t)\,\big(1 - P(t)\big) - \alpha_{\text{down}}\,P(t)$$
Stabilized default (`P3`, `ModulationLaw.BOUNDED_HILL` with $\delta_{\lambda,\max}=0.50$, $\delta_{\kappa,\max}=0.60$, $K_\lambda=0.35$, $K_\kappa=0.25$, $n=1.0$; asymptotic $P \to \infty$ gain ceiling $= 3.20\times$, realized at $P = 1.0$ $= 2.3496\times$; historical `ORIGINAL` remains selectable for reproduction):
$$\lambda_i(P) = \lambda_{i,0}\left(1 - \delta_{\lambda,\max}\frac{P^n}{K_\lambda^n + P^n}\right), \qquad \kappa_i(P) = \kappa_{i,0}\left(1 + \delta_{\kappa,\max}\frac{P^n}{K_\kappa^n + P^n}\right)$$

### 5.3 Architecture B2 — Three Axis-Level Escalation States $\mathbf{P}(t) = [P_X, P_Y, P_Z] \in [0, 1]^3$
For each axis $k \in \{X, Y, Z\}$ with coordinate pair $S_k = \{+k, -k\}$:
$$\frac{dP_k}{dt} = \alpha_{\text{up},k}\,g_{\text{esc}}(t)\,F_{S_k}(t)\,\big(1 - P_k(t)\big) - \alpha_{\text{down},k}\,P_k(t)$$
Both $+k$ and $-k$ on axis $k$ are modulated by $P_k(t)$ via $(\lambda_{\pm k}(P_k), \kappa_{\pm k}(P_k))$, without cross-contaminating unrelated axes.

### 5.4 Architecture B3 — Six Directional Escalation States $\mathbf{P}(t) \in [0, 1]^6$
For each individual coordinate $i \in \mathcal{I}$:
$$\frac{dP_i}{dt} = \alpha_{\text{up},i}\,g_{\text{esc}}(t)\,F_{\{i\}}(t)\,\big(1 - P_i(t)\big) - \alpha_{\text{down},i}\,P_i(t)$$
Modulates only coordinate $i$ via $(\lambda_i(P_i), \kappa_i(P_i))$.

### 5.5 Architecture C — Hybrid Operating-Mode System ($P(t) + m(t) \in \{0, 1\}$)
Retains global continuous pressure $P(t) \in [0, 1]$ plus discrete mode $m(t) \in \{0, 1\}$ and dwell timer $\tau_{\text{dwell}}$:
* **Transition $0 \to 1$:** $g_{\text{esc}}(t)=1$ and $P(t) \ge \theta_{\text{on}}$ sustained for $\tau_{\text{dwell}} \ge T_{\text{enter}}$ (or $P(t) \ge \theta_{\text{crit}}$ immediate shock).
* **Transition $1 \to 0$:** $P(t) \le \theta_{\text{off}}$ ($\theta_{\text{off}} < \theta_{\text{on}}$) sustained for $\tau_{\text{cool}} \ge T_{\text{exit}}$.
* **Mode-Dependent Dynamics:** Applies the selected `ModulationLaw` (default `BOUNDED_HILL`, see §5.2), then in `mode == 1` multiplies by `mode1_lambda_scale` (`0.55`) and `mode1_kappa_scale` (`1.40`) — giving realized gain ratio `5.9833x` at `P = 1.0` (`8.1455x` asymptotic ceiling) — plus optional mode-1 temporary attractor offset $B_{\text{eff},i}^{(1)} = \operatorname{clip}(B_i + \Delta B_i^{(1)}, 0, 1)$ (without modifying $B_i$ itself) and mode-1 cross-coordinate coupling $W_{ij}^{(1)}$.


## 6. Coordinate independence and provenance isolation boundary

The six coordinates are separately stored and non-cancelling. They are not unconditionally independent: B1 and C use one shared escalation state across all six coordinates; B2 shares one escalation state within each opposing pair; and nonzero primary coupling $\beta$ or mode-1 coupling $W$ can directly link coordinates.

The strict six-coordinate isolation contract is available only for B3 with `SimulationConfig(require_coordinate_independence=True)`. That configuration rejects any architecture other than B3 and rejects any nonzero entry in `PrimaryConfig.beta_coupling` or `EscalationConfig.mode1_coupling`.

**Testable rule:** If an event changes only coordinate $i$, then the complete $E_j(t)$, $B_j(t)$, and $P_j(t)$ trajectories for every $j \ne i$ must match an otherwise identical no-event control run. This is tested for all six input coordinates and all four integration methods with R-feedback enabled.

Permission isolation is a separate invariant and applies to every architecture: only coordinates with active, provenance-permitted, positive effective impulse may contribute their own impulse or $R_i^+$ feedback to escalation. Shared B1/C or pairwise B2 state topology remains shared, but an unrelated uncorroborated coordinate cannot piggyback on another coordinate's permission.
