# Emo-AI Specification Audit (Stage 1)

**Sources Inspected:**
1. `Emo_AI_Master_Detail_Specification_Michael_E_Anderson_AIL.pdf` (Concept Specification v0.1, 14 pp.)
2. `docs/Emo_AI_Theoretical_Architecture_Notes.md` (18 sections, Hypotheses H1–H11)
3. `docs/Emo_AI_Computational_Embodiment_and_Dynamical_Correspondence.md` (13 sections, Hypotheses CE-H1–CE-H6)

This audit separates established specifications from unresolved questions and cross-document conflicts. **Conflicting definitions are not silently harmonized; they are flagged and isolated behind explicit configuration interfaces.**

---

## 1. Established Design Decisions

| ID | Decision | Primary Source |
| :--- | :--- | :--- |
| `ED-01` | **Six separately represented, non-cancelling directional coordinates** arranged as 3 paired conceptual axes (`+X, -X, +Y, -Y, +Z, -Z`), each bounded in `[0.0, 1.0]`. | PDF §§1, 2.1, 9 |
| `ED-02` | **Strict non-cancellation:** Opposing coordinates (e.g., `+X = 0.85`, `-X = 0.75`) remain simultaneously active and must never be replaced by a signed subtraction (`0.10`). | PDF §§1, 2.1; Notes §2.2; Embodiment §8 |
| `ED-03` | **Subject-relative adaptive baseline (local zero):** Each coordinate maintains a resting baseline `B_i in [0.0, 1.0]` representing resting disposition, distinct from immediate activation `E_i`. | PDF §§1, 2, 3, 9 |
| `ED-04` | **Three distinct coordinate quantities:** Absolute state `E_i`, baseline `B_i`, and relative expression (`D_i`, `R_i^+`, `R_i^-`) must all remain separately recoverable. | PDF §§3.1, 9 |
| `ED-05` | **Timescale separation:** Immediate activation moves and decays rapidly; EmoEcho persistence/reinforcement operates at medium timescale; baseline migration operates slowly under corroborated evidence. | PDF §4; Notes §3.4 |
| `ED-06` | **Epistemic provenance isolation:** Observations pass through validation/corroboration/uncertainty before becoming accepted evidence. Model-generated interpretations (`R(t)`) cannot silently promote themselves into independent evidence (`X(t+1)`). | Notes §§1, 8, 9; Embodiment §§3, 9 |
| `ED-07` | **Atomic state snapshot:** Derived relative calculations must read `E(t)`, `B(t)`, epoch/sequence, and provenance from the same atomic snapshot. | Notes §4 |
| `ED-08` | **Observer-window awareness:** Multi-resolution / multi-window observations carry explicit start/end timestamps and resolution metadata. | Notes §5 |

---

## 2. Mathematical Definitions Already Documented

1. **Raw displacement:**
   $$D_i = E_i - B_i$$
   *(PDF §3.1)*
2. **Directional headroom normalization:**
   $$R_i^+ = \frac{E_i - B_i}{1 - B_i} \quad (E_i \ge B_i), \qquad R_i^- = \frac{B_i - E_i}{B_i} \quad (E_i < B_i)$$
   *(PDF §3.1)*
3. **Summary temporal metrics (EmoEcho descriptive statistics):**
   - Within-subject variability: $SD_i = \text{std}(E_i)$ *(Notes §6)*
   - Instability: $RMSSD_i = \sqrt{\text{mean}((E_i(t) - E_i(t-1))^2)}$ *(Notes §6)*
   - First-approximation inertia (discrete AR(1)): $E_i(t) = \alpha_i + \phi_i E_i(t-1) + \varepsilon$ *(Notes §6)*
   - Cross-dimensional coupling form: $E_i(t+1) = \dots + \beta_{ij} E_j(t)$ *(Notes §6 — explicitly marked "must be learned or tested rather than assumed")*
4. **Candidate 2nd-order embodiment dynamics (marked explicit *research form*, not established law):**
   $$M(E,Z)\ddot{E} + C(E,Z)\dot{E} + \nabla V(E,B,Z) = F_{\text{appraisal}}(t) + \varepsilon(t)$$
   *(Embodiment §7)*
5. **Memory eligibility conceptual form:**
   $$\text{memory\_eligibility} = \text{provenance\_quality} \times \text{validation\_strength} \times \text{confidence} \times \text{significance} \times \text{corroboration} \times \text{temporal\_relevance}$$
   *(Notes §9 — explicitly marked "precise function is a research question")*

---

## 3. Conflicting or Ambiguous Documentation

### `CONFLICT-01` — Six Coordinates vs. Twelve Channels Across Documents
* **PDF (v0.1, §§1, 2.1, 9):** Defines **3 paired axes ($X, Y, Z$) $\rightarrow$ 6 separately represented directional coordinates** (`+x, -x, +y, -y, +z, -z`) in $[0,1]^6$, with 6 baselines in `AffectiveState.baseline`.
* **Theoretical Architecture Notes (§§2.1, 2.2, 4):** Writes `E(t) = [e1..e6]` AND `A(t) = [A1+, A1-, ..., A6+, A6-]` (**12 bounded values**, `directional_activation[6][2]`), while writing `B(t) = [b1..b6]` (6 values) in §3.1.
* **Directive Resolution:** Per Coding Directive 001 §2–3, **the canonical 6-coordinate model `[+X, -X, +Y, -Y, +Z, -Z]` is preserved**. We do not introduce 12 primary coordinates.

### `CONFLICT-02` — PDF Figure 1 Signed 3D Plot vs. `[0, 1]^6` Unipolar Coordinates
* **PDF Figures (pp. 1, 4):** Plot a 3D Cartesian grid spanning `[-1.00, +1.00]` on `X, Y, Z`.
* **PDF Text (§§1, 2.1, 9):** Explicitly defines all 6 directions as separately represented `[0.0, 1.0]` activations that cannot cancel (`+X=0.85, -X=0.75`).
* **Analysis:** A single point in `[-1, 1]^3` cannot represent simultaneous `+X=0.85, -X=0.75` (that collapses to `+0.10`, a lossy projection with a 3D nullspace). The mathematical state space is `[0, 1]^6`.

### `CONFLICT-03` — Discrete Fixed-Step AR(1) vs. Continuous ODE vs. Irregular Timestamps
* `Notes §6` writes a fixed-lag AR(1) (`E_i(t) = alpha_i + phi_i E_i(t-1) + error`), whereas `Embodiment §7` writes a continuous 2nd-order ODE (`M E'' + C E' + grad V = F`) and `Notes §5` emphasizes multi-resolution irregular observation windows.
* A fixed-lag `phi_i` behaves inconsistently under irregular `dt` (e.g., `0.1s` vs `60s`). Both exact continuous-time exponential recovery and discrete-step integration must be isolated and compared cleanly.

### `CONFLICT-04` — AIL Shorthand Polarity vs. Unipolar Coordinates
* `PDF §8.4` includes `TRUST-.20` (signed negative delta on a named construct) and `FEAR.50` (polarity omitted). AIL is a transport shorthand; the mathematical engine operates strictly on the 6-coordinate `[0,1]` representation.

---

## 4. Unresolved Mathematical Questions (Isolated Behind Interfaces)

| ID | Unresolved Area | Why It Is Unresolved | Laboratory Isolation Strategy |
| :--- | :--- | :--- | :--- |
| `UNRESOLVED-01` | **Boundary behavior of `R_i^+`, `R_i^-` at `B_i = 1` and `B_i = 0`** | `PDF §3.1` divides by `(1 - B_i)` and `B_i` without specifying `B_i = 1` or `B_i = 0`, nor addressing extreme gain amplification near `0` or `1`. | Isolate behind `BoundaryPolicy` enum (`STRICT_ZERO_HEADROOM` returning `0.0` at exact zero headroom and flagging zero-headroom state vs. `CLAMPED_BASELINE` vs. `REGULARIZED_EPSILON`), tested explicitly in `test_coordinates.py` and fuzzers. |
| `UNRESOLVED-02` | **Baseline migration law (`dB_i/dt`)** | `PDF §4.1` and `Notes §3.4` give gating criteria (duration, evidence quality, confidence, return behavior, hysteresis) and a qualitative example (`0.80 -> 0.55`), **not** a closed-form ODE. | Isolate behind `BaselineUpdateModel` interface (`GatedSlowEMA` vs. `BoundedAllostaticAnchor` vs. `FrozenBaseline`), strictly decoupled from immediate activation and escalation state. |
| `UNRESOLVED-03` | **Primary coordinate dynamical order (1st-order leaky vs. 2nd-order damped)** | `PDF §4` describes fast reaction + EmoEcho decay/reinforcement; `Notes §6` uses AR(1); `Embodiment §7` explores 2nd-order `M, C, V`. | Default primary reference engine to an exact, transparent **1st-order continuous-time leaky integrator** (plus optional experimental 2nd-order / AR(1) comparison in numerical/model suites). |
| `UNRESOLVED-04` | **Evidence-to-stimulus weighting `u_i(t)`** | `Notes §§1, 9, 13` define epistemic states and conceptual eligibility product, without a unique formula mapping `(source_type, confidence, uncertainty, corroboration)` to `u_i(t)`. | Isolate behind configurable `ProvenanceGatePolicy` (`STRICT_CORROBORATED_ONLY`, `WEIGHTED_CONFIDENCE_UNCERTAINTY`, `NAIVE_UNFILTERED_CONTROL` for negative ablation). |
| `UNRESOLVED-05` | **Cross-coordinate coupling `beta_ij`** | `Notes §6` notes coupling may exist and must be tested rather than assumed. | Default `beta_ij = 0` removes direct primary coupling only; architecture-level shared escalation state can still couple coordinates. Strict six-coordinate dynamical independence additionally requires B3 and zero mode-1 W coupling. |
| `UNRESOLVED-06` | **Escalation architectures (`B1, B2, B3, C`)** | Proposed extensions; driving signal `F(t)`, modulation laws, hysteresis thresholds, and dimensionality (`1` vs `3` vs `6`) are all unvalidated hypotheses. | Implemented strictly in `escalation.py` separate from `primary_dynamics.py`, evaluated against `Architecture A` baseline. |

---

## 5. Proposed Extensions (Explicitly Not Established Specification)
1. **Architecture B1:** 1 global continuous escalation pressure $P(t) \in [0, 1]$.
2. **Architecture B2:** 3 axis-level escalation pressures $\mathbf{P}(t) = [P_X, P_Y, P_Z] \in [0, 1]^3$.
3. **Architecture B3:** 6 directional escalation pressures $\mathbf{P}(t) \in [0, 1]^6$.
4. **Architecture C:** Hybrid system combining continuous escalation pressure with a discrete operating mode $m(t) \in \{0, 1\}$ (per-axis or global) and hysteresis/dwell logic.
