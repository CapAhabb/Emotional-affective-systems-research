# Notation & Engine-Identity Reconciliation Directive

**Document ID:** `EMO-DIR-RECON-001`  
**Status:** READ-ONLY GOVERNANCE ARTIFACT — **CORRECTED AND PUBLISHED; NOT IMPLEMENTATION AUTHORIZATION**  
**Date:** 2026-12-23  
**Repository:** `CapAhabb/Emotional-affective-systems-research`  
**Inspected baseline commit:** `a03ced6c5cc8336c76912f88653645c4f5fc66c9`  
**Local comparison baseline:** `/home/kali/antigravity/Untitled/emo-ai-chronological/src/emo_ai/`  
**Governance lock:** **Gate A: BLOCKED** · **Decision 9: HOLD** · Decisions 1, 2 (Approach A), and 7 unchanged.

> [!IMPORTANT]
> ## Read-only boundary and status separation
>
> This directive records a reconciliation. It does not itself modify or authorize modification of engine source, canonical model documents, P5–P8 overlays, wrapper, Observatory, or Lake Command integration. The P1–P4 baseline and historical fingerprint `d0cd3b7bd3708a5c` remain untouched.
>
> Findings are distinguished as **VERIFIED FINDING**, **UNVERIFIED / OPEN**, or **PROPOSED CORRECTION**. Verification statements below describe the reported inspection and its stated scope; they do not imply that runtime tests or scientific validation occurred. Proposed corrections take effect only through separately authorized change control.

## 1. Executive summary

| Target | Status | Finding |
|---|---|---|
| P1–P4 identity, `d0cd3b7bd3708a5c` | **VERIFIED FINDING — byte identity only** | Ten Python files reportedly match the local workspace byte-for-byte; 10/10 Git blob SHA-1 values match the migration manifest; the aggregate SHA-256 fingerprint reproduces. This is not migration acceptance. |
| ASRE runtime | **UNVERIFIED / OPEN** | No tests, package installations, or builds were run in ASRE. |
| Master Spec V2 symbol `P` | **VERIFIED FINDING — conflict** | V2 §4.1 calls `P` “Input or perturbation”; P1–P4 consistently use `P(t)` for escalation state/pressure. |
| Master Spec V2 symbol `κ` | **VERIFIED FINDING — conflict** | V2 §4.1 calls `κ` persistence/stiffness; P1–P4 use it as input sensitivity/gain multiplying `u(1-E)`. |
| P1–P4 `κ` consistency | **VERIFIED FINDING — semantic consistency** | Consistent across source, equations, configs, and research documents. Open boundary discrepancy: spec `> 0`, runtime validation `>= 0`. Historical experiment constants differ from locked defaults without changing the parameter's meaning. |
| Historical P8 label collision | **VERIFIED FINDING** | Two distinct workstreams use P8: Arch C one-step `θ_crit` lag + G9 metadata, and coordinate-local persistence `L_i∈{0,1,2}`. Neither is renamed here. |
| P5–P7 and coordinate-local P8 overlays | **UNVERIFIED / OPEN** | Imported as delta overlays, not assembled or runtime-tested as one engine. P8 remediation remains pending. |

## 2. Authoritative P1–P4 notation and V2 conflict

### 2.1 Established P1–P4 definitions — VERIFIED FINDING

Sources: `02_ENGINE/P1_P4/src/emo_ai/*.py` and `05_RESEARCH/P1_P4_DOCUMENTATION/MATHEMATICAL_SPECIFICATION.md`.

| Symbol | Established meaning | Type / domain | Principal source |
|---|---|---|---|
| `ℐ` (`\mathcal{I}`) | Directional coordinate index set `{+X,-X,+Y,-Y,+Z,-Z}` | Set; `|ℐ|=6` | Mathematical specification, §1 |
| `E(t)` | Primary activation vector | `[0,1]^6` | `state.py`; specification §2 |
| `B(t)` | Adaptive baseline / local reference | `[0,1]^6` | `state.py`, `baselines.py` |
| `D(t)` | Coordinate-local displacement `E-B` | `[-1,1]^6` | `coordinates.py` |
| `R^+,R^-` | Directional upward/downward headroom ratios | Each `[0,1]^6` | `coordinates.py` |
| `P(t)` | Escalation state/pressure; B1 shape (1), B2 (3), B3 (6), C shape (1) plus mode | `[0,1]^d`, `d∈{1,3,6}` | `state.py`, `escalation.py`, specification §§ escalation |
| `m(t)` / `mode` | Discrete hybrid operating mode (Arch C) | `{0,1}` | `state.py`, specification |
| `a` / `raw_appraisal` | Raw directional impulse magnitudes attached to an incoming event | `[0,1]^6` | `provenance.py`, specification |
| `u(t)` | Validated effective impulse driving primary state (`u_step`; escalation-permitted subset `u_esc_step`) | `\mathbb R_{\ge0}^6`; unfiltered/direct callers may pass signed arrays | `primary_dynamics.py`, specification |
| `λ` (`lambda_0, lambda_eff`) | Recovery/decay rate pulling activation toward baseline; escalation modulation slows recovery | Positive, shape (6) | `primary_dynamics.py`, specification |
| `κ` (`kappa_0, kappa_eff`) | Input sensitivity/gain scaling `u_i(1-E_i)`; escalation-modulated | Runtime accepts `>=0`; spec says `>0`; shape (6) | `primary_dynamics.py`, `escalation.py` |
| `β_{ij}` | Cross-coordinate primary coupling matrix; default zero | `\mathbb R^{6×6}`, zero diagonal | `primary_dynamics.py`, specification |
| `t` | Continuous simulation time | `\mathbb R_{\ge0}` | `state.py` |

### 2.2 Master Spec V2 findings — VERIFIED FINDING

A reported scan of the 447-line `01_ARCHITECTURE/EMO_AI_MASTER_DETAIL_SPECIFICATION_V2.md` found the direct symbol conflicts and alignment gaps concentrated in §4.1 (lines 140–149):

| V2 location | Existing text/state | Classification |
|---|---|---|
| §4.1 line 148: `P` = “Input or perturbation” | Conflicts with established `P(t)` = escalation state/pressure | Direct conflict |
| §4.1 line 147: `κ` = “Persistence or stiffness-related parameters” | Conflicts with `κ` = input sensitivity/gain; `λ` controls recovery/decay | Direct conflict |
| §4.1 line 146: `λ` = “Decay-related parameters” | Broadly correct but omits recovery toward `B_i` and escalation modulation | Precision gap |
| §4.1 table omissions | No entries for `u(t)`, `a`, `m(t)`, or `β_{ij}` | Omission |
| §§2.1/2.3: `E,B,D` | Aligned with P1–P4 and non-cancellation invariant | No conflict |

The reported scan found no additional mathematical-symbol occurrences of `P`, `κ`, `λ`, `u`, or `U` outside §4.1. Plain-language uses of “persistence,” “stiffness,” and “perturbation” are not themselves symbol definitions.

### 2.3 Proposed V2 corrections — PROPOSED CORRECTION; NOT APPLIED

1. Preserve `P(t)` exclusively for escalation state/pressure. Do not rename it in engine code.
2. Use **`u(t)` as the single canonical input symbol**. Do not introduce `U(t)` or `I(t)`. Keep `a` for raw appraisal, `u(t)` for validated effective impulse, and `P(t)` for escalation state/pressure. Avoid `I(t)`: `ℐ` already denotes the six-coordinate index set, and `I` denotes visual intensity in the Observatory mapping.
3. Define `κ` as “Input sensitivity / gain parameter (`κ_{i,0}`, modulated to `κ_eff`).”
4. Define `λ` as “Baseline recovery / decay rate toward `B_i` (`λ_{i,0}`, modulated to `λ_eff`; controls post-input persistence).”
5. Keep the `κ` domain discrepancy open as a specification decision. Do not silently change either the specification or runtime validation as a documentation-only edit.

## 3. P1–P4 `κ` consistency audit

### 3.1 Engine modules — VERIFIED FINDING

| Module | Role of `κ` | Result |
|---|---|---|
| `primary_dynamics.py` | `dE=-λ(E-target_B)+κu(1-E)`; computes effective gain and equilibrium; rejects negative `κ`, accepts zero | Input sensitivity/gain |
| `escalation.py` | All four modulation laws (`ORIGINAL`, `MICHAELIS_MENTEN`, `EXP_SATURATING`, `BOUNDED_HILL`) modulate input gain. At zero escalation or zero modulation parameters, baseline gain is preserved; under positive escalation and positive modulation parameters, gain increases. Arch C mode 1 additionally applies `mode1_kappa_scale` (default 1.40; validated positive). | Consistent |
| `integration.py` | Passes computed `κ` unchanged to derivative and exact-step functions | Consistent |
| `baselines.py`, `coordinates.py`, `metrics.py`, `provenance.py`, `simulation.py`, `state.py`, `__init__.py` | No direct `κ` role | Not applicable |

### 3.2 Equations, configurations, and research documents — VERIFIED FINDING

- `MATHEMATICAL_SPECIFICATION.md`: labels `κ_{i,0}` as input sensitivity and uses it in `u_i(t)(1-E_i(t))`; documents BOUNDED_HILL defaults `delta_kappa_max=0.60`, `k_sat_kappa=0.25`, `hill_n=1.0`, and Arch C scale 1.40.
- `FEEDBACK_STABILITY_ANALYSIS.md`: distinguishes `m_λ` (recovery half-time) from `m_κ` (steady-state gain without extending post-input persistence).
- `PARAMETER_IDENTIFIABILITY_ANALYSIS.md`: treats `κ_0`, `m_κ`, `δ_{κ,max}`, and `K_κ` as input-gain parameters.
- `EXCITATION_PROTOCOL_DESIGN.md` and experiment reports: use `κ` for onset slope and steady gain.
- `02_ENGINE/P1_P4/configs/*.yaml`: locked runtime defaults include `kappa_0=0.20`, `delta_kappa_max=0.60`, `k_sat_kappa=0.25`, `mod_kappa=1.5`, and mode-1 scale 1.40.
- `directive_003.yaml`: contains experiment-specific sweeps, including `kappa_0=0.30`, `delta_kappa_max=0.45`, and `k_sat_kappa=0.20` (including a 0.45 / hill-n 2.0 recommendation).
- `03_WORKSTREAMS/P5_P7/MATHEMATICAL_SPECIFICATION.md`: same semantic definition of `κ` as input sensitivity.

**Conclusion:** The reported audit found `κ` semantically consistent throughout P1–P4 as input sensitivity/gain, not persistence or stiffness.

### 3.3 Minor discrepancies — VERIFIED FINDING; OPEN DECISION

1. **Domain boundary:** Mathematical specification says `κ_{i,0}>0`; runtime validation accepts `κ_{i,0}=0` and rejects only negative values. The exact primary step remains numerically safe at zero when `λ>0`. Whether permanently insensitive coordinates are architecturally permitted is a design decision. Keep open; do not silently alter either side.
2. **Historical experiment values vs. runtime defaults:** Earlier reports/experiments use `delta_kappa_max=0.45` and `k_sat_kappa=0.20` (and a separate hill-n 2.0 sweep); locked runtime defaults use 0.60, 0.25, and hill-n 1.0. These are different experiment/default regimes, not a semantic contradiction.

## 4. Historical P8 naming collision — VERIFIED FINDING

Do not rename either historical workstream in this directive. Future references must use the full descriptive name and baseline commit.

| Historical label | Full name and scope | Baseline / record | ASRE status |
|---|---|---|---|
| P8 — Stabilization Proposal | **Arch C one-step `θ_crit` mode lag and missing run metadata** (`D6` + `G9`): pre-step `θ_crit` switch to remove the one-step `mode=0→1` lag, plus `cfg/events/reproducibility` metadata envelope for `SimulationResult` and standalone experiment writers. Historical report describes +12.9% step-1 E[+X] error at P(0)=0.86. | `06_VERIFICATION/AUDIT_REPORTS/EMO_AI_P5_P8_STABILIZATION_PROPOSAL.md:157-176`; historical target `p1-p4-stabilization` / `6d0c9c66a6a8cb62` | Preserved proposal; not implemented in ASRE P1–P4 or coordinate-local P8. |
| P8 — Coordinate-Local Persistence | Six-coordinate integer levels `L_i∈{0,1,2}` scale cooldown decay `λ_{i,eff}=λ_{i,existing}·0.5^{L_i}` (1×/2×/4×), default disabled. | `03_WORKSTREAMS/P8/change_control/P8_COORDINATE_LOCAL_PERSISTENCE.md`; branch `p8-coordinate-local-persistence`, commit `d31a5866bd2e1c64415620b6492f456b0d952ce7`; overlay on P5–P7 `5a5ca602` | Imported as delta overlay only; not integrated or tested. Static audit `EMO_AI_P8_D31A5866_AUDIT_REPORT.md` reports 2 Critical, 4 High, 5 Medium issues (P8-01..P8-13). Decision 9 remains HOLD. |

Cross-reference: `06_VERIFICATION/AUDIT_REPORTS/EMO_AI_P5_P8_INSPECTION_REPORT.md:10-13`.

## 5. P1–P4 engine identity reconciliation — VERIFIED FINDING (byte identity only)

### 5.1 Aggregate digest definition

Reported source: `02_ENGINE/P1_P4/src/emo_ai/simulation.py:60-94`, `get_reproducibility_metadata()`:
1. Iterate sorted `src_dir.glob("*.py")` (10 Python files).
2. Feed each filename's encoded bytes, then its file bytes, into SHA-256.
3. Record `hexdigest()[:16]` as `engine_sha256`.

### 5.2 Per-file identity

All ten Git blob SHA-1 values reportedly match `06_VERIFICATION/P1_P4_MIGRATION_MANIFEST.md` (10/10), and `diff -ruN` reportedly returned no differences against the local comparison workspace.

| File | Size (B) | Git blob SHA-1 | SHA-256 |
|---|---:|---|---|
| `__init__.py` | 1,255 | `3b49908e16886e856704c53b686fa6f2acb41171` | `6897742598d638666f9d34dddbeece425c12627649707f22186f02a201f2dfbd` |
| `baselines.py` | 3,681 | `64b3f89f63bb8132b33aa0c43afb2c017b0c4551` | `108795b53435b3ace363082f1587a0d08fb9a4d25318ad1b77a7f4cc975474e2` |
| `coordinates.py` | 4,992 | `2341f5f187e620fa1fc01b8e39209c49a672026a` | `b323a7a6e51a61741f17fef11ecaf59c665e2616f4ca961c998911c036cc735a` |
| `escalation.py` | 12,834 | `d8c434f1608d24138cfdbb75c2b878bcb9ff2d8e` | `ed3a82c77fddf3e476da4ec48c9d975b4d494b590f5553afceb2674bea19952f` |
| `integration.py` | 12,870 | `0c2b1a749090874c13b19f5534401eead2ec3fdd` | `3bf57443333f8863365f4c6a2595b8f9a2addb7fd8ab62c80c67c144a4b56289` |
| `metrics.py` | 2,289 | `cf151305f867e6bf2e1e9e850f83a95a3991426a` | `b1d340b1d9036e03b926c1601d79050fe4c3918c18c4776355a4d3d5b9e22ba2` |
| `primary_dynamics.py` | 3,145 | `8503c6b378914f501a949f2f4c50f00f62f6bf4e` | `4ce4723b4a765938c3d573177f79bd4c384539ad3c9d4b4a50896ee3dee46c3a` |
| `provenance.py` | 4,903 | `c116ecc04ccf5f96d9bc9e088572f73fb00d3e03` | `e0114a903e6f78222129c92e999b55d1ad60ddde5f50758ea09f070efe47a3aa` |
| `simulation.py` | 10,153 | `adc24f6f7b4a1b8d01d5418f5bf24117bdcd5a01` | `efbca11f7ceb6beaea43c4f145655da884849e18e0c78b449ca3425f344edbe8` |
| `state.py` | 4,490 | `e53d355da3b3362a383fcf06fc634edf5920d29d` | `3ff4fcd033fc5452628b3608c95758e6e0a86db9721a535c75bb7fe7bdab79a8` |

- Full aggregate SHA-256: `d0cd3b7bd3708a5cc505dd6d46a2b721689795fb003c81e5cc596f95c411f2fe`.
- Runtime fingerprint prefix: **`d0cd3b7bd3708a5c`**.
- Source lineage in migration manifest: `CapAhabb/Emo_strict_audit_-_fix`, branch `bio-atlas-spatial-architecture`, commit `6b5530e5a925d56d344816bb7f35c21628e465bd`, tree `50e328ed5b9f429922c37e594b4e45c7b0cccb12`.
- Inspected ASRE commit: `a03ced6c5cc8336c76912f88653645c4f5fc66c9`.

### 5.3 Reproduction commands

Replace the placeholders with local checkout paths:

```bash
git -C <ASRE_REPO> rev-parse HEAD
# Expected: a03ced6c5cc8336c76912f88653645c4f5fc66c9

diff -ruN <LOCAL_WORKSPACE>/emo-ai-chronological/src/emo_ai <ASRE_REPO>/02_ENGINE/P1_P4/src/emo_ai
# Expected: exit 0, no output

python3 -c "
import hashlib, pathlib
for label, root in [
    ('workspace_p1p4', '<LOCAL_WORKSPACE>/emo-ai-chronological/src/emo_ai'),
    ('asre_p1p4', '<ASRE_REPO>/02_ENGINE/P1_P4/src/emo_ai'),
]:
    h = hashlib.sha256()
    files = sorted(pathlib.Path(root).glob('*.py'))
    for p in files:
        data = p.read_bytes()
        h.update(p.name.encode())
        h.update(data)
        blob_sha1 = hashlib.sha1(f'blob {len(data)}\\0'.encode() + data).hexdigest()
        sha256 = hashlib.sha256(data).hexdigest()
        print(f'{label} {p.name:22s} {len(data):6d} B sha1={blob_sha1} sha256={sha256}')
    print(f'{label} count={len(files)} engine_sha256[:16]={h.hexdigest()[:16]} full={h.hexdigest()}')
"
# Both expected summaries:
# count=10 engine_sha256[:16]=d0cd3b7bd3708a5c
# full=d0cd3b7bd3708a5cc505dd6d46a2b721689795fb003c81e5cc596f95c411f2fe
```

> [!WARNING]
> These reported checks establish byte identity for the ten P1–P4 Python files only. They do not establish migration acceptance, ASRE runtime test status, P5–P8 assembly, wrapper/Observatory integration, or scientific/biological validity. No signed upstream checksum authentication is claimed.

## 6. Deferred change-target register — PROPOSED CORRECTION; DO NOT EDIT UNDER THIS DIRECTIVE

| Phase | Target | Deferred work |
|---|---|---|
| Publication | `00_PROJECT_CONTROL/EMO-DIR-RECON-001_NOTATION-ENGINE-IDENTITY-RECONCILIATION.md` and `CHANGELOG.md` | Publish this read-only governance record and log its publication. This is not an implementation milestone. |
| 1 — Notation | `01_ARCHITECTURE/EMO_AI_MASTER_DETAIL_SPECIFICATION_V2.md` | In §4.1, replace **only the erroneous “P = input or perturbation” table entry** with the canonical `u(t)` validated-effective-impulse entry. Separately add the correct `P(t)` escalation-state/pressure entry. Add `a`, `m(t)`, and `β_{ij}`; define `κ` as input sensitivity/gain; clarify `λ` as recovery/decay toward `B_i`; cross-reference the historical P8 label collision. **This is not a global replacement of every occurrence of P.** |
| 1 — Open specification decision | P1–P4 mathematical specification and `primary_dynamics.py`; mirror decision in P5–P7 specification | Decide explicitly whether zero-gain coordinates are permitted. Until decided, preserve spec `>0` and runtime `>=0` as a documented open discrepancy. No silent code change. |
| 2 — Identity records | `PROJECT_STATUS.md` | Record the reported P1–P4 byte-identity result and digest while keeping migration acceptance, runtime verification, and integration open. |
| 2 — Identity records | `02_ENGINE/P1_P4/IMPORT_NOTES.md`, `06_VERIFICATION/P1_P4_MIGRATION_MANIFEST.md` | Optionally append the aggregate fingerprint and full SHA-256 without altering existing SHA-1 manifest columns. |
| 3 — Overlay assembly | New harness/config outside source layers | Read frozen P1–P4, P5–P7, and P8 layers; assemble into a separate generated directory; record source commits and per-layer file hashes; never mutate source layers; emit exact assembled-file manifest; test the assembled tree. |
| 4 — P8 remediation | New follow-up branch from coordinate-local P8 source `d31a5866` | Address P8-01..P8-13 (Bucket A plus owner-selected Bucket B) and update its change-control document. Preserve source baselines `5a5ca602` and `d31a5866` untouched. |
| 5 — Wrapper wiring | `03_WORKSTREAMS/WRAPPER/wrapper/engine_adapter.py` | Resolve default engine paths only after the canonical assembled-engine path is selected. |
| 5 — Observatory wiring | `04_NEURAL_OBSERVATORY/APP/` | Decide whether to import `server.ts` / API bridge or keep Observatory decoupled behind an external wrapper endpoint. |

## 7. Disposition and governance constraints

| Item | Disposition |
|---|---|
| P1–P4 identity | Accept as reported byte-identity finding only; not migration acceptance |
| V2 `P` / `κ` conflicts | Accept findings |
| Full P1–P4 `κ` consistency audit | Accept as reported finding |
| `κ` domain discrepancy | Keep open; explicit design decision required |
| Historical P8 label collision | Accept; preserve both historical names and lineages |
| P5–P7 / P8 overlay integration | Unverified; keep open |
| Proposed notation corrections | Approved for subsequent change control only |
| Engine implementation | **NOT AUTHORIZED** |
| Gate A | **BLOCKED** |
| Decision 9 | **HOLD** |
| Decisions 1, 2 (Approach A), and 7 | Unchanged |

### Authorization separation

Publication of this directive is authorized independently from Phase 1 implementation. Approval/publication of this record does **not** authorize edits to `02_ENGINE/P1_P4/`, `03_WORKSTREAMS/P5_P7/`, `03_WORKSTREAMS/P8/`, `CANONICAL_MODEL.md`, or Lake Command integration. Overlay assembly, P8 remediation, wrapper/Observatory wiring, runtime verification, and scientific validation each require their own scoped authorization.

**Next controlled step:** obtain separate authorization for Phase 1 notation edits. Until then, this published directive is the governing reconciliation record; the implementation boundary and governance locks above remain in force.
