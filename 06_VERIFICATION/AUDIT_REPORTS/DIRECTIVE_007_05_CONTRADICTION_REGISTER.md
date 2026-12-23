# Emo-AI — Directive 007 (5/7): Contradiction Register

**Audit Role:** Independent Verification Engineer  
**Mode:** Strictly READ-ONLY (**Modification Authorization: NONE**)  
**Reference:** Reconstructed Emo-AI Repository (`EMO_AI_REPOSITORY_001.zip`)  
**Audit Date:** December 18, 2026  
**Policy:** Zero contradictions silently resolved. Every contradiction preserved verbatim with exact evidence.

---

## 1. Summary Contradiction Register

| Finding ID | Severity | Category | Summary | Resolution State |
| --- | :---: | --- | --- | :---: |
| **`CTR-01`** | **High** | Conceptual / Arch | `CONFLICT-01`: 6 directional coordinates (PDF / Code) vs. 12 channels (Theoretical Notes) | Cited as resolved Dec 18 in secondary audits; **primary signed memo missing** (`INDETERMINATE`) |
| **`CTR-02`** | **Medium** | Conceptual / Visual | `CONFLICT-02`: PDF Fig. 1 signed `[-1, +1]^3` plot vs. unipolar `[0, 1]^6` state space | Open in `SPECIFICATION_AUDIT.md:56–59` |
| **`CTR-03`** | **Medium** | Mathematical | `CONFLICT-03`: AR(1) fixed-lag (`Notes §6`) vs. continuous 2nd-order ODE (`Embodiment §7`, missing) vs. 1st-order leaky ODE (code) | Open (`UNRESOLVED-03`) |
| **`CTR-04`** | **Low** | Transport / Notation | `CONFLICT-04`: AIL signed shorthand (`TRUST-.20`) vs. unipolar `[0, 1]^6` engine representation | Open in `SPECIFICATION_AUDIT.md:65–66` |
| **`CTR-05`** | **Medium** | Code vs. Comment | `integration.py:23, 126` claims `"Strang"` / `"Exact exponential update for B & P"`, but code runs explicit midpoint Euler | **OPEN** (pending **D7**) |
| **`CTR-06`** | **Medium** | Code vs. Parameter | `baselines.py:27–28` defines `clamp_min=0.05, clamp_max=0.95`, yet `integration.py:194` clips `B_next` to `[0.0, 1.0]` | **OPEN** (pending **D8**) |
| **`CTR-07`** | **Medium** | Versioning / Artifact | Two different `RECONSTRUCTION_REPORT_REPOSITORY_001.md` files share the same filename (in-ZIP vs. standalone) | **OPEN** (packaging receipt separation needed) |
| **`CTR-08`** | **Low** | Spec vs. Live Code | Theoretical `AffectSnapshot` (`Paste_Dec_17...` 15 fields) vs. live `AffectSnapshot` (`state.py:100–121`, 19 fields) | **OPEN** (undocumented schema drift) |
| **`CTR-09`** | **Low** | Experiment Docs | `scenarios.py` `SC05` note expects `E_+X < 0.70`, actual `B1` yields `0.909073` | Documented in `D002` baseline audit; comment un-updated |
| **`CTR-10`** | **Low** | Spec vs. Code | `MATHEMATICAL_SPECIFICATION.md` §5.1 vs. instantaneous `perm_esc = False` reset on zero-input tails (`simulation.py:190–200`) | Documented in `D002` baseline audit; spec/code diverge on tail drive |
| **`CTR-11`** | **Medium** | Snapshot Divergence | `emo-ai-lab-complete.zip` (D002), `public/d003/` + `directive_003_code.zip` (D003), `tar.gz` (D005.1), and live `emo-ai-lab/` (D006.1) contain differing versions of `integration.py`, `simulation.py`, `escalation.py`, and `ce_*.json` | **Expected historical evolution** — all preserved |

---

## 2. Detailed Contradiction Findings

### Finding `CTR-01` (`CONFLICT-01`)
- **Severity:** **High**
- **Source document:** `03_ARCHITECTURE/canonical_v0_1/Emo_AI_Master_Detail_Specification_Michael_E_Ander_260814_074701_0ab51187.pdf` vs. `03_ARCHITECTURE/theoretical_notes/Paste_December_17__2026_-_8_11PM_65913035`
- **Exact section or reference:** `SPECIFICATION_AUDIT.md:51–54`; `Paste_Dec_17...` lines `75–79, 157, 333, 512`
- **Evidence:** Theoretical Notes define `A(t) = [A1+, A1-, ..., A6+, A6-]` (`12` bounded activation values) alongside `B(t)` (`6` values). Live code and PDF v0.1 define `6` directional coordinates `E(t) = [+X, -X, +Y, -Y, +Z, -Z]` and `6` baselines `B(t)`.
- **Explanation:** Both representations enforce non-cancellation, **but** they differ in state dimensionality (`6` vs. `12`). Secondary reports cite a Dec 18, 2026 owner resolution selecting `6` coordinates for v0.1, yet no primary signed resolution document is in the repo.
- **Recommended action:** Preserve both documents separately as currently organized, obtain the primary signed Dec 18 resolution memo for `00_GOVERNANCE/resolutions/`, and formally close `CONFLICT-01` in `SPECIFICATION_AUDIT.md`.

### Finding `CTR-02` (`CONFLICT-02`)
- **Severity:** **Medium**
- **Source document:** `02_AUDITS/stage_1_spec_audit/SPECIFICATION_AUDIT.md`
- **Exact section or reference:** Lines `56–59`
- **Evidence:** PDF Figures (pp. 1, 4) show a signed `[-1, +1]^3` Cartesian plot, whereas PDF text (§§1, 2.1, 9) requires independent non-canceling `[0, 1]^6` coordinates.
- **Explanation:** A `[-1, +1]^3` point cannot preserve simultaneous opposing activation (e.g., `+X=0.85, -X=0.75` collapses to `+0.10`).
- **Recommended action:** Leave PDF untouched; note the plot as an illustrative projection only when revising `SPECIFICATION_AUDIT.md` and `MATHEMATICAL_SPECIFICATION.md`.

### Finding `CTR-03` (`CONFLICT-03`)
- **Severity:** **Medium**
- **Source document:** `02_AUDITS/stage_1_spec_audit/SPECIFICATION_AUDIT.md` & `Paste_Dec_17...` §6
- **Exact section or reference:** `SPECIFICATION_AUDIT.md:61–63, 76`
- **Evidence:** `Notes §6` uses discrete fixed-lag AR(1); missing `Embodiment §7` reportedly uses a 2nd-order ODE; live code uses a 1st-order continuous-time leaky integrator.
- **Explanation:** Different dynamical orders yield different irregular-timestep and inertial behavior (`Embodiment §7` text itself is **`INDETERMINATE`** because the source file is missing).
- **Recommended action:** Keep 1st-order leaky ODE explicitly marked as the v0.1 reference model (`UNRESOLVED-03`) and locate the missing Embodiment document before evaluating 2nd-order claims.

### Finding `CTR-05`
- **Severity:** **Medium**
- **Source document:** `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/integration.py`
- **Exact section or reference:** Lines `23` and `126`
- **Evidence:** Comments claim `"Strang/operator-split"` and `"Exact exponential update for B & P holding E_mid fixed"`, whereas lines `130–131` execute explicit midpoint Euler (`P + dt * dP_mid`, `B + dt * dB_mid`).
- **Explanation:** Comment directly contradicts implementation, causing `P` decay stall and `B → 0` collapse under large `dt` (D005.1 `003a`).
- **Recommended action:** Resolve owner decision **D7** (rewrite to analytical exponential OR rename method and fix comments).

### Finding `CTR-06`
- **Severity:** **Medium**
- **Source document:** `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/baselines.py` & `integration.py`
- **Exact section or reference:** `baselines.py:27–28, 72–76` vs. `integration.py:194`
- **Evidence:** `BaselineConfig` specifies `clamp_min=0.05, clamp_max=0.95` and stops `dB` only once `B <= 0.05` or `B >= 0.95`. Large Euler steps overshoot directly to `3.90` and get clipped to `1.0`, exceeding `clamp_max=0.95`.
- **Explanation:** Soft derivative stop contradicts hard domain clip under large steps (D006.1 added clip logging while preserving `[0, 1]` pending **D8**).
- **Recommended action:** Resolve owner decision **D8** explicitly.

### Finding `CTR-07`
- **Severity:** **Medium**
- **Source document:** `RECONSTRUCTION_REPORT_REPOSITORY_001.md` (in-ZIP vs. standalone)
- **Exact section or reference:** Section 6 verification row
- **Evidence:** In-ZIP hash `a6489c0d9867f515` (`5,983` B, placeholder line) ≠ standalone hash `74e617e2350337f8` (`6,311` B, final ZIP checksum included).
- **Explanation:** Self-checksum circularity caused a post-packaging edit under the same filename.
- **Recommended action:** Use distinct filenames for in-ZIP reports vs. external packaging receipts in future archives.

### Finding `CTR-08`
- **Severity:** **Low**
- **Source document:** `Paste_Dec_17...` lines `148–164` vs. `src/emo_ai/state.py:100–121`
- **Exact section or reference:** `AffectSnapshot` dataclass definitions
- **Evidence:** Theoretical Notes include `model_version`, `schema_version`, `baseline_version`, `directional_activation[6][2]`, `derived_signed_state[6]`, `uncertainty`, `confidence`, `evidence_ids`, `provenance_summary`, `validation_status`; live `AffectSnapshot` replaces them with `E`, `B`, `D`, `R_pos`, `R_neg`, `axis_conflict`, `P`, `mode`, headroom flags, `effective_impulse`, and counts.
- **Explanation:** Expected research-to-prototype difference, currently undocumented as a mapping.
- **Recommended action:** Add a concise field-mapping table during future documentation sync.

### Finding `CTR-09` & `CTR-10`
- **Severity:** **Low**
- **Source document:** `04_RESEARCH/experiments/` / `01_DIRECTIVES/directive_002/EXPERIMENT_DIRECTIVE_002_BASELINE.md`
- **Exact section or reference:** `EXPERIMENT_DIRECTIVE_002_BASELINE.md:93–95`
- **Evidence:** `SC05` expected-note `< 0.70` vs. actual `0.909073`; `perm_esc = False` instantaneous reset on zero-input tails vs. §5.1 formula prose.
- **Explanation:** Already cataloged in D002 baseline audit; comments/spec remain unsynced.
- **Recommended action:** Sync prose/comments during post-Batch-2 documentation update.

### Finding `CTR-11`
- **Severity:** **Medium**
- **Source document:** `09_SOURCE_ARCHIVE/` vs. `06_IMPLEMENTATION/snapshots/` vs. `06_IMPLEMENTATION/emo_ai_lab_live/`
- **Exact section or reference:** `CONFLICTS_AND_DUPLICATES_REGISTER.md` §2
- **Evidence:** Verified differing versions across D002 (`emo-ai-lab-complete.zip`), D003 (`public/d003/`, `directive_003_code.zip`), D005.1 (`tar.gz`), and D006.1 (live): `integration.py`, `simulation.py`, `escalation.py`, `ce_stiff_euler_clipping.json`, `ce_unfiltered_self_reinforcement.json`.
- **Explanation:** Consistent, traceable historical progression — **not** corruption — preserved intact.
- **Recommended action:** Keep all snapshots immutable; reference explicit `engine_sha256` whenever citing code or results.
