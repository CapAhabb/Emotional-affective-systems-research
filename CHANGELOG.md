# Changelog

All notable changes to the consolidated ASRE repository are recorded here. Entries describe repository changes and do not certify scientific validity or release readiness.

## Unreleased

- [8cc0f8b](https://github.com/CapAhabb/Emotional-affective-systems-research/commit/8cc0f8b0d3d56ec333b5b13c47dc5fe5b1f1b562) Added a read-only P1–P7 V3 contract verifier; its PASS is limited to the checks implemented and is not contract acceptance.
- [ca0b981](https://github.com/CapAhabb/Emotional-affective-systems-research/commit/ca0b981c36a9f0e320adc16eaa690615d5b1e158) Preserved the verifier's machine-readable report, including engine fingerprint, contract marker, D7 field-name, and PCG64 replay results.
- [a09c8a2](https://github.com/CapAhabb/Emotional-affective-systems-research/commit/a09c8a2b8057f0b12769cff37f715b1017cd36b0) Added the human-readable verification report; D7 parameter-value validation and protected-tree hash checks remain outside the wrapper's current scope.

## 2026-12-23 — Consolidation and migration

- Established ASRE identity, canonical model boundary, project status, source register, migration plan, and integrity/authorization policies.
- Preserved four original Emo-AI origin documents under `99_HISTORICAL_REFERENCE/EMO_ECHO_ORIGIN/` with byte-identical verification.
- Imported P1–P4 engine, tests, configurations, counterexamples, metrics, research scripts, and selected audit reports with Git blob SHA-1 verification.
- Imported P5–P7 and P8 as distinct branch-specific overlays, preserving their source branch relationship.
- Imported wrapper implementation and tests from source `main`, with explicit correction of the `test-wrapper` branch placement.
- Imported Neural Observatory application source and specifications as a separate visualization component.
- Preserved prior project-control documents and additional P5/P8 audit reports in historical/verification areas.
- Recorded migration manifests covering 157 imported text files with matching source/destination Git blob SHA-1 identifiers.
- No tests, package installation, application build, or runtime integration validation were performed in ASRE. No source repositories or branches were altered or deprecated.
