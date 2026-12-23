# Emo-AI — Math Stabilization Playbook (Problem → Proposal → Defense)

**Live Starting Baseline:** `engine_sha256 = 6847a3bc70e17ee9` *(post-Directive 006.1 Batch 1; `75/75` selected tests pass, `0` failures)*  
**Locked Architecture:** Canonical v0.1 — 3 paired axes (`X, Y, Z`), 6 independent unipolar coordinates `E(t) ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling opposing activations. *(No 12-dim, RASS, or observer changes in this playbook.)*  
**Status:** **Planning / Defense Document Only** — zero code changes have been made to `emo-ai-lab/`.

---

## 🧭 Visual Legend & Quick-Jump Index

| Tag | Meaning |
| --- | --- |
| `🔴 DO FIRST` | Core numerical/math stabilization (`P1–P4`) — highest leverage for your 1-hour session |
| `🟠 DECIDE NEXT` | Structural policy & contract decisions (`P5–P8`) — gate Batch 2 before reruns |
| `🟢 SOLID / DONE` | Already mathematically invariant or already fixed in Batch 1 — **do not rewrite** |

| ID | Priority | Problem Title | Decision / Audit Ref | Jump |
| :---: | :---: | --- | --- | :---: |
| **`P1`** | `🔴 DO FIRST` | `EXACT` solver stalls `P` and collapses `B` | `D7` / Defect `003a` | [Open P1 ↓](#p1--exact-solver-stalls-p-and-collapses-b) |
| **`P2`** | `🔴 DO FIRST` | Baseline `clamp_*` bypass & `R±` gain blow-up | `D8` + `UNRESOLVED-01` | [Open P2 ↓](#p2--baseline-clamp-bypass--r-gain-blow-up) |
| **`P3`** | `🔴 DO FIRST` | Quadratic feedback surge & collinearity (`ORIGINAL`) | `ModulationLaw` | [Open P3 ↓](#p3--quadratic-feedback-surge--collinearity) |
| **`P4`** | `🔴 DO FIRST` | `perm_esc` zero-input recovery tail reset | `D002 §3.1` | [Open P4 ↓](#p4--perm_esc-zero-input-recovery-tail-reset) |
| **`P5`** | `🟠 DECIDE NEXT` | Global scalar baseline dwell & hard reset | `D2` / `002b`, `008` | [Open P5 ↓](#p5--global-scalar-baseline-dwell--hard-reset) |
| **`P6`** | `🟠 DECIDE NEXT` | Silent `P.shape`/`mode` resets & continuation clock | `D3`, `D4` / `005`, `006a` | [Open P6 ↓](#p6--silent-pshapemode-resets--continuation-clock) |
| **`P7`** | `🟠 DECIDE NEXT` | Duplicate event summation, zero-dur & provenance | `D5`, `D1` / `001b`, `007` | [Open P7 ↓](#p7--duplicate-event-summation-zero-dur--provenance) |
| **`P8`** | `🟠 DECIDE NEXT` | `Arch C` switch lag & missing run metadata | `D6` / `009`, `G9` | [Open P8 ↓](#p8--arch-c-switch-lag--missing-run-metadata) |
| **`REF`** | `🟢 SOLID / DONE` | What already works & Batch 1 fixes (do not reopen) | `primary_dynamics` / `B1.1–B1.4` | [Open REF ↓](#ref--solid--already-fixed-do-not-reopen) |

---

<a id="p1--exact-solver-stalls-p-and-collapses-b"></a>
## ═══ `🔴 P1` — `EXACT` Solver Stalls `P` and Collapses `B` ═══

**Decision:** `D7` · **Defect:** `003a` · **File:** `src/emo_ai/integration.py:23, 126–131`

### ❌ 1. What's Broken
Comments in `integration.py` promise an *"Exact exponential update for B & P holding E_mid fixed"* (line 126) and *"Strang/operator-split"* (line 23). In reality, lines 130–131 run **explicit midpoint Euler**:
```python
P_next = P + dt * dP_mid
B_next = B + dt * dB_mid
```
When `dt` is large relative to the decay/baseline timescale, explicit Euler overshoots badly:
- **`P` decay stalls:** For `α_down · dt ≥ 2.0`, `P` reflects/stalls at **`0.900000`** instead of decaying toward `0` — with **`clip_events = 0`**.
- **`B` collapses:** At `τ_B = 10, dt = 25` or `50`, `B` collapses to **`0.000000`** — again with **`clip_events = 0`**.
- **Consequence:** You currently have **no** unconditionally stable reference step for coupled `(E, B, P)` across large/irregular timesteps (`G5: FAIL`).

### 🛠️ 2. Proposal
Replace lines 130–131 inside `IntegrationMethod.EXACT` with the **true closed-form piecewise-constant exponentials** (holding `E_mid`, `R_pos`, and `u_arr` constant over `dt`):

**For `P` (per component, for `B1`, `B2`, `B3`, `C`):**
- Let $F \ge 0$ be the subset drive from `_subset_drive(...)` when `permitted_esc` is `True`, else `0.0`.
- Let $k_P = \alpha_{\text{up}} F + \alpha_{\text{down}} > 0$ *(since $\alpha_{\text{down}} > 0$ is enforced in `EscalationConfig`)*.
- Let $P^* = \frac{\alpha_{\text{up}} F}{k_P} \in [0, 1)$.
- Update:
  $$P_{\text{next}} = P^* + (P - P^*) e^{-k_P \,\Delta t}$$

**For `B` (per coordinate `i ∈ {0..5}`):**
- Let $g_i = 1$ if `GATED_SLOW_EMA` (or `BOUNDED_ANCHOR`) **and** `permitted_base` **and** `base_dwell >= min_dwell_time` **and** `|E_mid[i] - B[i]| >= min_displacement`; else $g_i = 0$.
- Let $a_i = \frac{1}{\tau_{\text{anchor},i}}$ if `policy == BOUNDED_ANCHOR`, else `0.0`.
- Let $k_{B,i} = \frac{g_i}{\tau_{B,i}} + a_i$.
  - If $k_{B,i} = 0$: $B_{\text{next},i} = B_i$.
  - Else: let $B_i^* = \frac{(g_i / \tau_{B,i}) E_{\text{mid},i} + a_i B_{\text{anchor},i}}{k_{B,i}}$ and:
    $$B_{\text{next},i} = B_i^* + (B_i - B_i^*) e^{-k_{B,i} \,\Delta t}$$
- Respect `clamp_min`/`clamp_max` consistently with **`P2`** below.

*(Also fix the stale comment on line 23 to describe the exact scheme honestly.)*

### 🛡️ 3. Validation & Defense
- **Exactness proof:** Differentiate $P(t) = P^* + (P_0 - P^*)e^{-k_P t}$:
  $$\dot{P} = -k_P(P - P^*) = -(\alpha_{\text{up}}F + \alpha_{\text{down}})P + \alpha_{\text{up}}F = \alpha_{\text{up}}F(1-P) - \alpha_{\text{down}}P$$
  Exact identity. Same for $\dot{B}_i = g_i(E_{\text{mid},i}-B_i)/\tau_{B,i} - a_i(B_i - B_{\text{anchor},i})$.
- **Unconditional boundedness:** Since $P^* \in [0, 1)$, $P_0 \in [0, 1]$, and $e^{-k_P \Delta t} \in (0, 1]$, $P_{\text{next}}$ is a **strict convex combination** in $[0, 1]$ for *every* $\Delta t > 0$. Same for $B_{\text{next}}$ in $[\min(B_i, B_i^*), \max(B_i, B_i^*)] \subseteq [0, 1]$. Zero stalls, zero collapses, zero overshoots.
- **Why this beats alternatives:**
  - *Alternative B (rename `EXACT` → `STRANG_MIDPOINT`)* leaves the stall bug intact for large `dt`.
  - *Alternative C (stability guard `α_down·dt < 0.5`)* throws errors instead of fixing accuracy at irregular timesteps.
- **Regression tests that prove it:**
  1. `P0 = 0.9, α_down = 0.05, F = 0, dt = 500` → `P_next == 0.9 * exp(-25)` within `1e-15`, `clips == 0`.
  2. `B0 = 0.2, E_mid = 0.8, τ_B = 10, dt = 50` (gated) → `B_next == 0.8 - 0.6 * exp(-5)` within `1e-15`, `clips == 0`.
  3. `BOUNDED_ANCHOR` zero-gate (`g = 0`) → `B_next == B_anchor + (B0 - B_anchor) * exp(-dt / τ_anchor)` within `1e-15`.
  4. Small-`dt` convergence matches `DOP853` / `RK45` to $O(\Delta t^2)$ (operator-split order).
- **What stays untouched:** `primary_dynamics.py` (`E` exact step), `RK4`, `RK45`, `EULER`, and `EXACT→RK4` fallback on `β_eff ≠ 0`.

> **[↑ Back to Index](#-visual-legend--quick-jump-index)** · **[Next: P2 →](#p2--baseline-clamp-bypass--r-gain-blow-up)**

---

<a id="p2--baseline-clamp-bypass--r-gain-blow-up"></a>
## ═══ `🔴 P2` — Baseline Clamp Bypass & `R±` Gain Blow-Up ═══

**Decisions:** `D8` + `UNRESOLVED-01` · **Files:** `src/emo_ai/baselines.py:27–28, 72–76`, `src/emo_ai/integration.py:194`, `src/emo_ai/coordinates.py:34–95`

### ❌ 1. What's Broken
Two tightly coupled boundary flaws amplify each other:
1. **Soft-only `clamp_min`/`clamp_max` (`D8`):** `BaselineConfig` declares `clamp_min = 0.05, clamp_max = 0.95`, yet `baselines.py` only zeros `dB/dt` *after* `B` has already reached the boundary. Under a stiff step (`B_raw = 3.90`), `integration.py:194` clips `B_next` to **`1.0`**, silently violating `clamp_max = 0.95`.
2. **Extreme headroom gain near `B → 0` or `B → 1` (`UNRESOLVED-01`):** Under `STRICT_EXACT`,
   $$R_i^+ = \frac{E_i - B_i}{1 - B_i}, \qquad R_i^- = \frac{B_i - E_i}{B_i}$$
   At $B_i = 0.99$, a tiny $+0.005$ nudge produces $R_i^+ = 0.50$, while $-0.005$ produces $R_i^- = 0.00505$ — a **`99×` directional gain asymmetry** that spikes escalation drive $F(t)$!

### 🛠️ 2. Proposal
Solve both in **one coordinated boundary contract**:
1. **Enforce hard baseline clamping (`D8 = A`):** Whenever `base_cfg.policy != BaselinePolicy.FROZEN`, clip `B_next` to `[base_cfg.clamp_min, base_cfg.clamp_max]` *(logging `clip_events` whenever raw `B_next` exits `[clamp_min, clamp_max]`, not just `[0, 1]`)*.
2. **Adopt `CLAMPED_BASELINE` (`[0.05, 0.95]`) as the default `BoundaryPolicy` for coupled escalation runs** *(keeping `STRICT_EXACT` available as an explicit opt-in diagnostic policy for boundary-pathology testing)*.

### 🛡️ 3. Validation & Defense
- **Quantitative gain bound:** With $B_i \in [0.05, 0.95]$, both denominators $1 - B_i$ and $B_i$ stay bounded in $[0.05, 0.95]$, capping maximum headroom gain at **`20×`** instead of **`∞`** (or `99×` at `0.99`).
- **Prevents silent inconsistency:** A caller configuring `clamp_max = 0.95` expects `B_next <= 0.95` unconditionally—matching the parameter's name.
- **Why this beats alternatives:**
  - *`EPSILON_REGULARIZED`* prevents `NaN` but still permits `10^6×` gain spikes near `B = 0.999999`.
  - *Leaving `STRICT_EXACT` with soft stops* lets one stiff step push `B = 1.0`, zeroing upward headroom (`zero_pos_headroom = True`) permanently for `R^+`.
- **Regression tests that prove it:**
  1. Euler overshoot `B_raw = 3.90, clamp_max = 0.95` → `B_next[0] == 0.95` and `diag.clip_events == 1`.
  2. `B = 0.99, E = 0.995` under `CLAMPED_BASELINE([0.05, 0.95])` yields finite, bounded sensitivity (`<= 20×` gain ratio), never `99×`.
  3. Existing `test_coordinates.py` tests passing explicit `BoundaryPolicy.STRICT_EXACT` continue to pass unchanged.
- **What stays untouched:** `STRICT_EXACT` formula itself remains intact when explicitly requested; `E` domain stays `[0.0, 1.0]^6`.

> **[↑ Back to Index](#-visual-legend--quick-jump-index)** · **[← Prev: P1](#p1--exact-solver-stalls-p-and-collapses-b)** · **[Next: P3 →](#p3--quadratic-feedback-surge--collinearity)**

---

<a id="p3--quadratic-feedback-surge--collinearity"></a>
## ═══ `🔴 P3` — Quadratic Feedback Surge & Collinearity ═══

**Decision:** Primary `ModulationLaw` selection · **File:** `src/emo_ai/escalation.py:14–21, 188–208`

### ❌ 1. What's Broken
Under the default `ModulationLaw.ORIGINAL`:
$$\lambda(P) = \frac{\lambda_0}{1 + m_\lambda P}, \qquad \kappa(P) = \kappa_0 (1 + m_\kappa P)$$
The steady-state input-to-decay gain ratio **multiplies** both effects quadratically in $P$:
$$\frac{\kappa(P)}{\lambda(P)} = \frac{\kappa_0}{\lambda_0}(1 + m_\kappa P)(1 + m_\lambda P)$$
**Verified audit numbers (`EXPERIMENT_DIRECTIVE_002_BASELINE.md:80–90`):**
- In `SC05_PROLONGED_MODERATE`, `κ/λ` surges **`6.245×`** at peak `P = 0.86188`, driving `max_E_+X = 0.909073` (far above the unescalated equilibrium `0.62264`).
- In the D002 identifiability benchmark, condition number hits **`837.5304`** with **`5` strongly collinear pairs (`|r| > 0.85`)**, led by `(λ_0, m_κ): -0.9765` and `(κ_0, m_κ): -0.9713`.

### 🛠️ 2. Proposal
1. Promote **`ModulationLaw.BOUNDED_HILL`** as the **canonical stabilized reference law** for future experiments (keeping `ORIGINAL`, `MICHAELIS_MENTEN`, and `EXP_SATURATING` selectable for ablation/historical reproduction).
   $$\lambda(P) = \lambda_0 \left(1 - \delta_{\lambda,\max} \frac{P^n}{K_\lambda^n + P^n}\right), \qquad \kappa(P) = \kappa_0 \left(1 + \delta_{\kappa,\max} \frac{P^n}{K_\kappa^n + P^n}\right)$$
2. Document default parameter bounds: `δ_λ,max ∈ [0, 1)` (guarantees strictly positive decay $\lambda(P) > (1-\delta_{\lambda,\max})\lambda_0 > 0$), `δ_κ,max ≥ 0`, `K_λ, K_κ > 0`.

### 🛡️ 3. Validation & Defense
- **Hard mathematical gain ceiling:** Even at worst-case `P = 1.0`, the gain amplification ratio is strictly capped at:
  $$\frac{\kappa(1)}{\lambda(1)} \le \frac{\kappa_0}{\lambda_0} \cdot \frac{1 + \delta_{\kappa,\max}}{1 - \delta_{\lambda,\max}}$$
  With defaults (`δ_λ = 0.50, δ_κ = 0.60`), the ceiling is **`3.20×`** — **nearly half** of `ORIGINAL`'s `6.245×` (and with `m_λ, m_κ` uncapped, `ORIGINAL` can grow arbitrarily large).
- **Decouples saturation shape from baseline scales:** `K_λ, K_κ` set the transition midpoint while `δ_λ,max, δ_κ,max` bound asymptotic amplitude — improving structural interpretability without modifying `primary_dynamics.py`.
- **Why this beats alternatives:** Rewriting `dE/dt` into a 2nd-order ODE (`UNRESOLVED-03`) changes the dynamical order and invalidates every analytical benchmark without fixing `κ/λ` gain coupling.
- **Note on backward compatibility:** Keep `ORIGINAL` as the explicit config choice when reproducing D001/D002 historical runs.
- **Regression tests that prove it:**
  - Verify `BOUNDED_HILL` keeps `λ(P) >= λ_0 * (1 - δ_λ,max) > 0` and `κ(P) <= κ_0 * (1 + δ_κ,max)` across all `P ∈ [0, 1]`. (Already tested in `test_directive_002.py`!)

> **[↑ Back to Index](#-visual-legend--quick-jump-index)** · **[← Prev: P2](#p2--baseline-clamp-bypass--r-gain-blow-up)** · **[Next: P4 →](#p4--perm_esc-zero-input-recovery-tail-reset)**

---

<a id="p4--perm_esc-zero-input-recovery-tail-reset"></a>
## ═══ `🔴 P4` — `perm_esc` Zero-Input Recovery Tail Reset ═══

**Ref:** `EXPERIMENT_DIRECTIVE_002_BASELINE.md:93` · **Files:** `src/emo_ai/simulation.py:190–200`, `MATHEMATICAL_SPECIFICATION.md` §5.1

### ❌ 1. What's Broken
A **spec-vs.-code mismatch** creates confusion when interpreting recovery tails:
- `simulation.py:190–200` initializes `perm_esc = False` on **every** step. As soon as no `ObservationEvent` covers `t_mid`, `perm_esc` drops to `False`, forcing escalation drive **`F(t) = 0`** immediately — even if `E(t)` is still high and `R_pos(t) > θ_rel`!
- `MATHEMATICAL_SPECIFICATION.md` §5.1 reads as if `R_pos > θ_rel` continues driving `P(t)` during lingering activation.
- **Result:** `θ_rel` has **zero effect** during zero-input recovery tails (only during active events).

### 🛠️ 2. Proposal
**Keep** the instantaneous `perm_esc = False` reset on unforced steps **as the intentional anti-runaway rule** in v0.1, and **update `MATHEMATICAL_SPECIFICATION.md` §5.1** to write the actual indicator explicitly:
$$\frac{dP}{dt} = \alpha_{\text{up}}\,\mathbb{I}_{\text{active\_corroborated\_event}}(t)\,F(R^+, u)\,(1 - P) - \alpha_{\text{down}}\,P$$
*(If you later want self-sustaining post-pulse escalation as a research experiment, isolate it behind an explicit opt-in flag `allow_unforced_r_feedback: bool = False` — never change the default silently.)*

### 🛡️ 3. Validation & Defense
- **Stability defense:** Allowing `R_pos > θ_rel` to drive `P` when external input is zero creates an **autonomous positive-feedback loop** (`high E → high R_pos → high P → slower λ(P) → stays high E`), which risks metastable hang-ups and violates epistemic safety (internal state sustaining escalation without new corroborated input).
- **Clean recovery guarantee:** With `perm_esc = False` during unforced tails, `P(t)` decays monotonically at exact rate $\alpha_{\text{down}}$ (`P(t) = P_end · exp(-α_down·Δt)` under fixed **`P1`**!), guaranteeing global asymptotic return to `(E, P) = (B, 0)` after input stops.
- **Regression test:** Zero active events with `E = 0.9, B = 0.2, P = 0.5` → `P` strictly decreases on every step regardless of `θ_rel`.

> **[↑ Back to Index](#-visual-legend--quick-jump-index)** · **[← Prev: P3](#p3--quadratic-feedback-surge--collinearity)** · **[Next: P5 →](#p5--global-scalar-baseline-dwell--hard-reset)**

---

<a id="p5--global-scalar-baseline-dwell--hard-reset"></a>
## ═══ `🟠 P5` — Global Scalar Baseline Dwell & Hard Reset ═══

**Decision:** `D2` · **Ref:** `002b`, `008` · **Files:** `src/emo_ai/state.py`, `src/emo_ai/simulation.py:204–208`, `src/emo_ai/baselines.py:56–66`

### ❌ 1. What's Broken
Even though Batch 1 (`B1.2`) stopped `RK4`/`RK45` from **double-advancing** dwell time, `baseline_dwell_time` is still a **single global scalar**:
- Holding `+X` elevated for `30s` fills the global timer. If `+Z` suddenly jumps above `min_displacement` at `t = 31s`, **`+Z`'s baseline begins drifting immediately** after only `1s` — violating the `min_dwell_time = 30s` requirement for `+Z`.
- Conversely, a single brief unpermitted step resets the global timer hard to `0.0`.

### 🛠️ 2. Proposal
**Option B (Recommended):** Replace scalar `baseline_dwell_time: float` with a **per-coordinate `(6,)` vector** `baseline_dwell_time: NDArray[np.float64]` (hard reset per coordinate when that coordinate's displacement drops below `min_displacement` or `perm_base` is `False`).

### 🛡️ 3. Validation & Defense
- **Architectural consistency:** Canonical v0.1 treats all `6` directional coordinates (`+X, -X, +Y, -Y, +Z, -Z`) and `6` baselines as **independent** — a scalar timer couples unrelated axes behind the scenes.
- **Minimal schema change:** Changing a `float` to a `(6,)` array keeps `GATED_SLOW_EMA` algebra identical and avoids inventing new grace-period/decay hyperparameters (unlike Option C).
- **Trade-off to accept knowingly:** Slightly breaks backwards compatibility for callers passing `baseline_dwell_time=float` directly unless `EmoState.create()` accepts either a scalar (broadcast explicitly to `(6,)`) or length-6 array.
- **Regression test:** Hold `+X` at `0.8` for `35s`, then bump `+Z` from `0.2` to `0.8` at `t = 35s` → `B[+X]` drifts after `t = 30s`, while `B[+Z]` stays strictly at `0.2` until `t = 65s`.

> **[↑ Back to Index](#-visual-legend--quick-jump-index)** · **[← Prev: P4](#p4--perm_esc-zero-input-recovery-tail-reset)** · **[Next: P6 →](#p6--silent-pshapemode-resets--continuation-clock)**

---

<a id="p6--silent-pshapemode-resets--continuation-clock"></a>
## ═══ `🟠 P6` — Silent `P.shape`/`mode` Resets & Continuation Clock ═══

**Decisions:** `D3` + `D4` · **Defects:** `005`, `006a` · **File:** `src/emo_ai/simulation.py:145–164`

### ❌ 1. What's Broken
1. **Silent state corruption (`005`):** Passing `B1` (`P.shape=(1,)`) into `B2`/`B3` silently broadcasts `P[0]` across all `3` or `6` channels (fabricating escalation). Passing `B2`/`B3` into `B1`/`C` silently **zeros** `P` (erasing history). Non-`C` architectures silently reset `mode → 0`.
2. **Broken continuation clock (`006a`):** Passing a state with `t = 50.0, sequence = 50` into `run_simulation()` silently resets `t = 0.0, sequence = 0` while **keeping** `epoch` and `dwell_*`.

### 🛠️ 2. Proposal
- **`D3 = A` (+ optional helper):** Raise `ValueError` whenever `initial_state.P.shape != (escalation_dim(cfg.architecture),)` or `(cfg.architecture != C and initial_state.mode != 0)`. Provide a separate **explicit** opt-in helper `convert_state_for_arch()` if cross-architecture conversion is ever wanted.
- **`D4 = A`:** Explicitly enforce **fresh-episode semantics** — reject non-zero `initial_state.t` / `sequence` with `ValueError` unless a separately designed `resume=True` mode is added later.

### 🛡️ 3. Validation & Defense
- **Zero silent data loss:** Turning silent zeroing/broadcasting into loud `ValueError`s directly closes `G3` (State Integrity) with ~10 lines of code.
- **No ambiguous clocks:** Mixed reset (`t=0, seq=0` with preserved `epoch` and `dwell_*`) creates impossible snapshot timelines; explicit rejection prevents callers from mistaking a reset episode for a resumed run.
- **Regression tests:** Mismatched `P` shape raises `ValueError`; non-`C` with `mode=1` raises `ValueError`; `initial_state.t > 0` raises `ValueError`.

> **[↑ Back to Index](#-visual-legend--quick-jump-index)** · **[← Prev: P5](#p5--global-scalar-baseline-dwell--hard-reset)** · **[Next: P7 →](#p7--duplicate-event-summation-zero-dur--provenance)**

---

<a id="p7--duplicate-event-summation-zero-dur--provenance"></a>
## ═══ `🟠 P7` — Duplicate Event Summation, Zero-Duration & Provenance ═══

**Decisions:** `D5` + `D1` · **Defects:** `001b`, `007a/b/c` · **Files:** `src/emo_ai/provenance.py`, `src/emo_ai/simulation.py:189–201`

### ❌ 1. What's Broken
1. **Unclipped duplicate summation (`007a`):** Two events sharing the same `event_id` (`0.9` each) sum to **`u_step = 1.80`** (exceeding `[0, 1]`!) with `accepted = 6`.
2. **Unused epistemic metadata (`007b/c`, `UNRESOLVED-04`):** `EvidenceType` and `significance` are validated but ignored; `MODEL_GENERATED + corroborated=True` is allowed to drive `E` and `P`; permissions across overlapping events combine via step-wide `OR` (so one corroborated event lets an uncorroborated sibling ride along in `perm_base`/`perm_esc`!).
3. **Silent zero-duration / out-of-horizon drops (`001b`):** Events with `t_end == t_start` or outside `[0, duration]` vanish without any counter or note.

### 🛠️ 2. Proposal
Before changing `provenance.py` behavior, lock this **4-line explicit policy contract**:
1. **Duplicate `event_id`:** Reject duplicate non-empty `event_id`s at `run_simulation()` entry with `ValueError` (simplest, prevents replay attacks/double-counting).
2. **`u_step` range:** Keep `u_step` clipped to `[0.0, 1.0]` **or** explicitly document additive forcing (`u_step ≥ 0`, noting `dE/dt` stays `[0, 1]`-invariant for any `u ≥ 0`).
3. **Permission aggregation:** Separate `perm_esc`/`perm_base` cleanly — at minimum, document clearly that `u_step` sums only permitted impulses, and confirm whether `MODEL_GENERATED + corroborated=True` may drive `E`/`P`.
4. **Zero-duration / out-of-horizon (`D1 = B`):** Drop safely **with an explicit counter + diagnostic note** (backwards-compatible observability).

### 🛡️ 3. Validation & Defense
- **Closes `G6` and `G7` honestly:** Eliminates silent replay double-counting and hidden event drops without prematurely inventing a psychological weighting formula for `EvidenceType`/`significance` (if unused in v0.1, mark them explicitly `reserved_for_future_policy` instead of pretending they gate state!).
- **Preserves `[0, 1]` invariance:** Confirm `primary_dynamics.py` stays bounded in `[0, 1]^6` even if `u_step > 1.0` because of the `(1 - E)` factor — *still*, duplicate `event_id` replay must be blocked because it inflates `u_step` by mistake.

> **[↑ Back to Index](#-visual-legend--quick-jump-index)** · **[← Prev: P6](#p6--silent-pshapemode-resets--continuation-clock)** · **[Next: P8 →](#p8--arch-c-switch-lag--missing-run-metadata)**

---

<a id="p8--arch-c-switch-lag--missing-run-metadata"></a>
## ═══ `🟠 P8` — `Arch C` Switch Lag & Missing Run Metadata ═══

**Decisions:** `D6` + `G9` · **Ref:** `009`, `006b` · **Files:** `src/emo_ai/simulation.py:217–225`, `SimulationResult`, D002/D003 writers

### ❌ 1. What's Broken
1. **1-step mode lag (`009`):** Starting `Arch C` at `P(0) = 0.850001 >= θ_crit = 0.85` runs the entire first step in `mode = 0` before checking `update_hybrid_mode()` post-step.
2. **Incomplete run provenance (`G9: FAIL`):** `SimulationResult` omits `cfg`, `seed`, `events`, `custom_times`, and `get_reproducibility_metadata()`. All `6` D002/D003 JSONs omit all metadata (`engine_sha256 = None`).

### 🛠️ 2. Proposal
1. **`D6 = B` (minimal pre-step critical check):** Before `integrate_step()` in `Arch C`, if `mode == 0 and perm_esc and P[0] >= cfg.escalation.theta_crit`, switch `mode → 1` immediately (keeping hysteresis dwell updates post-step).
2. **Metadata (`G9`):** Attach `cfg`, `events`, `custom_times`, and `get_reproducibility_metadata()` to `SimulationResult` **and** write them into every future JSON inside a new isolated folder (e.g., `results/revalidation_d007/` — never touching historical `results/`).

### 🛡️ 3. Validation & Defense
- **Accuracy without ODE bloat:** Pre-step `θ_crit` check fixes immediate critical-state lag in 3 lines without introducing root-finding complexity inside `solve_ivp`.
- **Makes future reruns airtight:** Once `SimulationResult` records `engine_sha256 + cfg + events + custom_times`, every future `P7_IRREGULAR_TIMING` or `SC11/SC12` artifact becomes independently reproducible — directly closing `G9`.

> **[↑ Back to Index](#-visual-legend--quick-jump-index)** · **[← Prev: P7](#p7--duplicate-event-summation-zero-dur--provenance)** · **[Next: REF →](#ref--solid--already-fixed-do-not-reopen)**

---

<a id="ref--solid--already-fixed-do-not-reopen"></a>
## ═══ `🟢 REF` — Solid / Already Fixed (Do Not Reopen) ═══

| Area | Status | Proof / Exact Reference |
| --- | :---: | --- |
| **Canonical 6-coord state (`E, B ∈ [0, 1]^6`)** | `🟢 SOLID` | `state.py:10–68`; non-canceling opposing poles verified (`G1: PASS`). |
| **Primary ODE (`dE/dt`) & uncoupled exact step** | `🟢 SOLID` | Strictly positively invariant in `[0, 1]^6`; matches analytical solution to `~1e-16` (`primary_dynamics.py:34–72`). |
| **`B1.1` Custom time grid event boundaries** | `🟢 FIXED` | `simulation.py:121–133` — captures all `5/5` `P7` events (`test_p7_irregular_timing_captures_all_five_events` PASS). *(Needs isolated rerun of `P7` to replace old JSON.)* |
| **`B1.2` Baseline dwell substep double-advance** | `🟢 FIXED` | `integration.py` — `RK4`/`RK45` hold `base_dwell` constant across substeps; all 4 solvers agree on drift onset step. |
| **`B1.3` `EXACT → RK4` fallback logging** | `🟢 FIXED` | `integration.py` — appends `"EXACT fell back to RK4 (non-zero beta_eff)"` once per `IntegrationDiagnostics`. |
| **`B1.4` `dt < 0` / non-finite `u` / `B_next` clip logging** | `🟢 FIXED` | `integration.py` — `ValueError` on `dt < 0` or non-finite; `FloatingPointError` + `non_finite_events += 1` across all 4 solvers; `E/B/P` bounds logged. |
| **Observer layer** | `🟢 ABSENT` | Intentionally separate from v0.1 math remediation (`G11: PASS`). |

---

### Suggested 1-Hour Execution Sequence
1. **Minutes 0–15:** Confirm **`P1` (`D7`)** + **`P2` (`D8` + `UNRESOLVED-01`)** — these two alone eliminate the last silent numerical distortions.
2. **Minutes 15–30:** Confirm **`P3` (`BOUNDED_HILL` as canonical reference)** + **`P4` (`perm_esc` tail rule doc update)**.
3. **Minutes 30–50:** Record yes/no choices on **`P5` (`D2`)**, **`P6` (`D3`/`D4`)**, **`P7` (`D5`/`D1`)**, **`P8` (`D6`/`G9`)**.
4. **Minutes 50–60:** Authorize Batch 2 with those locked choices, then run **`P7_IRREGULAR_TIMING`** + `SC11/SC12`/`feedback_stability` into a fresh isolated output folder.

> **[↑ Back to Top](#-visual-legend--quick-jump-index)**
