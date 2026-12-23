# Binary and Large-Artifact Register

These source artifacts were identified during migration but were not copied into ASRE through a verified binary-transfer path. They remain available in the source repositories. This register prevents them from being mistaken for forgotten or intentionally discarded material.

## Original Emo-AI specification

| Artifact | Source | Size | Git blob SHA-1 |
|---|---|---:|---|
| [Emo-AI Master Detail Specification PDF](https://github.com/CapAhabb/emo-echo-complete/blob/main/docs/Emo_AI_Master_Detail_Specification_Michael_E_Anderson_AIL.pdf) | `emo-echo-complete` `main` | 594,624 bytes | `01d89918f0a5e1429578ffaabcbb59f702ec1f75` |

## P5–P7 rollback bundles

Source repository: [Emo_strict_audit_-_fix](https://github.com/CapAhabb/Emo_strict_audit_-_fix/tree/p5-p7-coordinate-independence), branch `p5-p7-coordinate-independence`, commit `5a5ca6021dcc0e38dd57d57280e0e990ffb02397`.

| Artifact | Size | Git blob SHA-1 |
|---|---:|---|
| [PRE_P1.bundle](https://github.com/CapAhabb/Emo_strict_audit_-_fix/blob/p5-p7-coordinate-independence/emo-ai-lab-p5-p7/change_control/rollback/PRE_P1.bundle) | 1,142,318 | `47857cde553159cf4b0d03437209b18c98fc83c1` |
| [PRE_P2.bundle](https://github.com/CapAhabb/Emo_strict_audit_-_fix/blob/p5-p7-coordinate-independence/emo-ai-lab-p5-p7/change_control/rollback/PRE_P2.bundle) | 2,287,816 | `360a461c32cd62a9eed5373a84bf576ff9e200b4` |
| [PRE_P3.bundle](https://github.com/CapAhabb/Emo_strict_audit_-_fix/blob/p5-p7-coordinate-independence/emo-ai-lab-p5-p7/change_control/rollback/PRE_P3.bundle) | 3,437,917 | `918404c37d0b446f150befaade5d30610b6aab0e` |
| [PRE_P4.bundle](https://github.com/CapAhabb/Emo_strict_audit_-_fix/blob/p5-p7-coordinate-independence/emo-ai-lab-p5-p7/change_control/rollback/PRE_P4.bundle) | 4,593,139 | `5ecbf4561533cb125379edeb2656eea50e68d53c` |
| [PRE_STRICT_REMEDIATION.bundle](https://github.com/CapAhabb/Emo_strict_audit_-_fix/blob/p5-p7-coordinate-independence/emo-ai-lab-p5-p7/change_control/rollback/PRE_STRICT_REMEDIATION.bundle) | 5,760,524 | `adee82632372b5f3d78c73795a04dd2d3452878a` |

Each bundle has a companion checksum text file in the source repository. The bundle and companion checksum should be transferred and verified together if these backups are later imported.

## Large audit and repository archives

Source repository: [Emo_strict_audit_-_fix](https://github.com/CapAhabb/Emo_strict_audit_-_fix/tree/main), source `main` commit `7e57d80a4b46f59fc1f38d900f173187402fbd42`.

| Artifact | Size | Git blob SHA-1 |
|---|---:|---|
| [EMO_AI_P1_P4_CODE_HANDOFF.zip](https://github.com/CapAhabb/Emo_strict_audit_-_fix/blob/main/public/outputs/EMO_AI_P1_P4_CODE_HANDOFF.zip) | 25,386,591 | `a3e10bb1f6fb2ef672179d1d69b1708fc3677260` |
| [EMO_AI_REPOSITORY_001.zip](https://github.com/CapAhabb/Emo_strict_audit_-_fix/blob/main/public/outputs/EMO_AI_REPOSITORY_001.zip) | 9,680,632 | `dec4ebb39666ff38c6b4321b8fd7024de443c8f7` |
| [EMO_AI_REPOSITORY_002.zip](https://github.com/CapAhabb/Emo_strict_audit_-_fix/blob/main/public/outputs/EMO_AI_REPOSITORY_002.zip) | 9,811,639 | `1e3ec9d6572fe0ad8bd72b50dffe8ca5e21ab4cb` |
| [emo_ai_p1p4_strict_remediation.bundle](https://github.com/CapAhabb/Emo_strict_audit_-_fix/blob/main/public/outputs/emo_ai_p1p4_strict_remediation.bundle) | 6,949,273 | `c129c3c7be5c22a72761d6cb9985a32280f76c10` |

## Handling policy

- These artifacts are not declared unnecessary or obsolete.
- They were not copied because the current GitHub fetch path does not provide verified binary bytes for this migration.
- Keep the source repositories intact until the user has the required binary backups locally and a separate deprecation decision is made.
- When binary transfer is performed, verify exact bytes against source Git blob identity and the companion checksum where one exists.