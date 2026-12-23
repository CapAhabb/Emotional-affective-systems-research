# Emotional — Affective Systems Research & Engineering (ASRE)

**Project identity:** Emotional  
**Research program:** Affective Systems Research & Engineering (ASRE)

ASRE investigates mathematically grounded computational affective systems: affective state dynamics, computational emotion modeling, neuroscience- and psychology-informed research, experimental methods, and reproducible engineering.

## Current model boundary

The current locked design is three paired axes (X, Y, Z), represented by six independent unipolar coordinates:

`[+X, -X, +Y, -Y, +Z, -Z] ∈ [0,1]^6`

with six adaptive baselines `B(t) ∈ [0,1]^6`. Opposing coordinates are independent and do not cancel. The current scope excludes a 12-dimensional expansion, RASS, and observer implementation in the canonical engine.

This is a design boundary, not proof that all existing implementations conform or that the model is scientifically validated.

## Project control

- [Current project status](PROJECT_STATUS.md)
- [Canonical model boundary](01_ARCHITECTURE/CANONICAL_MODEL.md)
- [Source repository register](00_PROJECT_CONTROL/SOURCE_REGISTER.md)
- [Migration and verification plan](00_PROJECT_CONTROL/MIGRATION_PLAN.md)
- [Integrity and hashing policy](00_PROJECT_CONTROL/INTEGRITY_POLICY.md)
- [Development and authorization rules](00_PROJECT_CONTROL/DEVELOPMENT_AND_AUTHORIZATION_RULES.md)

## Research principles

1. Preserve independent coordinate activation; do not collapse opposing activation into a net scalar.
2. Treat adaptive baselines as coordinate-local state.
3. Separate observation, interpretation, evidence, and model-generated output.
4. Do not allow model-generated claims to become state-driving evidence without an explicit, independently validated provenance path.
5. Prefer reproducible experiments, explicit acceptance criteria, property-based testing, and recorded failure cases.
6. Preserve provenance and superseded work; do not silently rewrite research history.
7. Keep the engine, wrapper, observatory, and external research instruments distinct behind explicit interfaces.

## Repository layout

- `00_PROJECT_CONTROL/` — governance, provenance, migration, and integrity rules.
- `01_ARCHITECTURE/` — canonical model, specifications, and decisions.
- `02_ENGINE/` — canonical engine after verified migration.
- `03_WORKSTREAMS/` — P5–P7, P8, and wrapper workstreams.
- `04_NEURAL_OBSERVATORY/` — observatory and visualization artifacts.
- `05_RESEARCH/` — literature, evidence maps, and research hypotheses.
- `06_VERIFICATION/` — tests, audit reports, experiments, and reproducibility.
- `99_HISTORICAL_REFERENCE/` — superseded materials with provenance.

Planned directories are not evidence of completed migration.

## Origin and project boundaries

The original Emo-AI concept and theoretical documentation originated in `CapAhabb/emo-echo-complete`, before Northstar existed. Northstar later incorporated Emo-AI; it did not originate it. CEREBRO is a separate intended research/testing environment. OBLITERATUS is an independently sourced weighted-model-testing interest, not an ASRE architecture component.

## Integrity

Project artifact manifests use SHA-1 as the selected continuity checksum. This does not alter Git object identifiers and is not collision-resistant security proof. For authenticity-sensitive use, preserve source commit provenance and use signatures or a stronger digest in addition.

## Licensing

See [LICENSE](LICENSE). Imported artifacts retain their original licensing and attribution obligations; the repository license does not automatically relicense third-party or differently licensed material.