# Emo-AI — Directive 007 (1/7): Repository Integrity Report

**Audit Role:** Independent Verification Engineer  
**Mode:** Strictly READ-ONLY (**Modification Authorization: NONE**)  
**Target Archive:** `/public/outputs/EMO_AI_REPOSITORY_001.zip`  
**Audit Date:** December 18, 2026  
**Overall Integrity Verdict:** **`PASS WITH QUALIFICATIONS`** *(byte-for-byte archive integrity verified; minor self-referencing manifest/report and provenance-gap findings noted below)*

---

## 1. Archive & Checksum Verification Summary

Executed independently against `/app/applet/public/outputs/EMO_AI_REPOSITORY_001.zip` and live workspace files without modifying any source artifact:

| Verification Check | Observed Result | Status |
| --- | --- | :---: |
| Outer ZIP path & size | `public/outputs/EMO_AI_REPOSITORY_001.zip` (`9,680,632` bytes / `9.23` MB) | **PASS** |
| Outer ZIP SHA-256 | `f4a1d13317a7cd07c86bf1e758e929e6805a583bf9b4c82ad679de8d4fc094e8` | **PASS** |
| Outer ZIP CRC integrity (`testzip()`) | `None` (zero corrupt members) | **PASS** |
| Total ZIP entries | `358` (`271` files, `87` directories) | **PASS** |
| Required 10 root directories present | All `10/10` (`00_GOVERNANCE` through `09_SOURCE_ARCHIVE`) | **PASS** |
| Empty directories explicitly preserved | `14` (zero fabricated placeholder files) | **PASS** |
| `09_SOURCE_ARCHIVE/` vs. live workspace | `107/107` files exact SHA-256 match; `0` missing; `0` mismatches | **PASS** |
| `SOURCE_REGISTER.md` accuracy | `107/107` rows exact size & full 64-hex SHA-256 match; `0` errors | **PASS** |
| `PROJECT_MANIFEST.md` row validity | `265/265` rows match destination existence & SHA-256 prefix; `0` errors | **PASS** *(see `INT-01`)* |
| Nested `emo-ai-lab-complete.zip` | `61` files, `testzip() == None` | **PASS** |
| Nested `directive_003_code.zip` | `9` files, `testzip() == None` | **PASS** |
| Nested baseline tarball (`8b0a88a388d7ae29`) | `76/76` members SHA-256 verified against `manifest_76_sha256.json` | **PASS** |
| Non-project workspace files excluded | `14` web-viewer/runtime files (`.env.example`, `.gitignore`, `bun.lock`, `index.html`, `metadata.json`, `package.json`, `tsconfig.json`, `vite.config.ts`, `src/*`, `public/outputs/index.json`, plus standalone `EMO_AI_REPOSITORY_001.zip` & `RECONSTRUCTION_REPORT_REPOSITORY_001.md`) | **PASS** |
| Live `emo-ai-lab/` engine hash | `6847a3bc70e17ee9` (post-D006.1 Batch 1) | **VERIFIED** |

---

## 2. Duplicate & Version-Conflict Verification

Independently recomputed from `09_SOURCE_ARCHIVE/`:

- **Exact duplicate hash groups:** `9/9` confirmed (`emo-ai-lab-complete.zip` 2x; `EXPERIMENT_REPORT_003.md` 2x; `d003_exp_{a,b,c,d}_*.py` 2x each; `escalation.py` 2x; `primary_dynamics.py` 2x; `test_directive_003.py` 2x). Zero duplicates discarded.
- **Basename collisions / differing-content pairs:** `3` directly inside `09_SOURCE_ARCHIVE/` (`__init__.py` package collision; `integration.py` pre- vs. post-Batch-1; `simulation.py` pre- vs. post-Batch-1), plus `3` older snapshots inside nested `emo-ai-lab-complete.zip` (`escalation.py`, `ce_stiff_euler_clipping.json`, `ce_unfiltered_self_reinforcement.json`). All preserved verbatim.

---

## 3. Documents Whose Integrity or Provenance Cannot Be Fully Established

| Artifact | Bit-Level Integrity | Semantic / Provenance Integrity | Status |
| --- | :---: | :---: | :---: |
| `public/assets/aistudio/Screenshot_20261217_200823_Chrome_6e80b5e7.jpg` (`858,879` B) | Verified (SHA-256 matches live disk) | Content/purpose undocumented in repo metadata | **`INDETERMINATE`** |
| `5` Directive 001 metric JSONs (`engine_sha256 = 5131031b660c6368`) | Verified (exact copies preserved) | Exact source bytes for hash `5131031b660c6368` absent from repo | **`INDETERMINATE`** *(cannot re-derive from source)* |
| `6` Directive 002/003 metric JSONs | Verified (exact copies preserved) | Omit all `reproducibility` metadata, hashes, configs, seeds | **`INDETERMINATE`** *(cannot cryptographically bind to engine bytes)* |
| Standalone Dec 18, 2026 resolution & Research Overview | Not applicable (file absent) | Absent from repository; referenced only second-hand | **`INDETERMINATE`** *(missing primary artifact)* |

---

## 4. Detailed Findings

### Finding `INT-01`
- **Severity:** **Low**
- **Source document:** `emo-ai-repository/PROJECT_MANIFEST.md`
- **Exact section or reference:** Full manifest table (`265` rows) vs. `271` total files in `EMO_AI_REPOSITORY_001.zip`
- **Evidence:** Six newly generated administrative files inside the ZIP are absent from `PROJECT_MANIFEST.md`: `README.md`, `PROJECT_MANIFEST.md`, `CHANGELOG.md`, `SOURCE_REGISTER.md`, `RECONSTRUCTION_REPORT_REPOSITORY_001.md`, and `08_CHANGE_CONTROL/conflicts_and_duplicates/CONFLICTS_AND_DUPLICATES_REGISTER.md`.
- **Explanation:** `PROJECT_MANIFEST.md` tracks all `265` copied source/canonical artifacts with zero hash errors, but omits the `6` administrative files generated during reconstruction (leaving `271 - 265 = 6` unlisted entries). Note that self-hashing `PROJECT_MANIFEST.md` inside itself is circular, so it should be listed as `"generated — self-hash excluded"`.
- **Recommended action:** In a future reconstruction pass (REPOSITORY-002), append a separate `"Generated Administrative Documents"` section listing those `6` files with hashes for the `5` non-self files.

### Finding `INT-02`
- **Severity:** **Medium**
- **Source document:** `emo-ai-repository/RECONSTRUCTION_REPORT_REPOSITORY_001.md` vs. `public/outputs/RECONSTRUCTION_REPORT_REPOSITORY_001.md`
- **Exact section or reference:** Section 6 (`Verification Checklist`), final row
- **Evidence:** In-ZIP copy (`5,983` B, SHA-256 `a6489c0d9867f515`) reads `"See packaging log below"` with no ZIP hash. Standalone copy (`6,311` B, SHA-256 `74e617e2350337f8`) reads `"PASS (testzip() == None, 271/271 files SHA-256 verified, 87 dir entries)"` and appends ZIP SHA-256 `f4a1d133...c094e8`.
- **Explanation:** Self-embedding a ZIP's own SHA-256 inside itself is mathematically impossible, which explains why the standalone file was updated post-zip. However, reusing the identical filename for two differing versions creates a minor unlogged divergence.
- **Recommended action:** Rename the external post-packaging verification file (e.g., `REPOSITORY_001_PACKAGING_RECEIPT.md`) or add a sidecar `.sha256` receipt so identical filenames always share identical hashes.

### Finding `INT-03`
- **Severity:** **Medium**
- **Source document:** `09_SOURCE_ARCHIVE/public/assets/aistudio/Screenshot_20261217_200823_Chrome_6e80b5e7.jpg`
- **Exact section or reference:** File entry (`858,879` B) and `PROJECT_MANIFEST.md` review flag
- **Evidence:** Binary image preserved unmodified and hashed; no accompanying caption, provenance note, or reference links it to any spec, audit, or directive.
- **Explanation:** Byte-level integrity is confirmed, but its epistemic status, source context, and classification are **`INDETERMINATE`** without owner identification.
- **Recommended action:** Request owner confirmation of what the screenshot depicts and record its role in `SOURCE_REGISTER.md` (or leave in `09_SOURCE_ARCHIVE/` marked reference-only).

### Finding `INT-04`
- **Severity:** **Medium**
- **Source document:** `03_ARCHITECTURE/` and `02_AUDITS/stage_1_spec_audit/SPECIFICATION_AUDIT.md`
- **Exact section or reference:** `SPECIFICATION_AUDIT.md:4–6` vs. `09_SOURCE_ARCHIVE/public/assets/aistudio/`
- **Evidence:**
  1. `SPECIFICATION_AUDIT.md:5` cites `docs/Emo_AI_Theoretical_Architecture_Notes.md` (18 sections, `H1–H11`). The content **exists**, but only under ingestion filename `Paste_December_17__2026_-_8_11PM_65913035` (`563` lines, `26,582` B).
  2. `SPECIFICATION_AUDIT.md:4` cites `Emo_AI_Master_Detail_Specification_Michael_E_Anderson_AIL.pdf` (14 pp.). Workspace holds `Emo_AI_Master_Detail_Specification_Michael_E_Ander_260814_074701_0ab51187.pdf` (`472,854` B, `14` `/Type /Page` entries — truncated/suffixed ingestion filename).
  3. `SPECIFICATION_AUDIT.md:6` cites `docs/Emo_AI_Computational_Embodiment_and_Dynamical_Correspondence.md` (13 sections, `CE-H1–CE-H6`) — **absent** from the repository.
- **Explanation:** Ingestion filename truncation/renaming occurred on two primary sources (properly preserved verbatim in `09_SOURCE_ARCHIVE/`), while the third cited source is completely missing.
- **Recommended action:** Document both filename mappings explicitly in `SOURCE_REGISTER.md` without altering `09_SOURCE_ARCHIVE/`, and obtain the missing Embodiment document if available (otherwise mark `INDETERMINATE`).

### Finding `INT-05`
- **Severity:** **Low**
- **Source document:** `01_DIRECTIVES/directive_002/`, `directive_006/`, `directive_006_1/`
- **Exact section or reference:** Directory placement in `EMO_AI_REPOSITORY_001.zip`
- **Evidence:** `directive_002/` contains `EXPERIMENT_DIRECTIVE_002_BASELINE.md` (baseline audit report); `directive_006/` contains `DIRECTIVE_006_CORRECTION_PLAN.md` (planning deliverable); `directive_006_1/` contains `DIRECTIVE_006_1_BATCH1_EXECUTION_REPORT.md` (execution report). None contain the original project-owner prompt/authorization text.
- **Explanation:** Placing worker reports/deliverables inside `01_DIRECTIVES/` blurs the distinction between owner-issued directives (authority) and worker responses (deliverables).
- **Recommended action:** Keep `01_DIRECTIVES/` strictly for owner-issued directive/authorization texts, and reference worker outputs from `02_AUDITS/`, `05_WORKERS/gemini/`, or `08_CHANGE_CONTROL/`.

### Finding `INT-06`
- **Severity:** **High**
- **Source document:** `06_IMPLEMENTATION/emo_ai_lab_live/results/metrics/*.json` (`11` files)
- **Exact section or reference:** Top-level JSON keys & `reproducibility.engine_sha256`
- **Evidence:** `5/11` metric JSONs (`20261218T014733Z_*` through `20261218T015430Z_*`) carry `engine_sha256 = "5131031b660c6368"` (not present in repo or any nested archive). `6/11` metric JSONs (`d002_*.json`, `d003_*.json`) contain `engine_sha256 = None` and omit all reproducibility metadata. Only the `2` counterexample JSONs carry `8b0a88a388d7ae29`.
- **Explanation:** The archive accurately preserves these files, but the original source bytes that produced the 5 D001 JSONs and the exact engine/config/seed provenance of the 6 D002/D003 JSONs cannot be independently reconstructed from the repository (`INDETERMINATE`).
- **Recommended action:** Retain historical JSONs unmodified as archival artifacts; add full metadata serialization before any future isolated revalidation reruns.
