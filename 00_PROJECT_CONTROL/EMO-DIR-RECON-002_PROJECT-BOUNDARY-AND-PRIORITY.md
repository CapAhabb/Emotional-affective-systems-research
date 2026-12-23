# Project Boundary and Priority Directive

**Document ID:** `EMO-DIR-RECON-002`  
**Status:** **RATIFIED PROJECT-PRIORITY AND SCOPE DECISION**  
**Date:** 2026-12-23  
**Repository:** `CapAhabb/Emotional-affective-systems-research`  
**Authority:** User direction confirmed 2026-12-23  
**Change class:** Governance / project scope only

## 1. Decision

The active development path is narrowed to the Emo-AI core. Lake Command is an independent project and is deferred. Rescue Me AI remains a downstream application of the Emo-AI project and is not to be developed in parallel with the core research.

This decision separates project scope and sequencing. It does not split the Emo-AI research and Rescue Me AI into unrelated project identities.

## 2. Project boundaries

### 2.1 Emo-AI — active priority

Emo-AI is the active research and engineering priority.

The immediate objective is to stabilize, test, and validate the computational model before adding application-specific behavior, emotion labels, hand-off mappings, or product integrations.

The critical path is:

1. Reconcile and preserve the canonical architecture and notation.
2. Resolve outstanding mathematical, numerical, and implementation defects through controlled change management.
3. Establish reproducible runtime and property-based verification.
4. Measure model behavior, sensitivity, stability, limitations, and failure conditions.
5. Only after sufficient evidence, authorize downstream application work.

Existing governance locks remain in force unless separately changed through their required decision process. In particular, this directive does not change Gate A, Decision 9, or any previously recorded decision.

### 2.2 Rescue Me AI — downstream Emo-AI application

Rescue Me AI is a later application stage within the Emo-AI project lineage. It follows—not precedes or runs alongside—the core model stabilization and validation work.

Rescue Me may use validated Emo-AI capabilities for contextual interpretation or human-factors support where appropriate. It must not make affective inference a prerequisite for a safety response.

**Safety boundary:** deterministic emergency detection and escalation must remain independently operable and independently validated. Emo-AI must never suppress, delay, downgrade, or veto a deterministic safety trigger. A calm, unresponsive, or incapacitated person must receive the same safety response as any other person meeting the deterministic trigger conditions.

Any Rescue Me implementation will require its own safety, reliability, privacy, consent, operational, and failure-mode review. This directive does not authorize that implementation.

### 2.3 Lake Command — independent and deferred

Lake Command is a separate project, not a dependency or deliverable of the current Emo-AI critical path.

Lake Command is deferred to a later work period. Its existing research, source material, datasets, notes, and development history are to be preserved as-is. Deferral does not mean abandonment, deletion, deprecation, or transfer into the Emo-AI repository.

Lake Command's environmental and salmonid prediction objectives—including long-horizon patterns and higher-resolution day-to-day prediction—require their own data accumulation, validation, and forecasting work. They are not to expand the current Emo-AI scope.

## 3. Prohibited scope coupling

Unless separately authorized:

- Do not add Lake Command requirements, datasets, prediction logic, or integration work to the Emo-AI core.
- Do not make Lake Command a prerequisite for Emo-AI verification.
- Do not begin Rescue Me application implementation before the Emo-AI core has passed its applicable validation gates.
- Do not allow Rescue Me requirements to distort or prematurely specialize the domain-agnostic Emo-AI mathematical core.
- Do not use affective inference as a safety trigger, safety veto, or reason to delay deterministic escalation.
- Do not delete, rewrite, move, merge, or deprecate Lake Command materials as part of this separation.

## 4. Active priority and sequencing

| Order | Workstream | Status | Entry condition |
|---|---|---|---|
| 1 | Emo-AI core research, remediation, and verification | **ACTIVE PRIORITY** | Current |
| 2 | Rescue Me AI application | **DEFERRED — downstream of Emo-AI** | Core model sufficiently stabilized and validated; separate application/safety authorization |
| 3 | Lake Command | **DEFERRED — independent project** | Future prioritization and its own data/validation plan |

## 5. Change boundary

This is a governance decision only. It does not:

- modify P1–P4 engine source or parameters;
- assemble or remediate P5–P8 overlays;
- change the canonical mathematical architecture or notation;
- authorize wrapper, Observatory, Rescue Me, or Lake Command implementation;
- claim scientific, runtime, or safety validation;
- alter any other repository, branch, dataset, or project.

Implementation work remains subject to the existing change-control and verification requirements.

## 6. Acceptance statement

The project is to proceed on the shortest defensible path: stabilize and validate Emo-AI first; develop Rescue Me only as a subsequent application stage; keep Lake Command independent and deferred without disturbing its preserved work.

This directive records the user's explicit project-priority decision. Any future change to these boundaries requires an explicit superseding decision.
