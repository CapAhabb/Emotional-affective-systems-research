# Emo-AI --- Project Control and Architecture Document Specification

**Deliverable ID:** PAC-001\
**Document status:** Proposed project-control baseline; owner approval
required\
**Prepared:** 2026-12-23\
**Target branch:** `bio-atlas-spatial-architecture`\
**Repository:** `CapAhabb/Emo_strict_audit_-_fix`\
**Governing technical specification under review:**
`DIRECTIVE 008.1-R1 — Instance Isolation and Snapshot Contract`

------------------------------------------------------------------------

## 1. Purpose

This document defines how the `bio-atlas-spatial-architecture` branch is
to be organized, governed, documented, and audited.

The branch contains inherited repository material as well as new
architecture work. The new work must not silently replace, relocate,
rename, reinterpret, or overwrite inherited engine files or historical
records.

Project Control is the administrative authority for document identity,
status, provenance, approval, and implementation authorization. It does
not supersede the governing technical specifications.

The objectives are:

1.  Preserve repository and engine provenance.
2.  Maintain one authoritative version of each approved specification.
3.  Distinguish proposed architecture from accepted decisions and
    verified implementation.
4.  Keep biological research, mathematical architecture, spatial
    representation, visualization, and engine implementation traceable
    but separate.
5.  Prevent accidental code changes while specifications and gates
    remain under review.
6.  Make the branch understandable to every human or AI contributor
    without relying on conversational history.

## 2. Authority and precedence

Documents in this project shall use the following authority order:

1.  **Owner decisions and explicit authorization** --- determine
    accepted choices, holds, and permitted work.
2.  **Approved governing directives** --- define binding technical and
    architectural contracts within their stated scope.
3.  **Approved subordinate specifications** --- define implementation
    details consistent with governing directives.
4.  **Research assessments and evidence reports** --- provide evidence
    and recommendations; they do not independently change architecture.
5.  **Plans, proposals, drafts, and working notes** ---
    non-authoritative until explicitly approved.

A lower-level document must not silently amend or contradict a
higher-level document. Conflicts must be recorded in the decision
register and referred to the owner.

A test report may establish that an implementation passes or fails a
specified test. It cannot, by itself, change the specification that
defines the test.

## 3. Project Control responsibilities

The `00_PROJECT_CONTROL/` directory is the entry point for the branch.

It shall contain:

### 3.1 `PROJECT_CHARTER.md`

Defines:

-   Project purpose and intended outcomes.
-   Scope and explicit exclusions.
-   Relationship to the existing Emo-AI engine.
-   Separation from Northstar, CEREBRO, and unrelated projects.
-   Intended contributors and review responsibilities.
-   Governing principles and authorization boundaries.

### 3.2 `BRANCH_BASELINE.md`

Records:

-   Repository name and exact branch name.
-   Branch creation point and parent commit.
-   Current branch HEAD commit.
-   Remote URL and remote-tracking status, when verified.
-   Engine source commit and full engine fingerprint.
-   Relevant tags and bundle identities.
-   Inherited directory structure.
-   Known discrepancies between local bundle, local checkout, and remote
    repository.
-   Date and method of each verification.

A local bundle match must not be described as live remote verification.
Record those as separate evidence statements.

### 3.3 `DOCUMENT_CONTROL_STANDARD.md`

Defines document identity and lifecycle rules:

-   Unique document ID.
-   Canonical filename.
-   Title.
-   Revision.
-   Status.
-   Owner/approver.
-   Author or producing agent.
-   Creation and last-revision dates.
-   Source inputs and dependencies.
-   Supersedes/superseded-by relationships.
-   Approval record.
-   Content fingerprint for approved versions.

### 3.4 `ARCHITECTURE_DOCUMENT_REGISTER.md`

The authoritative index of all project documents.

Every document entry must include:

  -----------------------------------------------------------------------
  Field                               Requirement
  ----------------------------------- -----------------------------------
  Document ID                         Unique stable identifier

  Canonical filename                  Exact repository-relative path

  Title                               Full document title

  Revision                            Explicit revision, such as `0.1`,
                                      `R1`, or `1.0`

  Status                              Controlled status from §4

  Authority level                     Owner decision, governing
                                      directive, subordinate
                                      specification, evidence, or working
                                      material

  Owner                               Person responsible for approval

  Source/dependencies                 Documents, commits, or evidence on
                                      which it depends

  Supersedes                          Prior document, if any

  Fingerprint                         SHA-256 for approved immutable
                                      revisions

  Notes                               Open issues, holds, or verification
                                      limitations
  -----------------------------------------------------------------------

The register must not claim a document exists until its file is present
and verified in the branch.

### 3.5 `DEVELOPMENT_AND_AUTHORIZATION_RULES.md`

Defines permitted work by authorization state:

-   Documentation-only work.
-   Read-only inspection and audit.
-   Test execution without source modification.
-   Code modification.
-   Integration or merge.
-   Release/tagging.

No contributor or agent may infer implementation authorization from
specification approval, test planning, or a recommendation.

### 3.6 `CONTRIBUTOR_HANDOFF.md`

Provides a concise handoff for Gemini, Claude, ChatGPT, and human
contributors:

-   Read the Project Charter first.
-   Read the branch baseline.
-   Read the document register.
-   Read the current governing directive before proposing changes.
-   Respect recorded decisions and HOLD statuses.
-   Do not create competing canonical specifications.
-   Report exact files, commits, hashes, commands, and test outcomes.
-   Separate verified facts, hypotheses, recommendations, and unresolved
    questions.
-   Stop at the authorization boundary.

## 4. Controlled document statuses

Use only these statuses in the document register:

  -----------------------------------------------------------------------
  Status                              Meaning
  ----------------------------------- -----------------------------------
  `PROPOSED`                          Suggested structure or content; not
                                      yet accepted

  `DRAFT`                             Being authored or revised

  `IN_REVIEW`                         Submitted for review; not approved

  `APPROVED`                          Owner-approved and authoritative
                                      within its scope

  `FROZEN`                            Approved revision locked against
                                      silent edits; changes require a new
                                      revision

  `SUPERSEDED`                        Replaced by a later approved
                                      document; retained for history

  `ON_HOLD`                           Work or decision deliberately
                                      paused

  `BLOCKED`                           Cannot proceed because a required
                                      gate, dependency, or authorization
                                      is absent

  `VERIFIED`                          A specific claim or implementation
                                      result has passed its stated
                                      verification; this is an evidence
                                      status, not a general document
                                      approval
  -----------------------------------------------------------------------

`APPROVED` and `VERIFIED` are not interchangeable. A specification may
be approved while its implementation remains unverified.

## 5. Revision and file integrity rules

1.  Never overwrite an approved or frozen document without recording a
    new revision.
2.  Preserve superseded documents and their fingerprints.
3.  Use stable document IDs even when filenames or revisions change.
4.  Store evidence receipts with the exact target commit and full engine
    fingerprint.
5.  A short hash may be displayed for convenience but must not replace a
    full SHA-256 value in evidence records.
6.  Do not use a document's filename, timestamp, or conversational
    mention as proof that it is committed.
7.  Verify file existence, path, Git status, and commit identity before
    marking a register entry as present.
8.  Do not move or rename inherited repository files as part of
    architectural organization unless a separate owner-approved
    migration explicitly authorizes it.

## 6. Branch organization

The following is the proposed organization for new architecture
documentation. It is not a claim that all directories or files already
exist.

``` text
bio-atlas-spatial-architecture/
│
├── 00_PROJECT_CONTROL/
│   ├── PROJECT_CHARTER.md
│   ├── BRANCH_BASELINE.md
│   ├── DOCUMENT_CONTROL_STANDARD.md
│   ├── ARCHITECTURE_DOCUMENT_REGISTER.md
│   ├── DEVELOPMENT_AND_AUTHORIZATION_RULES.md
│   └── CONTRIBUTOR_HANDOFF.md
│
├── 01_BIOLOGICAL_RESEARCH/
│   ├── RESEARCH_PLAN.md
│   ├── SOURCE_REGISTER.md
│   ├── BRAIN_ATLAS_AND_COORDINATE_REFERENCE.md
│   └── EVIDENCE_ASSESSMENT.md
│
├── 02_SPATIAL_ARCHITECTURE/
│   ├── SPATIAL_ARCHITECTURE_OVERVIEW.md
│   ├── INDEPENDENT_INSTANCE_ARCHITECTURE.md
│   ├── DIRECTIVE_008_1_R1_INSTANCE_ISOLATION_AND_SNAPSHOT_CONTRACT.md
│   └── INSTANCE_BOUNDARY_AND_DATA_FLOW.md
│
├── 03_MATHEMATICAL_CORRESPONDENCE/
│   ├── SIX_COORDINATE_MODEL_REFERENCE.md
│   ├── SPATIAL_MAPPING_SPECIFICATION.md
│   └── MATHEMATICAL_VALIDATION_PLAN.md
│
├── 04_OBSERVATORY/
│   ├── OBSERVATORY_REQUIREMENTS.md
│   ├── PATHWAY_WEB_VIEW_SPECIFICATION.md
│   ├── CLEAR_GLASS_KINETIC_CHAMBER_SPECIFICATION.md
│   └── RENDERING_AND_CONSUMER_BOUNDARIES.md
│
├── 05_EXPERIMENTS/
│   ├── EXPERIMENT_REGISTER.md
│   ├── TEST_REGISTER.md
│   ├── T5_SNAPSHOT_IMMUTABILITY/
│   │   ├── JAVASCRIPT_RESULTS/
│   │   ├── PYTHON_RESULTS/
│   │   └── EVIDENCE_RECEIPTS/
│   └── REPRODUCIBILITY/
│
├── 06_DECISIONS/
│   ├── DECISION_REGISTER.md
│   ├── DECISION_001_TARGET_BASELINE.md
│   ├── DECISION_002_SNAPSHOT_IMMUTABILITY.md
│   ├── DECISION_007_HISTORICAL_STATE_OWNERSHIP.md
│   └── DECISION_009_PROCESS_ISOLATION.md
│
├── 07_DELIVERABLES/
│   ├── DELIVERABLE_REGISTER.md
│   └── [approved research and architecture packages]
│
└── [INHERITED REPOSITORY CONTENT — PRESERVE IN PLACE]
```

The directory layout may be adapted to the actual repository after
inventory. The inherited source tree must remain distinguishable from
the new documentation structure.

## 7. Architecture workstream boundaries

The workstreams are related but must remain distinct:

### 7.1 Biological research

Establishes what published neuroscience evidence supports about
functional activation, brain regions, networks, and measurement
limitations.

Research records must distinguish direct measurements, derived
statistics, interpretations, and hypotheses. BOLD is a hemodynamic proxy
and must not be described as a direct measurement of neuronal firing.

### 7.2 Spatial architecture

Defines independent instance spaces, coordinate references, isolation
boundaries, spatial transforms, and data ownership.

The spatial model must not silently alter the canonical Emo-AI
mathematical state.

### 7.3 Mathematical correspondence

Defines any relationship between the six-coordinate Emo-AI state and
spatial or biological representations.

The existing six-coordinate scope remains:

-   Three paired axes: X, Y, Z.
-   Six independent unipolar coordinates: `[+X, -X, +Y, -Y, +Z, -Z]`.
-   Six adaptive baselines.
-   Independent opposing activation; no cancellation into a net scalar.
-   No 12-dimensional expansion.
-   No RASS.
-   No observer implementation unless separately authorized.

Any proposed mapping to biological measurements must be explicitly
classified as hypothesis, research-supported correspondence, or
validated relationship.

### 7.4 Observatory

Defines how data is presented and inspected. Rendering state is not
authoritative engine state. Viewer-derived values must not write back
into the engine or become a competing source of truth.

### 7.5 Experiments and evidence

Contains reproducible tests, configurations, raw results, evidence
receipts, and analysis. Planned tests must never be reported as executed
tests.

## 8. Current governing technical specification: DIRECTIVE 008.1-R1

`DIRECTIVE 008.1-R1 — Instance Isolation and Snapshot Contract` is the
governing specification for the instance-isolation and snapshot work.

Its scope includes:

-   Independent computational instance boundaries.
-   Ownership of six-coordinate engine state.
-   Snapshot creation and consumer isolation.
-   Canonical cross-language serialization.
-   JavaScript and Python snapshot immutability.
-   T5 mutation, invariance, continuation, and cross-consumer acceptance
    criteria.
-   Evidence receipt requirements.
-   Implementation authorization and gate conditions.

Category S consists of the revised §6.2, §6.3, and T5 text. It is a
specification revision, not an implementation result.

### 8.1 Category S review state

The latest submitted revision includes these corrections:

1.  Seven authoritative canonical hash domains, with I8 fault records
    included in receipt domain `0x06`; no separate I8 domain byte.
2.  Exact int64, float64, and non-finite typed-envelope grammars.
3.  Full 64-character engine SHA-256 in T5 evidence receipts.
4.  Rejection of non-enumerable JavaScript own string properties.
5.  Explicit Proxy trust-boundary treatment.
6.  Cross-language UTF-8 byte ordering for normalized object keys.
7.  Python object extraction allow-list.
8.  Dense JavaScript array requirements.
9.  Immediate integrity checks separated from K-step continuation
    checks.

The supplied sample snapshot vector remains the stated reference vector:

-   Encoded stream length: 111 bytes.
-   SHA-256:
    `f131ecf805ae56b6fdd81a6c5ffcea4bad19d40bd6e0c7f965d359521ad755ed`.

This reference vector was independently reconstructed and matched during
review. That verifies the sample against the stated encoding rules; it
does not verify complete JavaScript/Python implementations.

### 8.2 Final bounded clarification before Category S freeze

The trusted JSON wire boundary must reject duplicate object member names
before ordinary object materialization.

This includes:

-   Exact duplicate JSON member names.
-   Distinct names that normalize to the same NFC key.
-   Duplicate names inside typed-envelope descriptors.

Default `JSON.parse()` and default Python `json.loads()` behavior must
not be treated as sufficient because duplicate members may be
overwritten during parsing.

The implementation must use a parser or pre-materialization validation
mechanism that detects duplicates before values are collapsed into
ordinary objects. Rejection must occur before canonicalization, snapshot
construction, or typed-envelope decoding.

Once this clarification is incorporated, the Category S text may be
submitted for owner sign-off and frozen as a specification revision. Do
not reopen unrelated architecture questions during that sign-off.

## 9. Decision register --- current known records

The following reflects the decisions currently reported in the project
record. Confirm each against the actual decision files before treating
the register as repository-verified.

  ---------------------------------------------------------------------------------------------
  Decision                Recorded position                             Status
  ----------------------- --------------------------------------------- -----------------------
  1 --- Target baseline   Commit                                        Locally verified; live
                          `3c8a6a4030cfd44e99d8bbc7b41956085c41b853`;   remote confirmation
                          full engine fingerprint recorded below        open

  2 --- Snapshot          Approach A: consumer-owned ordinary           Recorded
  immutability            objects/arrays, recursively frozen; typed     
                          arrays excluded from public snapshot          
                          interface                                     

  7 --- Historical state  `dwell_on_time`, `dwell_off_time`, and        Recorded
  ownership               `baseline_dwell_time` are engine-owned;       
                          `localSustainedDwell` is viewer-owned         

  9 --- Process isolation Static audit found no mutable module globals; ON HOLD
                          dynamic fresh-vs-dirty process check          
                          unresolved                                    
  ---------------------------------------------------------------------------------------------

Target engine fingerprint:

`d0cd3b7bd3708a5cc505dd6d46a2b721689795fb003c81e5cc596f95c411f2fe`

Target commit:

`3c8a6a4030cfd44e99d8bbc7b41956085c41b853`

The branch baseline record must retain the distinction between local
bundle verification and live remote confirmation.

## 10. Gate and authorization status

At the time this deliverable was prepared:

-   Category S: revised text submitted; final duplicate-JSON-member
    clarification required before freeze.
-   Decisions 1, 2, and 7: unchanged.
-   Decision 9: ON HOLD.
-   Gate A: BLOCKED.
-   Code modifications: not authorized.
-   Implementation readiness: not established.
-   T5 execution: not established by this specification review.

Approval of Category S does not unblock Gate A automatically. Gate
conditions must be satisfied using the evidence and authorization
required by the governing directive.

## 11. Required handoff and audit behavior

Every contributor handoff must state:

1.  Exact repository and branch.
2.  Exact target commit and full engine fingerprint.
3.  Exact files inspected or changed.
4.  Whether the work was read-only, documentation-only, test-only, or
    code-modifying.
5.  Commands executed and their exit status.
6.  Tests executed and their actual results.
7.  Evidence file paths and hashes.
8.  Decisions relied upon.
9.  Unresolved issues and blocked gates.
10. Whether any owner authorization was requested or received.

Reports must use four distinct labels:

-   **Verified fact:** directly supported by inspected files, executed
    commands, or reproducible tests.
-   **Interpretation:** reasoned explanation of verified facts.
-   **Hypothesis:** plausible but unverified proposition.
-   **Recommendation:** proposed action requiring owner consideration or
    authorization.

Do not report a proposed file, planned test, or expected result as
completed work.

## 12. Project Control document register — verified branch inventory

The following files were present in the branch before the corrective commit. Their paths are being standardized in this commit. Document IDs are stable identifiers; they are not section numbers or filename sequence numbers.

| Document ID | Canonical filename | Title | Revision | Status |
|---|---|---|---|---|
| PAC-001 | `00_PROJECT_CONTROL/PROJECT_CONTROL_AND_ARCHITECTURE_SPECIFICATION.md` | Project Control and Architecture Specification | 0.1 | PROPOSED |
| PC-001 | `00_PROJECT_CONTROL/PROJECT_CHARTER.md` | Project Charter | 0.1 | DRAFT |
| PC-002 | `00_PROJECT_CONTROL/BRANCH_BASELINE.md` | Branch Baseline | 0.1 | DRAFT |
| PC-003 | `00_PROJECT_CONTROL/DOCUMENT_CONTROL_STANDARD.md` | Document Control Standard | 0.1 | DRAFT |
| PC-004 | `00_PROJECT_CONTROL/ARCHITECTURE_DOCUMENT_REGISTER.md` | Architecture Document Register | 0.1 | DRAFT |
| PC-005 | `00_PROJECT_CONTROL/DEVELOPMENT_AND_AUTHORIZATION_RULES.md` | Development and Authorization Rules | 0.1 | DRAFT |
| PC-006 | `00_PROJECT_CONTROL/CONTRIBUTOR_HANDOFF.md` | Contributor Handoff | 0.1 | DRAFT |

The register records only files that exist in the branch after this corrective commit. Other architecture documents remain proposed until created and verified. Directory prefixes such as `00_` provide folder ordering only; they are not document identifiers. Section numbers such as `3.1` are local to a document and must never be used as document IDs or filename prefixes.

## 13. Immediate next actions

1.  Incorporate the duplicate-JSON-member rejection rule into Category S
    §1.3.
2.  Submit the complete revised Category S sections for owner sign-off.
3.  If approved, freeze the exact text, assign a revision, and record
    its SHA-256.
4.  Create or verify the Project Control files in the branch.
5.  Inventory the actual branch before adding any more architecture
    documents.
6.  Compare the inventory against the proposed register and mark each
    item accurately.
7.  Preserve inherited repository content and record its provenance.
8.  Keep Gate A blocked and code modifications unauthorized until the
    owner explicitly changes those states.

------------------------------------------------------------------------

## Approval record

**Project Control baseline:** Proposed; owner approval required.\
**Category S specification:** Awaiting the final §1.3 duplicate-member
clarification and owner sign-off.\
**Implementation authorization:** Not granted by this document.\
**Gate A:** BLOCKED.

  Approval                                     Name / record   Date
  -------------------------------------------- --------------- ---------
  Owner approval of Project Control baseline   Pending         Pending
  Owner sign-off of Category S                 Pending         Pending
  Category S frozen revision and SHA-256       Pending         Pending
