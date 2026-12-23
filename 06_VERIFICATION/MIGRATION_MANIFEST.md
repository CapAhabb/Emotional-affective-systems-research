# Migration Manifest

## Verified import batch 001 — original Emo-AI origin documents

**Source repository:** `CapAhabb/emo-echo-complete`  
**Source branch/commit:** `main` / `19c68fa5eee14d3774e8e27d04ee0a50feaebed1`  
**Source tree:** `11b559f714964294e1250e59e722594ecf5edbef`

Verification method: source and destination raw text were fetched independently and compared for exact content equality. Source and destination Git blob SHA-1 identifiers also match. No transformations were applied.

| Source path | Destination path | Source blob SHA-1 | Destination blob SHA-1 | Result |
|---|---|---|---|---|
| `README.md` | `99_HISTORICAL_REFERENCE/EMO_ECHO_ORIGIN/README.md` | `94a8c82134e762e54bd6adeab7b22ea878345b18` | `94a8c82134e762e54bd6adeab7b22ea878345b18` | BYTE-IDENTICAL |
| `COPYRIGHT.md` | `99_HISTORICAL_REFERENCE/EMO_ECHO_ORIGIN/COPYRIGHT.md` | `15d51e696f5ad1d256131090d5895cd29b699f3f` | `15d51e696f5ad1d256131090d5895cd29b699f3f` | BYTE-IDENTICAL |
| `docs/Emo_AI_Theoretical_Architecture_Notes.md` | `99_HISTORICAL_REFERENCE/EMO_ECHO_ORIGIN/Emo_AI_Theoretical_Architecture_Notes.md` | `da8b8d836985fdbb7872743e6bdbc3d52b36baae` | `da8b8d836985fdbb7872743e6bdbc3d52b36baae` | BYTE-IDENTICAL |
| `docs/Emo_AI_Computational_Embodiment_and_Dynamical_Correspondence.md` | `99_HISTORICAL_REFERENCE/EMO_ECHO_ORIGIN/Emo_AI_Computational_Embodiment_and_Dynamical_Correspondence.md` | `c7731ef042271f3bae15ca0809567b1107797378` | `c7731ef042271f3bae15ca0809567b1107797378` | BYTE-IDENTICAL |

## Not yet migrated

- `docs/Emo_AI_Master_Detail_Specification_Michael_E_Anderson_AIL.pdf` — binary source artifact; preserve source URL and migrate through a binary-capable path with byte-level verification.
- Engine source, P5–P7, P8, wrapper, observatory, research reports, test suites, and experiment artifacts remain pending separate inventories and migration batches.

## Important

Matching Git blob SHA-1 values identify identical Git blob content for these files. This manifest does not claim that the entire source repository has been migrated or that the historical documents are current canonical specifications.