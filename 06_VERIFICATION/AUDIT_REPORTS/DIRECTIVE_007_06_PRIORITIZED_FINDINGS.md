# Emo-AI — Directive 007 (6/7): Prioritized Findings

**Audit Role:** Independent Verification Engineer  
**Mode:** Strictly READ-ONLY (**Modification Authorization: NONE**)  
**Reference:** Reconstructed Emo-AI Repository (`EMO_AI_REPOSITORY_001.zip`)  
**Audit Date:** December 18, 2026  

---

## Priority Ordering (Risk-Ranked)

### Priority 1 — High Severity (Governance, Provenance & Baseline Authority)

| ID | Domain | Source | Exact Ref | Evidence | Explanation | Recommended Action |
| --- | --- | --- | --- | --- | --- | --- |
| **`ARCH-01` / `CTR-01` / `MSG-02`** | Governance | `00_GOVERNANCE/resolutions/` | Empty dir vs. `SPECIFICATION_AUDIT.md:51–54` | Dec 18, 2026 6-coord resolution & RASS exclusion cited only inside Gemini audit reports | Without primary signed owner memo, closure of `CONFLICT-01` is **`INDETERMINATE`** from primary archive docs alone | Deposit signed Dec 18 resolution memo into `00_GOVERNANCE/resolutions/` |
| **`MSG-01`** | Research Preservation | `SPECIFICATION_AUDIT.md` | Line `6` (`Sources Inspected #3`) | `docs/Emo_AI_Computational_Embodiment_and_Dynamical_Correspondence.md` (`13` pp., `CE-H1–CE-H6`) missing | Citations to `Embodiment §§3, 7, 8, 9` cannot be independently verified | Locate & archive original Embodiment file, or mark citations unverified |
| **`MSG-02` (`MISS-03`)** | Research Preservation | `04_RESEARCH/overview/` | Empty dir (`REPOSITORY-001` §5) | Research Overview dated Dec 18, 2026 absent from repo | Original research-overview intent cannot be verified from archive | Deposit original Research Overview into `04_RESEARCH/overview/` & `09_SOURCE_ARCHIVE/` |
| **`TRC-01` (`MISS-04`)** | Audit Traceability | `01_DIRECTIVES/*` | Missing prompts for `001–006.1` | Signed D006.1 authorization prompt and earlier directive prompts absent | Primary owner mandates cannot be verified verbatim against worker outputs | Archive original prompt/authorization texts into `01_DIRECTIVES/` |
| **`INT-06`** | Reproducibility | `emo-ai-lab/results/metrics/*.json` | `11` metric JSONs (`5` D001, `6` D002/D003) | `5` D001 JSONs carry absent hash `5131031b660c6368`; `6` D002/D003 JSONs omit all metadata | Cannot cryptographically tie historical metric JSONs to exact source bytes | Keep JSONs read-only; add full metadata serialization before future reruns |

---

### Priority 2 — Medium Severity (Technical Accuracy, Classification & Revalidation)

| ID | Domain | Source | Exact Ref | Evidence | Explanation | Recommended Action |
| --- | --- | --- | --- | --- | --- | --- |
| **`ARCH-02` / `CTR-05`** | Code vs. Docs | `src/emo_ai/integration.py` | Lines `23, 126` | Comments claim exponential/Strang update; code executes midpoint Euler (`P` stall, `B→0` at large `dt`) | D005.1 `003a` still open (excluded from Batch 1 pending **D7**) | Owner decision **D7** (analytical exp update vs. rename + comment fix) |
| **`CTR-06`** | Baseline Policy | `src/emo_ai/baselines.py`, `integration.py` | `baselines.py:27–28`; `integration.py:194` | `clamp_max=0.95` soft stop only; `B_next` clips to `[0, 1]` | `B_raw=3.90` lands at `1.0 > 0.95` (pending **D8**) | Owner decision **D8** |
| **`ARCH-04`** | Epistemic Policy | `src/emo_ai/provenance.py` | Lines `19–25, 48, 70–127` | `EvidenceType` & `significance` unused; `MODEL_GENERATED+corroborated=True` permitted | Epistemic gate specification incomplete (`UNRESOLVED-04`, `G7`) | Owner decision **D5** |
| **`TRC-02`** | Gate Status | `D005.1` Final vs. live `emo-ai-lab/` | `8b0a88a388d7ae29` vs. `6847a3bc70e17ee9` | `G1–G11` never re-evaluated post-Batch-1; `P7_IRREGULAR_TIMING` not rerun | Live code is post-Batch-1, so D005.1 gate table is slightly stale | Re-run isolated `P7` & re-evaluate `G1–G11` after Batch 2 |
| **`INT-02` / `CTR-07`** | Packaging Integrity | `RECONSTRUCTION_REPORT_REPOSITORY_001.md` | In-ZIP vs. standalone | `a6489c0d9867f515` (`5,983` B) ≠ `74e617e2350337f8` (`6,311` B) | Same filename holds two versions due to self-checksum circularity | Use separate receipt filename outside ZIP |
| **`INT-03`** | Classification | `09_SOURCE_ARCHIVE/public/assets/aistudio/` | `Screenshot_20261217_200823_Chrome_6e80b5e7.jpg` | `858,879` B binary image without metadata or references | Bit-intact, semantic role **`INDETERMINATE`** | Owner identifies or marks reference-only |
| **`INT-04` / `MSG-03`** | Filename Mapping | `SPECIFICATION_AUDIT.md:4–5` vs. `09_SOURCE_ARCHIVE/` | `Paste_Dec_17...`, truncated PDF name | Ingestion filenames differ from cited titles | Easy to misclassify as missing without cross-reference | Add cross-reference table to `SOURCE_REGISTER.md` |
| **`ARCH-03`** | Documentation | `emo-ai-lab/README.md` | Lines `14–62` | Omits `12` newer files + Dec 18 resolution + D006.1 state | Internal README lags repo state | Sync after Batch 2 |
| **`CTR-02`** | Visual / Spec | `SPECIFICATION_AUDIT.md` | Lines `56–59` | PDF Fig. 1 `[-1,+1]^3` vs. `[0,1]^6` unipolar space | Illustrative projection loses simultaneous opposing activation | Document as projection only |
| **`CTR-03`** | Mathematical | `SPECIFICATION_AUDIT.md` | Lines `61–63, 76` | AR(1) vs. missing 2nd-order ODE vs. 1st-order leaky ODE | Unresolved model-order choice (`UNRESOLVED-03`) | Keep 1st-order explicitly scoped as v0.1 reference |
| **`MISS-08`** | Version Control | Repo root | `no_git_repo` | No `.git` history exists | Relies on manual SHA-256 manifests | Optionally initialize new Git repo (with explicit owner approval) |
| **`CTR-11`** | Historical Snapshots | `09_SOURCE_ARCHIVE/` & nested ZIPs | `5` differing file sets | Expected evolution across D002 → D003 → D005.1 → D006.1 | Traceable when keyed by `engine_sha256` | Always cite `engine_sha256` with results |

---

### Priority 3 — Low Severity (Hygiene, Placement & Deferred Documentation)

| ID | Domain | Source | Exact Ref | Evidence | Explanation | Recommended Action |
| --- | --- | --- | --- | --- | --- | --- |
| **`INT-01`** | Manifest Completeness | `PROJECT_MANIFEST.md` | `265` rows vs. `271` ZIP files | `6` generated admin files omitted from manifest table | Self-hash circularity + omission of generated docs | Add separate `"Generated Admin Files"` table in `REPOSITORY-002` |
| **`INT-05`** | Folder Semantics | `01_DIRECTIVES/directive_{002,006,006_1}/` | Reports placed in directives dir | Outputs placed where owner prompts belong | Minor authority/deliverable blur | Separate prompts from outputs when prompts are added |
| **`ARCH-05`** | Config Defaults | `simulation.py:26–28` | `SimulationConfig` default `GATED_SLOW_EMA` | Arch A defaults to unresolved baseline policy | Could surprise callers expecting frozen baseline | Document default explicitly / decide **D2** |
| **`ARCH-06` / `CTR-09/10`** | Comments/Spec | `EXPERIMENT_DIRECTIVE_002_BASELINE.md` | Lines `93–95` | `SC05` note `< 0.70` vs. `0.909`; `perm_esc` tail reset | Minor stale expectations | Sync comments after Batch 2 |
| **`ARCH-07` / `CTR-08`** | Schema Drift | `Paste_Dec_17...` vs. `state.py` | Lines `148–164` vs. `100–121` | Theoretical 15-field vs. live 19-field `AffectSnapshot` | Undocumented deferred fields | Add mapping table in doc sync |
| **`CTR-04`** | Notation | `SPECIFICATION_AUDIT.md` | Lines `65–66` | AIL shorthand `TRUST-.20` vs. `[0, 1]^6` | Notation vs. engine representation | Clarify as transport shorthand only |
| **`MISS-05/06/09/10`** | Empty Folders | `00_GOVERNANCE/`, `03_ARCHITECTURE/`, `05_WORKERS/` | `14` empty dirs | Missing handoffs, policies, observer spec (expected), excluded extension specs | Honest non-fabrication | Populate only if genuine primary docs exist |
