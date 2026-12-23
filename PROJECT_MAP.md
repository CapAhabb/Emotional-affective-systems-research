# Project Map

## Authoritative navigation
- `README.md` — project overview and entry points.
- `PROJECT_STATUS.md` — current migration, verification, and gate state.
- `01_ARCHITECTURE/EMO_AI_MASTER_DETAIL_SPECIFICATION_V2.md` — proposed master detail specification (EMO-MDS-002, v2.0).
- `00_PROJECT_CONTROL/` — current project governance, provenance, and change control.
- `01_ARCHITECTURE/` — current canonical model boundary and master architecture documents.
- `02_ENGINE/P1_P4/` — P1–P4 base engine package and its imported tests/configurations/results.
- `03_WORKSTREAMS/P5_P7/` — P5–P7 branch-specific overlay on P1–P4.
- `03_WORKSTREAMS/P8/` — P8 branch-specific overlay on P5–P7.
- `03_WORKSTREAMS/WRAPPER/` — wrapper implementation, tests, and interface docs.
- `04_NEURAL_OBSERVATORY/` — observatory application and specifications.
- `05_RESEARCH/` — imported P1–P4 research scripts and documentation.
- `06_VERIFICATION/` — migration manifests and preserved audit reports.
- `99_HISTORICAL_REFERENCE/` — original Emo-AI origin documents and prior project-control records.

## Workstream composition

P1–P4 is the base package. P5–P7 is stored as a delta overlay containing only changed files. P8 is stored as a further overlay on P5–P7. This avoids duplicating identical base files and preserves the source branch relationships. Wrapper and Observatory are independent components; no runtime integration is implied by their co-location.

## Verification manifests

- `06_VERIFICATION/MIGRATION_MANIFEST.md`
- `06_VERIFICATION/P1_P4_MIGRATION_MANIFEST.md`
- `06_VERIFICATION/P1_P4_RESEARCH_MIGRATION_MANIFEST.md`
- `06_VERIFICATION/P5_P7_P8_MIGRATION_MANIFEST.md`
- `06_VERIFICATION/WRAPPER_OBSERVATORY_MIGRATION_MANIFEST.md`
- `06_VERIFICATION/ADDITIONAL_HISTORICAL_MIGRATION_MANIFEST.md`
