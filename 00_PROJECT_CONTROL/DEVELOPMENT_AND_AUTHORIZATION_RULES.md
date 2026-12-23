# Development and Authorization Rules

## Status vocabulary

- **Proposed:** suggested, not accepted.
- **Draft:** text or implementation under review.
- **Approved specification:** accepted normative design text; not implementation authorization by itself.
- **Authorized implementation:** explicit permission to modify a defined scope.
- **Implemented:** artifact exists at a named commit.
- **Verified:** required checks ran against that exact commit and evidence is recorded.
- **Accepted:** verification/review criteria were met and the project owner accepted the result.
- **HOLD:** work is not authorized to proceed on the held decision.
- **BLOCKED:** a named gate has not been satisfied.

## Change control

1. State exact repository, branch, commit, and target files before modifying existing implementation.
2. Preserve a clean rollback point before authorized code changes.
3. Do not expand the six-coordinate model scope without an explicit decision.
4. Keep canonical engine, wrapper, observatory, and research-instrument work separate.
5. Do not convert a draft directive into implementation authorization.
6. Do not silently alter accepted decisions or historical reports.
7. Every code change requires focused regression tests and recorded output.
8. Every migration requires source-to-destination content verification.
9. Label scientific claims as established evidence, prior art, hypothesis, or project result.
10. Do not report success until the remote repository state or test output has been inspected.

## Current recorded constraints

- Gate A: BLOCKED.
- Decision 9: HOLD.
- Decision 1, Decision 2 (Approach A), and Decision 7 remain recorded prior decisions; preserve their exact records and verify source documents during migration.
- Category S specification work is not implementation authorization.