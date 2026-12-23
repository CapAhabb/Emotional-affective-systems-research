# Project Status

**Status date:** 2026-12-23  
**State:** Initial consolidation; migration and verification in progress.

## Current canonical design boundary

- Three paired axes: X, Y, Z.
- Six independent unipolar coordinates: `[+X, -X, +Y, -Y, +Z, -Z] ∈ [0,1]^6`.
- Six adaptive baselines: `B(t) ∈ [0,1]^6`.
- Opposing activations remain independent and do not cancel.
- No 12-dimensional expansion, no RASS, and no observer implementation in the canonical engine.

This is the current design boundary. Conformance of each extant implementation and document remains to be checked.

## Workstream status

| Area | Known source state | ASRE migration state |
|---|---|---|
| Original concept | `emo-echo-complete` contains original concept/specification lineage | Not yet migrated or revalidated |
| P1–P4 engine | Reported baseline short SHA `d0cd3b7bd3708a5c` | Exact full hash and source content require re-verification |
| P5–P7 | Separate source branch exists | Keep separate; migration pending |
| P8 | Separate branch descends from P5–P7 | Keep separate; migration and acceptance pending |
| Wrapper | Implementation commit `7e57d80...` is on source `main`, not `test-wrapper` | Interface/dependency audit pending |
| Neural Observatory | Visualization application/specification exists | Migrate separately; visualization is not validated neural localization |
| Gate A | BLOCKED in recorded project state | Remains BLOCKED |
| Decision 9 | HOLD in recorded project state | Remains HOLD |

## Known audit findings to preserve and revalidate

Prior audits recorded shape handling that can silently reset or broadcast, custom event-time behavior, midpoint Euler behavior in EXACT mode, baseline dwell accounting, and ignored evidence metadata. These findings must be rechecked against the exact imported commit; do not assume they are fixed or necessarily present in a later baseline.

## Status discipline

- A passing test must name the commit, command, environment, and captured result.
- A fix must identify the defect, code change, regression test, and verification evidence.
- Specification approval is not implementation authorization.
- Migration is complete only when source and destination paths and SHA-1 checksums are recorded and compared.
- Software tests do not by themselves establish scientific validity.