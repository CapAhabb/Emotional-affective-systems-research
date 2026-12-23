# Migration and Verification Plan

## Objective

Create one clean, navigable, authoritative research repository without losing source history, mixing workstreams, or presenting unverified implementation as accepted science or engineering.

## Sequence

### 1. Freeze and inventory
- Record source repository, branch, commit, tree SHA, and recursive tree.
- Classify tracked files as canonical, implementation, test, experiment, audit evidence, research source, generated output, cache, duplicate, or unknown.
- Exclude caches, local environments, temporary files, and redundant archives from the clean destination unless explicitly retained as evidence.
- Do not discard source artifacts during inventory.

### 2. Establish authority
- Identify current canonical architecture and governing decisions.
- Resolve conflicting versions by recorded decision, not filename date or branch name.
- Keep proposed, draft, approved, implemented, verified, and accepted statuses distinct.
- Preserve the origin of Emo-AI in `emo-echo-complete`.

### 3. Migrate by workstream
- Import the canonical engine only from an exact, verified source commit.
- Keep P5–P7 and P8 separate, with their own specifications, code, tests, and status.
- Migrate wrapper and observatory separately; audit dependencies and claims before marking usable.
- Import research and audit reports with provenance and original status.

### 4. Verify each migration unit
- Compare source and destination bytes.
- Compute and record SHA-1.
- Record source/destination paths and source commit.
- Verify destination commit contains expected files.
- Run tests only after identifying exact target and supported environment.
- Report test output as observed; do not infer scientific validity from software tests.

### 5. Establish ASRE as authoritative
Only after migration and verification, publish the completed migration manifest, canonical engine commit, accepted specifications, and workstream status. Make a separate explicit decision about archiving, hiding, or deprecating old repositories.

## Explicit non-actions

Until separately authorized and verified, do not delete, archive, hide, rename, force-push, or rewrite any source repository or branch. The existence of ASRE does not make any source repository obsolete.