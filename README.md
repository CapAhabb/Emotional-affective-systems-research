# Emotional — Affective Systems Research & Engineering (ASRE)

**Project identity:** Emotional  
**Research program:** Affective Systems Research & Engineering (ASRE)

ASRE investigates mathematically grounded computational affective systems: affective state dynamics, computational emotion modeling, neuroscience- and psychology-informed research, experimental methods, and reproducible engineering.

## Start here

- [Current project status](PROJECT_STATUS.md)
- [Project map and workstream navigation](PROJECT_MAP.md)
- [Canonical model boundary](01_ARCHITECTURE/CANONICAL_MODEL.md)
- [Source repository register](00_PROJECT_CONTROL/SOURCE_REGISTER.md)
- [Migration and verification plan](00_PROJECT_CONTROL/MIGRATION_PLAN.md)
- [Integrity and hashing policy](00_PROJECT_CONTROL/INTEGRITY_POLICY.md)
- [Development and authorization rules](00_PROJECT_CONTROL/DEVELOPMENT_AND_AUTHORIZATION_RULES.md)

## Current model boundary

The locked design is three paired axes (X, Y, Z), represented by six independent unipolar coordinates `[+X, -X, +Y, -Y, +Z, -Z] ∈ [0,1]^6`, with six adaptive baselines `B(t) ∈ [0,1]^6`. Opposing coordinates are independent and do not cancel. Current scope excludes a 12-dimensional expansion, RASS, and observer implementation in the canonical engine.

This is a design boundary, not proof that all implementations conform or that the model is scientifically validated.

## Workstreams

- [P1–P4 engine](02_ENGINE/P1_P4/IMPORT_NOTES.md) — source package, tests, configurations, counterexamples, and metrics.
- [P5–P7 coordinate independence](03_WORKSTREAMS/P5_P7/IMPORT_NOTES.md) — branch-specific overlay on P1–P4.
- [P8 coordinate-local persistence](03_WORKSTREAMS/P8/IMPORT_NOTES.md) — additional overlay on P5–P7.
- [Wrapper](03_WORKSTREAMS/WRAPPER/IMPORT_NOTES.md) — Python adapter, CLI, fuzzing, tests, and interface docs.
- [Neural Observatory](04_NEURAL_OBSERVATORY/IMPORT_NOTES.md) — visualization application and specifications.
- [P1–P4 research](05_RESEARCH/) — experiment scripts, mathematical documentation, and recorded results.
- [Verification and audit records](06_VERIFICATION/) — migration manifests and preserved audit reports.
- [Historical source reference](99_HISTORICAL_REFERENCE/) — original Emo-AI origin documents and prior project-control records.

## Research principles

1. Preserve independent coordinate activation; do not collapse opposing activation into a net scalar.
2. Treat adaptive baselines as coordinate-local state.
3. Separate observation, interpretation, evidence, and model-generated output.
4. Do not allow model-generated claims to become state-driving evidence without an explicit, independently validated provenance path.
5. Prefer reproducible experiments, explicit acceptance criteria, property-based testing, and recorded failure cases.
6. Preserve provenance and superseded work; do not silently rewrite research history.
7. Keep engine, wrapper, observatory, and research instruments distinct behind explicit interfaces.

## Origin and project boundaries

The original Emo-AI concept and theoretical documentation originated in `CapAhabb/emo-echo-complete`, before Northstar existed. Northstar later incorporated Emo-AI; it did not originate it. CEREBRO is a separate intended research/testing environment. OBLITERATUS is an independently sourced weighted-model-testing interest, not an ASRE architecture component.

## Integrity

Project artifact manifests use SHA-1 as the selected continuity checksum. This does not alter Git object identifiers and is not collision-resistant security proof. For authenticity-sensitive use, preserve source commit provenance and use signatures or a stronger digest in addition.

## Licensing

See [LICENSE](LICENSE). Imported artifacts retain their original licensing and attribution obligations; the repository-level license does not automatically relicense third-party or differently licensed material.