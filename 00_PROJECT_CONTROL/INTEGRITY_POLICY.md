# Integrity and Hashing Policy

## Selected project checksum

The selected checksum standard for project artifact continuity and migration comparison is **SHA-1**.

Use SHA-1 to identify file content in migration manifests, compare source and destination bytes, record reproducible artifact fingerprints, and detect accidental transfer changes.

## Important distinction

Git and GitHub manage repository object identifiers separately. The project checksum choice does not change Git's object format, commit identifiers, or server-side configuration.

SHA-1 is no longer considered collision-resistant against a determined adversary. Treat it as the requested continuity checksum, not as proof of authenticity or protection against malicious substitution. Preserve source commit provenance; use signatures or a stronger digest as an additional measure when authenticity matters. Do not silently replace the selected project checksum standard.

## Required manifest fields

- Source repository URL.
- Source branch/tag and commit SHA.
- Source path and destination path.
- Source blob SHA, where available.
- SHA-1 of file bytes.
- Migration date and verification tool/version.
- Verification result and notes about transformations.

No file may be labeled verified until source and destination bytes have actually been compared.