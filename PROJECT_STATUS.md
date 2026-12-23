# Project Status

**Status date:** 2026-12-23  
**State:** Consolidation active; original concept documents and P1–P4 source package imported; verification and remaining workstreams pending.

## Current canonical design boundary

- Three paired axes: X, Y, Z.
- Six independent unipolar coordinates: `[+X, -X, +Y, -Y, +Z, -Z] ∈ [0,1]^6`.
- Six adaptive baselines: `B(t) ∈ [0,1]^6`.
- Opposing activations remain independent and do not cancel.
- No 12-dimensional expansion, no RASS, and no observer implementation in the canonical engine.

This is the current design boundary. Conformance of each extant implementation and document remains to be checked.

## Migration status

| Area | ASRE state |
|---|---|
| Original Emo-AI origin documents | Four text files imported byte-identically; master specification PDF still source-linked/pending binary migration |
| P1–P4 engine | Python modules, tests, package metadata, YAML configurations, counterexamples, and JSON metrics imported; 51 files verified by matching Git blob SHA-1 |
| P1–P4 research scripts and documents | Imported from the same source commit; separate migration manifest still to be completed |
| P1–P4 audit reports | Directives 005–007 reports imported; exact manifest verification pending |
| P5–P7 | Separate source branch; not yet migrated |
| P8 | Separate source branch; not yet migrated |
| Wrapper | Implementation commit `7e57d80...` is on source `main`, not `test-wrapper`; not yet migrated |
| Neural Observatory | Visualization application/specification exists; not yet migrated |
| Gate A | BLOCKED in recorded project state |
| Decision 9 | HOLD in recorded project state |

## Verified migration evidence

- [Original Emo-AI origin-document manifest](06_VERIFICATION/MIGRATION_MANIFEST.md): 4/4 files byte-identical; source/destination Git blob SHA-1 values match.
- [P1–P4 engine import manifest](06_VERIFICATION/P1_P4_MIGRATION_MANIFEST.md): 51/51 files have matching source/destination Git blob SHA-1 values.

## Known audit findings to preserve and revalidate

Prior audits recorded shape handling that can silently reset or broadcast, custom event-time behavior, midpoint Euler behavior in EXACT mode, baseline dwell accounting, and ignored evidence metadata. Revalidate these against the exact imported commit; do not assume they are fixed or necessarily present in a later baseline.

## Verification boundary

No tests have been executed in the new repository. Imported test files are preserved source artifacts, not passing test evidence. Matching Git blob SHA-1 values establish content identity only; they do not establish runtime compatibility, correctness, or scientific validity.

## Status discipline

- A passing test must name the commit, command, environment, and captured result.
- A fix must identify the defect, code change, regression test, and verification evidence.
- Specification approval is not implementation authorization.
- Migration is complete only when source and destination paths and SHA-1 checksums are recorded and compared.
- Software tests do not by themselves establish scientific validity.