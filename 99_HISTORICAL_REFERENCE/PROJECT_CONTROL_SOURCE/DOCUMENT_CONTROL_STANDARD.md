# Document Control Standard

**Document ID:** PC-003  
**Revision:** 0.1  
**Status:** DRAFT

## 1. Three distinct numbering systems

The repository uses separate identifiers for separate purposes:

1. **Document IDs** identify controlled documents and remain stable across revisions. Examples: `PAC-001`, `PC-001`, `DEC-009`.
2. **Directive IDs** identify governing directives. Existing identifiers such as `DIRECTIVE 008.1-R1` retain their established meaning and are not repurposed for ordinary documents.
3. **Section numbers** organize content inside one document. For example, `3.1` and `3.2` are local section references, not document IDs.

These systems must never be mixed.

## 2. Filenames

Use descriptive filenames in uppercase snake case with a Markdown extension. Do not prefix filenames with section numbers such as `3.1` or `3.2`.

Examples:
- `PROJECT_CHARTER.md`
- `BRANCH_BASELINE.md`
- `CONTRIBUTOR_HANDOFF.md`

Folder prefixes such as `00_`, `01_`, and `02_` are organizational ordering labels only. They do not assign document IDs.

## 3. Document header

Every controlled document must state:
- Document ID.
- Title.
- Revision.
- Status.
- Owner or approver.
- Creation/revision date.
- Source inputs and dependencies, where applicable.

## 4. Revisions and history

A revision changes document content; a document ID does not change. Preserve prior approved revisions and record supersession. Never rewrite Git history to correct a filename or document convention. Make corrections as new commits.

## 5. Status vocabulary

Use only: PROPOSED, DRAFT, IN_REVIEW, APPROVED, FROZEN, SUPERSEDED, ON_HOLD, BLOCKED, VERIFIED.

PRESENT is an inventory observation, not a document status. Record file presence separately from approval status.

## 6. Register integrity

The Architecture Document Register must list exact repository-relative paths and must not claim a file exists until verified in the branch. A proposal is not an existing document.
