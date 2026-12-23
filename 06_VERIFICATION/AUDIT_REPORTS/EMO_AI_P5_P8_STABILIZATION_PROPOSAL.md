# Emo-AI — P5–P8 Stabilization Proposal (What's Wrong → The Fix → Validation)

- **Target Branch / Starting Baseline:** `p1-p4-stabilization` at commit `29f413806e534f540b08b7a56b441e13dd3288c1` (tag `p1-p4-handoff-complete`, P4 code commit `61d64dc62bad034f9bfb8aff8d819838954d1a22`, `engine_sha256 = 6d0c9c66a6a8cb62`).
- **Original Archive Preserved:** `/app/applet/emo-ai-lab/` untouched (`engine_sha256 = 6847a3bc70e17ee9`).
- **Status:** **Proposal & Read-Only Validation Only** — **zero** code files in `emo-ai-lab/` or `emo-ai-lab-p1p4/` were modified.
- **Locked Architecture Preserved:** 3 paired axes (`X, Y, Z`), 6 independent unipolar coordinates `E(t) ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling. No 12-dim expansion, no RASS, no observer layer.
- **Execution Order (when authorized):** **`P5 → P6 → P7 → P8`**, each with its own rollback bundle, regression tests, commit, tag, and full suite run (`-k "not test_counterexample_serialization_on_negative_controls"`).

---

## Quick Decision Summary

| Priority | Title | Decision / Ref | Recommended Choice | Key Caller Impact Found |
| :---: | --- | --- | --- | --- |
| **`P5`** | Global scalar baseline dwell & hard reset | `D2` / `002b`, `008` | **Per-coordinate `(6,)` dwell vector** (`Option B`), scalar coerced via explicit helper for compatibility | Must update **P1's `_exact_baseline_step()`**, `test_directive_006_batch1.py:125`, and `baselines.py` |
| **`P6`** | Silent `P.shape`/`mode` resets, dwell leaks & continuation clock | `D3` + `D4` / `005`, `006a` | **Loud `ValueError`s** + explicit `convert_state_for_arch()` helper + explicit `resume: bool = False` opt-in | **`test_stateful_sequences.py:45–47`** chains `res.final_state` (`t > 0`); **36 of 61** `EmoState.create()` sites omit `P=` |
| **`P7`** | Duplicate `event_id`, zero-dur drops, `perm_base` OR-piggyback & provenance metadata | `D5` + `D1` / `001b`, `007a/b/c` | **Reject dup non-empty `event_id`**, **coordinate-local `perm_base_vec` (6,)**, log dropped events, document `u_step` / unused fields | Matches P4's dual-channel escalation fix (`simulation.py:221` note); confirm `MODEL_GENERATED + corroborated=True` policy |
| **`P8`** | `Arch C` 1-step critical mode lag & missing run metadata | `D6` + `G9` / `009`, `006b` | **Pre-step `θ_crit` transition** (with `epoch += 1`) + attach `cfg/events/custom_times/reproducibility` to `SimulationResult` & JSON writers | **5** experiment scripts bypass `cli.py`'s metadata envelope (`json.dumps(res, indent=2)`) |

---

## ═══ `P5` — Global Scalar Baseline Dwell & Hard Reset ═══

**Decision:** `D2` · **Ref:** `002b`, `008` · **Files:** `src/emo_ai/state.py:45, 63, 80, 93`, `src/emo_ai/baselines.py:53–76`, `src/emo_ai/integration.py:71–95, 107, 127, 142`, `src/emo_ai/simulation.py:175, 224–229, 255`

### 1. What's Wrong (Verified Live on `6d0c9c66a6a8cb62`)
`baseline_dwell_time` is a single scalar `float` shared across all 6 independent directional coordinates:
- **Cross-axis dwell bleed (live reproduction):** Starting with `+X` already mature (`E[+X]=0.8, B=0.2, baseline_dwell_time=35.0 >= min_dwell_time=30.0`), pulsing `+Z` for just `5s` causes **`B[+Z]` to drift immediately** from `0.200000 → 0.221467` (`ΔB[+Z] = +0.021467`) despite `+Z` having **zero** prior dwell time.
- **Direct derivative check:** `compute_baseline_derivative(E=[0.8, 0.2, 0.2, 0.2, 0.8, 0.2], B=0.2, True, dwell=35.0)` returns `dB[+X] = 0.010000` and **`dB[+Z] = 0.010000`**.
- **Global hard reset (live reproduction):** A single `1s` zero-event step resets `baseline_dwell_time` from **`35.0 → 0.0`** across the whole vector.
- **Post-P1 interaction:** `integration.py:71–95` (`_exact_baseline_step`) was added in P1 and currently accepts scalar `base_dwell: float` and scalar `permitted_base: bool` — P5 must update it alongside `compute_baseline_derivative()` so `EXACT`, `EULER`, `RK4`, and `RK45` stay consistent.

### 2. The Fix (`Option B` — Minimal Architectural Alignment)
1. **Replace scalar with `(6,)` vector in `EmoState`:**
   - `baseline_dwell_time: NDArray[np.float64] = field(default_factory=lambda: np.zeros(6, dtype=np.float64))`.
   - Validate shape `(6,)`, finite, and `>= 0.0` in `EmoState.__post_init__()`.
   - In `EmoState.create()`, explicitly accept either scalar `float` (broadcast via `np.full(6, float(x))`) or length-6 array so existing scalar callers remain clean.
2. **Coordinate-wise dwell gating & update:**
   - Add small helper `_as_dwell6(val)` in `baselines.py` so direct unit calls passing a scalar still coerce explicitly during transition (or update those 2 test files in the same commit).
   - Gate coordinate `i` independently in both `compute_baseline_derivative()` and `_exact_baseline_step()`:
     $$g_i = \mathbb{I}\big(\text{perm\_base}_i \land \text{dwell}_i \ge \text{min\_dwell\_time} \land |E_i - B_i| \ge \text{min\_displacement}\big)$$
   - In `simulation.py:225–229`, update per coordinate (per-coordinate hard reset when that coordinate loses displacement or permission — no new decay/grace hyperparameters invented):
     ```python
     new_base_dwell = np.where(
         perm_base_vec & (disp >= cfg.baseline.min_displacement),
         state.baseline_dwell_time + step_dt,
         0.0,
     )
     ```
     *(If P5 executes before P7, pass `np.full(6, perm_base)` until P7 replaces scalar `perm_base` with coordinate-local `perm_base_vec`.)*
3. **Update affected existing test assertion:** `tests/test_directive_006_batch1.py:125` currently asserts `res.final_state.baseline_dwell_time == pytest.approx(29.0)` (scalar); update to `res.final_state.baseline_dwell_time[0] == pytest.approx(29.0)` and `np.all(res.final_state.baseline_dwell_time[1:] == 0.0)`.

*(Alternative rejected: `Option C` leaky/grace-period dwell decay invents new uncalibrated hyperparameters outside v0.1 scope.)*

### 3. Validation & Defense
- **Read-only prototype verified (`1e-15` precision):**
  - `dwell6 = [35.0, 0, 0, 0, 0, 0]`, `E_mid = [0.8, 0.2, 0.2, 0.2, 0.8, 0.2]`, `B0 = 0.2`, `τ_B = 60`, `dt = 5.0` → **`B[+X] = 0.247973`** (`0.8 - 0.6*exp(-5/60)`), **`B[+Z] = 0.200000`** (strictly locked!).
  - Next dwell vector: **`[40.0, 0.0, 0.0, 0.0, 5.0, 0.0]`** (zero cross-axis bleed).
- **Planned regression tests (`tests/test_p5_per_coord_baseline_dwell.py`):**
  1. Mature `+X` (`dwell=35s`) + fresh `+Z` pulse (`5s`) → `B[+X]` drifts, `B[+Z] == 0.2` across **all 4 solvers** (`EXACT`, `EULER`, `RK4`, `RK45`).
  2. Dropping `+X` below `min_displacement` resets only `dwell[0] → 0.0` without resetting `+Z`'s accumulated dwell.
  3. Invalid dwell (`shape != (6,)`, negative, `NaN/Inf`) raises `ValueError` in `EmoState`.
  4. `EXACT` parity against closed-form per-coordinate exponential within `1e-15`.
- **Invariants preserved:** `B` stays strictly independent of `P`, hard-clamped to `[clamp_min, clamp_max]` per P2, and all 6 axes stay uncoupled.

---

## ═══ `P6` — Silent `P.shape`/`mode` Resets, Dwell Leaks & Continuation Clock ═══

**Decisions:** `D3` + `D4` · **Defects:** `005`, `006a` · **Files:** `src/emo_ai/simulation.py:150–178`, `src/emo_ai/state.py` (optional helper), plus callers omitting `P=` or chaining `final_state`

### 1. What's Wrong (Verified Live on `6d0c9c66a6a8cb62`)
`run_simulation()` silently alters caller state instead of enforcing contracts:
- **Silent broadcast (`005`, live):** Passing `B1` (`P=[0.7]`) into `ArchitectureType.B2` produces `P_hist[0] = [0.7, 0.7, 0.7]` (fabricates escalation on Y and Z).
- **Silent zeroing (`005`, live):** Passing `B3` (`P=[0.8, 0.6, 0.4, 0.2, 0.9, 0.5]`) into `ArchitectureType.B1` produces `P_hist[0] = [0.0]` (erases escalation history silently).
- **Silent `mode` reset + leaked `dwell_on`/`dwell_off` (live bonus catch):** Passing `mode=1, dwell_on_time=4.0, dwell_off_time=3.0` into `ArchitectureType.B1` silently sets `mode_hist[0] = 0` while leaving **`dwell_on_time = 4.0`** alive inside the returned state!
- **Silent continuation clock reset (`006a`, live):** Passing `t=50.0, sequence=50, epoch=3` into `run_simulation()` silently resets **`snap[0].t = 0.0, snap[0].sequence = 0`** while **preserving `snap[0].epoch = 3`** (and preserving `baseline_dwell_time` whenever step 1 is permitted).
- **Caller audit (critical pre-implementation catch):**
  - Across `experiments/` and `tests/`, there are **`61`** `EmoState.create()` call sites — **`36` omit `P=`** (defaulting to `P.shape == (1,)`). In particular, `tests/test_properties.py:49` passes default `P=(1,)` into `B2` and `B3`.
  - **`tests/test_stateful_sequences.py:45–47`** (`EmoAIStateMachine`) chains `res = run_simulation(self.state, [ev], duration=dt, cfg=self.cfg); self.state = res.final_state` — passing `t > 0` and `sequence >= 1` directly into the next call!

### 2. The Fix (`D3 = A` + `D4 = A` with Explicit Opt-In Helpers)
1. **Strict shape/mode/dwell validation (`D3 = A`):**
   - Raise `ValueError` in `run_simulation()` if:
     - `initial_state.P.shape != (escalation_dim(cfg.architecture),)`
     - `cfg.architecture != ArchitectureType.C and (initial_state.mode != 0 or initial_state.dwell_on_time != 0.0 or initial_state.dwell_off_time != 0.0)`.
   - Add an **explicit** opt-in helper `convert_state_for_arch(state, target_arch, *, p_policy="zero"|"mean"|"max"|"broadcast")` in `state.py` (never called implicitly by `run_simulation()`) so cross-architecture experiments can convert deliberately and traceably.
2. **Explicit fresh-episode vs. continuation contract (`D4 = A`):**
   - Default `resume: bool = False` in `run_simulation()`.
   - When `resume is False`: raise `ValueError` if `initial_state.t != 0.0 or initial_state.sequence != 0` *(eliminating mixed `t=0 / epoch=3` snapshots)*.
   - **Decision point before coding P6:** Either:
     - *(Recommended)* **Support explicit `resume: bool = True`** in `run_simulation()` so stepped callers (`EmoAIStateMachine`) continue continuously on `[t0, t0 + duration]` with preserved `t`, `sequence`, and `epoch` (building the time grid relative to `t0` with relative event times explicitly documented), **OR**
     - Keep fresh-episode only and explicitly construct fresh `EmoState(t=0, sequence=0)` inside `test_stateful_sequences.py`.
3. **Update affected call sites:** Update the `B2`/`B3` callers among the 36 `EmoState.create()` sites that omit `P=` (starting with `tests/test_properties.py:49` and checking `experiments/architecture_comparison.py:102`, `tests/test_configs_and_counterexamples.py:64,82`, `tests/test_escalation.py:25`) to pass `P=np.zeros(escalation_dim(arch))`.

### 3. Validation & Defense
- **Zero silent state corruption:** Closes `G3` (State Integrity) with explicit `ValueError`s instead of hidden broadcasting/zeroing/clock resets.
- **No surprise break in CI:** Pre-auditing `test_stateful_sequences.py` and `test_properties.py` prevents mid-branch breakage and documents why the Hypothesis machine actually depended on the silent reset bug.
- **Planned regression tests (`tests/test_p6_state_contracts.py`):**
  1. `B1 (P=(1,)) → B2` raises `ValueError`; `B3 (P=(6,)) → B1` raises `ValueError`.
  2. `mode=1`, `dwell_on_time > 0`, or `dwell_off_time > 0` passed into `A/B1/B2/B3` raises `ValueError`.
  3. `initial_state.t > 0` or `sequence > 0` with `resume=False` raises `ValueError`.
  4. `convert_state_for_arch()` converts explicitly and clears `mode`/`dwell_on`/`dwell_off` when targeting non-`C`.
  5. *(If `resume=True` included)* Continuous two-chunk run matches single-chunk run identically on `t_hist`, `sequence`, `epoch`, `E`, `B`, `P`.

---

## ═══ `P7` — Duplicate Event Summation, Zero-Duration Drops, `perm_base` OR-Piggyback & Provenance ═══

**Decisions:** `D5` + `D1` · **Defects:** `001b`, `007a/b/c` · **Files:** `src/emo_ai/provenance.py`, `src/emo_ai/simulation.py:183–223`

### 1. What's Wrong (Verified Live on `6d0c9c66a6a8cb62`)
1. **Unblocked duplicate `event_id` summation (`007a`, live):** Two events sharing `event_id="dup_001"` (`0.9` each over `[0, 2]`) sum to **`u_step[0] = 1.8000`** with `accepted = 4` across 2 steps (`max_E` remained `0.592978 ∈ [0, 1]` due to the `(1 - E)` factor, confirming boundedness, yet double-counting inflates forcing and counts).
2. **Silent zero-duration & out-of-horizon drops (`001b`, live):** Submitting `zero_ev` (`[1.0, 1.0]`) and `oob_ev` (`[10.0, 12.0]`) over `duration = 2.0` yields **`accepted = 0, rejected = 0, notes = []`** — zero observability that events were dropped.
3. **Step-wide `perm_base` OR-piggyback (live bonus catch — left open by P4 at `simulation.py:221`):** Combining a tiny trusted `+X` event (`0.05`, `corroborated=True`) with an uncorroborated `+Z` event (`0.80`, `corroborated=False`) at `dwell=40s` migrates **`B[+Z]` from `0.200000 → 0.219738`** (`ΔB[+Z] = +0.019738`)! P4 already fixed this exact piggyback loophole for `escalation` (`u_esc_step`); `perm_base` still uses step-wide `OR`.
4. **Unused / under-specified provenance metadata (`007b/c`, `UNRESOLVED-04`, live):** `EvidenceType.SYNTHETIC` and `significance=0.0` are validated on `ObservationEvent` but completely ignored by `evaluate_provenance_gate()`. `MODEL_GENERATED + corroborated=True + SYNTHETIC + significance=0.0` returns **`primary=True, esc=True, base=False, eff_u[0]=0.800`**.

### 2. The Fix (Explicit 4-Part Policy Contract)
1. **Reject duplicate non-empty `event_id`s at `run_simulation()` entry:**
   ```python
   seen_ids: set[str] = set()
   for ev in events:
       if ev.event_id:
           if ev.event_id in seen_ids:
               raise ValueError(f"Duplicate event_id detected: {ev.event_id!r}")
           seen_ids.add(ev.event_id)
   ```
   *(Empty `event_id == ""` remains allowed for anonymous synthetic events in legacy tests.)*
2. **Coordinate-local `perm_base_vec` (closes the `simulation.py:221` piggyback loophole):**
   - Replace scalar `perm_base: bool` with `(6,)` boolean mask `perm_base_vec = np.zeros(6, dtype=bool)`.
   - For each active event with `dec.permitted_for_baseline`:
     ```python
     perm_base_vec |= (dec.effective_impulse > 0.0)
     ```
   - Pass `perm_base_vec` into `compute_baseline_derivative()`, `_exact_baseline_step()`, and dwell advancement (reuses P5's per-coordinate interface cleanly!).
   - *Explicit edge-case trade-off to approve:* A trusted all-zero event (`raw_appraisal = (0,)*6`) will no longer hold baseline drift open on displaced coordinates unless explicitly opted in.
3. **Observable drops (`D1 = B`):**
   - Add `dropped_events: int = 0` to `IntegrationDiagnostics` (or separate counters on `SimulationResult` / `AffectSnapshot`), and log each zero-duration (`t_end == t_start`) or out-of-horizon (`t_end <= 0.0` or `t_start >= duration`) event once in `diag.notes`.
4. **Honest documentation & `u_step` decision:**
   - Keep `u_step >= 0` additive forcing explicitly documented (since `(1 - E)` preserves `[0, 1]` invariance) **or** cap `u_step` to `[0, 1]` if policy prefers saturation — **state which explicitly in `MATHEMATICAL_SPECIFICATION.md`**.
   - Mark `EvidenceType` and `significance` explicitly as **`reserved_for_future_policy`** in `provenance.py` docstrings (do not invent arbitrary weighting formulas in v0.1).
   - **Decision check:** Confirm whether `SourceType.MODEL_GENERATED` with `corroborated=True` should remain allowed to drive `primary` and `escalation` (current behavior) or be restricted strictly to corroborated non-`SYNTHETIC` evidence types.

### 3. Validation & Defense
- **Read-only prototypes verified:**
  - Duplicate `event_id="tx"` caught reliably on entry.
  - Under mixed `[trusted +X (0.05), uncorroborated +Z (0.80)]`, `perm_base_vec = [True, False, False, False, False, False]` — **`+Z` blocked from piggybacking**.
- **Planned regression tests (`tests/test_p7_event_provenance_integrity.py`):**
  1. Duplicate non-empty `event_id` raises `ValueError`; distinct IDs and empty IDs succeed.
  2. Zero-duration event (`t_start == t_end`) and out-of-horizon event increment `dropped_events` and append a diagnostic note.
  3. Mixed trusted `+X` + uncorroborated `+Z` cannot migrate `B[+Z]` (mirrors P4's `test_p4_mixed_event_no_escalation_piggybacking`).
  4. `E(t)` remains strictly within `[0, 1]^6` even with valid overlapping events whose sum exceeds `1.0`.
  5. `UNFILTERED_CONTROL` remains preserved strictly as negative control.

---

## ═══ `P8` — `Arch C` 1-Step Mode Lag & Missing Run Metadata ═══

**Decisions:** `D6` + `G9` · **Ref:** `009`, `006b` · **Files:** `src/emo_ai/simulation.py:47–58, 231–283`, plus 5 direct JSON writer scripts in `experiments/`

### 1. What's Wrong (Verified Live on `6d0c9c66a6a8cb62`)
1. **1-step critical-mode lag in `Arch C` (`009`, live):** Starting `Arch C` with `P(0) = 0.86 >= theta_crit = 0.85` and `mode = 0` runs the **entire first step** in `mode = 0`:
   - Live output: `mode_hist = [0, 1, 1]`, `P_hist = [0.86, 0.85684, 0.85542]`.
   - Step-1 `E[+X]` with `mode=0` start: **`0.307299`** vs. true `mode=1` start: **`0.347061`** — a **`0.039762` (`+12.9%`)** single-step error because `mode1_lambda_scale = 0.55` and `mode1_kappa_scale = 1.40` were skipped on step 1!
2. **Incomplete run provenance (`G9: FAIL`, live):**
   - `SimulationResult` contains only `['snapshots', 'E_hist', 'B_hist', 'P_hist', 'mode_hist', 't_hist', 'diagnostics', 'wall_time_sec', 'final_state']` — omitting `cfg`, `events`, `custom_times`, and `reproducibility` (`engine_sha256`, `git_commit`, Python/dep versions).
   - While `experiments/cli.py:31` wraps its outputs with `get_reproducibility_metadata()`, **5 standalone experiment scripts bypass `cli.py`** and write raw `json.dumps(res, indent=2)`:
     - `experiments/identifiability_analysis.py:409`
     - `experiments/d003_exp_a_initial_conditions.py:349`
     - `experiments/d003_exp_b_stability_surface.py:292`
     - `experiments/d003_exp_c_protocol_opt.py:311`
     - `experiments/d003_exp_d_identifiability_levels.py:218`

### 2. The Fix (`D6 = B` + `G9` Metadata Envelope)
1. **Minimal pre-step `θ_crit` check in `Arch C` (`simulation.py`, before `integrate_step()`):**
   ```python
   step_mode = state.mode
   pre_switched = False
   if (
       cfg.architecture == ArchitectureType.C
       and step_mode == 0
       and perm_esc
       and float(state.P[0]) >= cfg.escalation.theta_crit
   ):
       step_mode = 1
       pre_switched = True
   ```
   - Pass `step_mode` into `integrate_step()` and `update_hybrid_mode()` (if `pre_switched`, reset `dwell_on_time=0.0, dwell_off_time=0.0` and still run post-step hysteresis check for `theta_off` if `P_next` dropped).
   - **Epoch accuracy invariant:** Compute `new_epoch = state.epoch + (1 if new_mode != state.mode else 0)` against the **pre-step** `state.mode` so `epoch` counts the `0 → 1` transition once (never zero times, never twice!).
   - Keep `snapshots[0]` recording the exact initial input state `(mode=0)` while `snapshots[1]` records the post-step state `(mode=1, epoch=1)`.
   - *(Note: only triggers on `perm_esc == True`, preserving P4's rule that unforced decay does not initiate escalation mode transitions.)*
2. **Complete reproducibility envelope on `SimulationResult` (`G9`):**
   - Add optional/defaulted fields (preserving backwards positional compatibility):
     - `config: SimulationConfig | None = None`
     - `events: tuple[ObservationEvent, ...] = ()`
     - `custom_times: tuple[float, ...] | None = None`
     - `reproducibility: dict[str, Any] = field(default_factory=dict)`
   - Populate `config=cfg, events=tuple(events), custom_times=None if custom_times is None else tuple(custom_times), reproducibility=get_reproducibility_metadata()` inside `run_simulation()`.
   - Wrap the **5** standalone JSON writer scripts with the same `reproducibility` envelope helper (`experiments/cli.py`), writing **only** into a new isolated folder (e.g., `results/revalidation_p5p8/`) — **never overwriting historical `results/` JSONs**.

### 3. Validation & Defense
- **Read-only parity check verified:** With pre-step promotion `mode_pre = 1`, `EXACT` step output for `P=0.86, mode=0` matches explicit `mode=1` start identically (`E[+X] = 0.347064`, `P = 0.858548`, **`diff = 0.0`**).
- **Planned regression tests (`tests/test_p8_arch_c_lag_and_metadata.py`):**
  1. `Arch C` start at `P=0.86 >= theta_crit=0.85, mode=0` with corroborated event matches `mode=1` start on step 1 (`diff == 0.0` on `E_hist[1]`, `P_hist[1]`) and increments `epoch` exactly once (`0 → 1`).
  2. Same `P=0.86, mode=0` with **no active event** (`perm_esc == False`) stays in `mode=0` and decays purely per P4.
  3. `SimulationResult` populates `config`, `events`, `custom_times`, and `reproducibility["engine_sha256"]` matching `get_reproducibility_metadata()`.
  4. Re-running `P7_IRREGULAR_TIMING` into isolated output folder produces a self-describing JSON with exact `engine_sha256`, `git_commit`, and Python/dependency versions.

---

## Integrity Verification of Current Workspace (Zero Code Changed)

- `emo-ai-lab/` (untouched D006.1 Batch 1 archive): `engine_sha256 = 6847a3bc70e17ee9`.
- `emo-ai-lab-p1p4/` (`p1-p4-stabilization` working repo): clean working tree at `29f413806e534f540b08b7a56b441e13dd3288c1`, `engine_sha256 = 6d0c9c66a6a8cb62`.
- All defect reproductions and fix prototypes above were executed read-only in memory using `/tmp/p1p4_venv/bin/python` with `PYTHONDONTWRITEBYTECODE=1`.

---

## Decisions Needed Before Executing `P5 → P6 → P7 → P8`

1. **`P5` (`D2`):** Confirm `(6,)` per-coordinate `baseline_dwell_time` with per-coordinate hard reset (no grace/decay hyperparameter).
2. **`P6` (`D3`/`D4`):** Confirm loud `ValueError`s + `convert_state_for_arch()`, **and** choose whether `run_simulation()` gets explicit `resume: bool = False` (to support `test_stateful_sequences.py` cleanly) or fresh-episode-only.
3. **`P7` (`D5`/`D1`):** Confirm (a) duplicate non-empty `event_id` rejection, (b) coordinate-local `perm_base_vec`, (c) `dropped_events` logging, (d) `u_step` additive (`>= 0`) vs. clipped (`[0, 1]`), and (e) `MODEL_GENERATED + corroborated=True` policy.
4. **`P8` (`D6`/`G9`):** Confirm pre-step `θ_crit` check on `Arch C` (`perm_esc=True`, `epoch += 1`) + `SimulationResult` / 5 standalone writer metadata envelopes into an isolated `results/revalidation_p5p8/` folder.
