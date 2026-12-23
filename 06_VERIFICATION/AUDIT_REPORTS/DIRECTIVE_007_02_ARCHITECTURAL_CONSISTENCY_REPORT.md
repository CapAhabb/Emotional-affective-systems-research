# Emo-AI — Directive 007 (2/7): Architectural Consistency Report

**Audit Role:** Independent Verification Engineer  
**Mode:** Strictly READ-ONLY (**Modification Authorization: NONE**)  
**Reference:** Reconstructed Emo-AI Repository (`EMO_AI_REPOSITORY_001.zip`, live engine `6847a3bc70e17ee9`, frozen baseline `8b0a88a388d7ae29`)  
**Audit Date:** December 18, 2026  
**Overall Architectural Verdict:** **`ALIGNED IN CODE / INCOMPLETE IN PRIMARY GOVERNANCE DOCS`**

---

## 1. Domain-by-Domain Consistency Assessment

| Architectural Concept | Live Code (`src/emo_ai/`) | Canonical / Audit Docs | Theoretical Notes (`Paste_Dec_17...`) | Alignment Status |
| --- | --- | --- | --- | :---: |
| **Canonical v0.1 (`3` paired axes `X, Y, Z`)** | `COORD_NAMES = ("+X","-X","+Y","-Y","+Z","-Z")`, `AXIS_PAIRS = ((0,1),(2,3),(4,5))` (`state.py:10–12`) | `MATHEMATICAL_SPECIFICATION.md:10–12`; `SPECIFICATION_AUDIT.md:16` | Lines `66–70`: 6 abstract dimensions `E(t)` (non-Cartesian), **plus** 12 channels `A(t)` at lines `75–79` | **Aligned (Code vs. PDF); Divergent (vs. Notes)** |
| **Independent `+`/`-` activation** | Six independent coordinates in `[0, 1]^6`; no cross-pole cancellation in dynamics | `SPECIFICATION_AUDIT.md:17` (`ED-02`); `MATHEMATICAL_SPECIFICATION.md:18` | Lines `72–94`: requires non-canceling opposing activation (expressed as 12 channels) | **Aligned in principle; representation differs** |
| **Non-cancellation behavior** | `compute_axis_conflict = min(E_+k, E_-k)`; `compute_non_destructive_net_summary` read-only only (`coordinates.py:112–121`) | Preserved across all docs and audits | Same principle (lines `80–94`) | **PASS** |
| **Baseline-relative displacement** | `D_i = E_i - B_i`, `R_i^+`, `R_i^-` with `BoundaryPolicy` (`coordinates.py:34–109`) | `MATHEMATICAL_SPECIFICATION.md:20–40`; `UNRESOLVED-01` | Lines `107–116`: `D = E - B` local zero | **Aligned (`UNRESOLVED-01` open)** |
| **State dynamics & decay** | 1st-order bounded leaky integrator (`primary_dynamics.py:34–72`) | `MATHEMATICAL_SPECIFICATION.md:65–77`; `UNRESOLVED-03` | Notes §6 AR(1); Embodiment §7 2nd-order ODE (**missing file**) | **Aligned (1st-order reference)** |
| **Observer architecture** | **Absent** as computational layer (`ObservationEvent` is pre-scored DTO; `AffectSnapshot` is passive log) | `DIRECTIVE_005_1` Part 4 & Final (`G11: PASS`) | Lines `169–190`: multi-window `ObservationRecord` observer model | **Separated (not yet implemented)** |
| **Appraisal & evidence** | Pre-scored `raw_appraisal` + rule-based `evaluate_provenance_gate()` (`provenance.py:36–127`); `EvidenceType` & `significance` unused | `UNRESOLVED-04`; `G7: SPECIFICATION REQUIRED` | Lines `22–64, 281–303`: strict epistemic separation (`observation ≠ truth`) | **Partial / Spec Required** |
| **Adaptive baseline research** | `GATED_SLOW_EMA`, `BOUNDED_ANCHOR`, `FROZEN` (`baselines.py:11–79`); global scalar dwell (`simulation.py:204–208`) | `MATHEMATICAL_SPECIFICATION.md:81–90`; `UNRESOLVED-02` | Lines `96–140`: latent attractor, 7 candidate gates | **Aligned as isolated experimental policy** |
| **Escalation extensions (`B1/B2/B3/C`)** | Isolated in `escalation.py` separate from `primary_dynamics.py` | Marked *"Stage 4 Hypotheses — NOT established spec"* (`SPECIFICATION_AUDIT.md:83–87`) | Not part of original core Notes | **Properly isolated** |
| **Extended 12-dim / RASS research** | **Zero** 12-dim vectors or RASS code present | Excluded per Dec 18, 2026 citations in D005.1–D006.1 | `Paste_Dec_17...` lines `75–79, 157, 333, 512` contain 12-channel model | **Excluded from code; primary resolution doc absent** |

---

## 2. Accidental Merging Check

- **Canonical v0.1 vs. Research Extensions:** In **code**, separation is clean — `primary_dynamics.py` (Arch A) is separate from `escalation.py` (`B1/B2/B3/C`) and `baselines.py` (`UNRESOLVED-02`). No 12-dimensional expansion, RASS code, or observer code has leaked into canonical v0.1.
- **Subtle Documentation Blur:** `SimulationConfig` (`simulation.py:26–28`) defaults to `ArchitectureType.A` paired with **`BaselinePolicy.GATED_SLOW_EMA`**, even though `GATED_SLOW_EMA` is explicitly labeled an unresolved experimental baseline law (`UNRESOLVED-02`). This is not an error in itself, but callers assuming `Arch A` means static baseline unless specified can be surprised (already noted in D005.1 Part 3).

---

## 3. Detailed Findings

### Finding `ARCH-01`
- **Severity:** **High**
- **Source document:** `00_GOVERNANCE/resolutions/` (missing) vs. `03_ARCHITECTURE/theoretical_notes/Paste_December_17__2026_-_8_11PM_65913035`
- **Exact section or reference:** `Paste_Dec_17...` lines `75–79, 157, 333, 512` vs. `SPECIFICATION_AUDIT.md:51–54` (`CONFLICT-01`)
- **Evidence:** The repository stores the 12-channel Theoretical Notes separately from canonical v0.1, and Audits `005.1–006.1` cite a December 18, 2026 design resolution locking v0.1 to 6 coordinates. However, **no primary owner-signed resolution memo** exists in `00_GOVERNANCE/resolutions/`.
- **Explanation:** Under strict independent audit rules, the repository's *internal* code and audit reports agree on 6 coordinates, but the **authoritative governance record** closing `CONFLICT-01` and excluding RASS is missing from the archive (`INDETERMINATE` from primary governance artifacts alone).
- **Recommended action:** Add the signed/dated December 18, 2026 architectural resolution memo to `00_GOVERNANCE/resolutions/` and update `SPECIFICATION_AUDIT.md` to close `CONFLICT-01` explicitly.

### Finding `ARCH-02`
- **Severity:** **Medium**
- **Source document:** `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/integration.py`
- **Exact section or reference:** `integration.py:23` and `integration.py:126`
- **Evidence:**
  - Line 23: `EXACT = "exact"   # Analytical exponential for A (beta==0); Strang/operator-split for B1/B2/B3/C`
  - Line 126: `# Exact exponential update for B & P holding E_mid fixed` (immediately preceding explicit midpoint Euler `P_next = P + dt * dP_mid; B_next = B + dt * dB_mid`)
- **Explanation:** Both comments misrepresent the implemented math (neither B nor P uses an exponential update; D006.1 explicitly excluded D7). Misleading comments risk false assumptions during future architectural/numerical work.
- **Recommended action:** Resolve owner decision **D7** (implement analytical exponential updates for `B`/`P`, or rename/correct the comments).

### Finding `ARCH-03`
- **Severity:** **Medium**
- **Source document:** `06_IMPLEMENTATION/emo_ai_lab_live/README.md`
- **Exact section or reference:** `README.md:14–62` (`Repository Layout`)
- **Evidence:** `emo-ai-lab/README.md` omits `12` non-`__init__` files present in the live repo (`d003_exp_{a,b,c,d}_*.py`, `excitation_protocols.py`, `feedback_stability.py`, `identifiability_analysis.py`, `test_configs_and_counterexamples.py`, `test_directive_002.py`, `test_directive_003.py`, `test_directive_006_batch1.py`, `configs/experiments/directive_003.yaml`), and omits the Dec 18, 2026 resolution and D006.1 Batch 1 state.
- **Explanation:** The internal project README no longer accurately describes the codebase structure or current state.
- **Recommended action:** Schedule a documentation sync once owner decisions **D1–D8** settle (do not modify under read-only Directive 007).

### Finding `ARCH-04`
- **Severity:** **Medium**
- **Source document:** `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/provenance.py` & `simulation.py`
- **Exact section or reference:** `provenance.py:19–25, 48, 70–127`; `simulation.py:192–201`
- **Evidence:** `EvidenceType` and `significance` are validated on `ObservationEvent` but unused inside `evaluate_provenance_gate()`. `MODEL_GENERATED + corroborated=True` is permitted to drive `E` and `P` without explicit policy sign-off. Step-level permissions combine via logical `OR`.
- **Explanation:** The theoretical principle *"observation ≠ truth; model output ≠ evidence"* is only partially specified in code (`UNRESOLVED-04`, `G7: SPECIFICATION REQUIRED`).
- **Recommended action:** Obtain explicit owner policy specification (**D5**) before modifying provenance behavior.

### Finding `ARCH-05`
- **Severity:** **Low**
- **Source document:** `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/simulation.py` & `baselines.py`
- **Exact section or reference:** `simulation.py:26–28, 204–208`; `baselines.py:20–28, 56–77`
- **Evidence:** `SimulationConfig` defaults to `GATED_SLOW_EMA` (an unresolved baseline policy), `baseline_dwell_time` is a global scalar (allowing one held axis to permit another axis to drift), and `clamp_min/clamp_max` are soft derivative stops only (`B_next` still clips to `[0, 1]`).
- **Explanation:** Safe for controlled experiments when `FROZEN` is selected explicitly, but creates undocumented assumptions if callers rely on defaults.
- **Recommended action:** Decide **D2** (global vs. per-coordinate dwell) and **D8** (`clamp_min`/`clamp_max` enforcement), and document `SimulationConfig` defaults clearly.

### Finding `ARCH-06`
- **Severity:** **Low**
- **Source document:** `06_IMPLEMENTATION/emo_ai_lab_live/experiments/scenarios.py` (via `EXPERIMENT_DIRECTIVE_002_BASELINE.md:95`)
- **Exact section or reference:** `EXPERIMENT_DIRECTIVE_002_BASELINE.md` §3 Discrepancies (#1–#4)
- **Evidence:** Instantaneous `perm_esc` reset during zero-input tails (`simulation.py:190–200`), unstated log-scaled Jacobian in `sensitivity_analysis.py`, and stale `SC05` note expecting `E_+X < 0.70` when actual `B1` yields `0.909073`.
- **Explanation:** Known documented discrepancies between Directive 001 prose expectations and actual implemented equations.
- **Recommended action:** Reconcile documentation comments during the post-Batch-2 documentation sync.

### Finding `ARCH-07`
- **Severity:** **Low**
- **Source document:** `03_ARCHITECTURE/canonical_v0_1/MATHEMATICAL_SPECIFICATION.md` vs. `03_ARCHITECTURE/theoretical_notes/Paste_December_17__2026_-_8_11PM_65913035`
- **Exact section or reference:** `MATHEMATICAL_SPECIFICATION.md:10–12` vs. `Paste_Dec_17...` lines `66–70, 148–164`
- **Evidence:** `Paste_Dec_17...` specifies a 15-field `AffectSnapshot` including `model_version`, `schema_version`, `baseline_version`, `uncertainty`, `confidence`, `evidence_ids`, `provenance_summary`, and `validation_status`. Live `AffectSnapshot` (`state.py:100–121`) omits those provenance/version/uncertainty fields and adds `D`, `R_pos`, `R_neg`, `axis_conflict`, `P`, `mode`, headroom flags, and counts.
- **Explanation:** The theoretical snapshot schema and implemented simulation snapshot schema have drifted without a mapping document explaining which fields are deferred vs. canonical.
- **Recommended action:** Record the schema-level mapping explicitly when updating `SPECIFICATION_AUDIT.md` (no code change authorized here).
