# Source Repository Register

This register identifies known source repositories. It does not claim their contents have all been migrated.

| Source | Observed baseline | Role and handling |
|---|---|---|
| [emo-echo-complete](https://github.com/CapAhabb/emo-echo-complete) | `main` at `19c68fa5eee14d3774e8e27d04ee0a50feaebed1` | Original Emo-AI concept, master specification, theoretical notes, and computational embodiment note. Preserve origin and attribution. Four text files have been imported byte-identically; master specification PDF remains pending. |
| [EmoLabs](https://github.com/CapAhabb/EmoLabs) | `main` at `9a915b4085a33999cae8a060084eefd7a9e6f547`; separate P5–P7 branches | Earlier math-audit and stabilization work. Inventory reports, experiments, and source. |
| [Emo_strict_audit_-_fix](https://github.com/CapAhabb/Emo_strict_audit_-_fix) | `main` `7e57d80a4b46f59fc1f38d900f173187402fbd42`; `bio-atlas-spatial-architecture` `6b5530e5a925d56d344816bb7f35c21628e465bd`; P5–P7 `5a5ca6021dcc0e38dd57d57280e0e990ffb02397`; P8 `d31a5866bd2e1c64415620b6492f456b0d952ce7`; `test-wrapper` `69a3727a96120fe2c05f744243f1327e8d4ae77b` | Remediation, workstreams, wrapper, observatory, project control, audits, and experiments. Primary implementation source; migrate by bounded workstream, not as a mixed branch dump. |

## Provenance requirements

1. Record source repository, branch/tag, commit SHA, original path, destination path, and source blob SHA for every imported file.
2. Preserve authorship, dates, decision status, and audit meaning.
3. A branch name is not proof of its contents; record the observed commit and tree.
4. Keep P5–P7, P8, wrapper, and observatory distinct pending interface and architecture review.
5. Preserve superseded/conflicting documents in historical reference with explicit status labels.
6. Keep source repositories and branches intact until migration is verified and deprecation is separately authorized.

## Branch placement correction

Wrapper/observatory implementation commit `7e57d80a4b46f59fc1f38d900f173187402fbd42` is on source `main` and in the ancestry of `bio-atlas-spatial-architecture`. The branch `test-wrapper` points to `69a3727a96120fe2c05f744243f1327e8d4ae77b` and does not itself contain that wrapper implementation commit.