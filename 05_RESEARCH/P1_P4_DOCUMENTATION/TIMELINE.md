# Emo-AI Chronological Repository Timeline

Every commit and tag in this repository is ordered chronologically so you can follow the project forward or backward (`git log --all --graph --oneline --decorate`).

## Branches (Separated Code Baselines)
- **`directive-003`** → Original Directive 003 Python code (`03-directive-003`, `engine_sha256 = 8b0a88a388d7ae29`).
- **`directive-006-1-batch1`** → Post-Directive 006.1 Batch 1 baseline (`08-directive-006-1-batch1`, `engine_sha256 = 6847a3bc70e17ee9`).
- **`main`** → Pre-P1 baseline + complete chronological directive/audit record (`13-emolab-002-stab-audit`, **zero P1–P4 code changes**, `engine_sha256 = 6847a3bc70e17ee9`).
- **`p1-p4-stabilization`** → Separate branch off `main` containing P1 → P2 → P3 → P4 code changes and handoff (`18-p1-p4-handoff`, `engine_sha256 = 6d0c9c66a6a8cb62`).
- **`p1-p4-strict-remediation`** → Separate branch off `p1-p4-stabilization` fixing `S-01..S-04` and `D-01..D-04` (`20-p1-p4-strict-verified`, `engine_sha256 = d0cd3b7bd3708a5c`, **153 passed, 1 deselected**).
- **`p5-p8-proposal`** → Separate branch off `p1-p4-strict-remediation` holding the validated P5–P8 stabilization proposal (**zero code changes**; ready when authorized).

## Exact Chronological Sequence

| # | Tag | Branch | Stage | Engine SHA-256 |
|---|---|---|---|---|
| 01 | `01-spec-and-theory` | `main` | Canonical v0.1 Master Detail Spec PDF, theoretical notes, `MATHEMATICAL_SPECIFICATION.md`, `SPECIFICATION_AUDIT.md` | — |
| 02 | `02-directive-001-002` | `main` | Directive 001 & 002 baseline code, configs, experiments, results, and reports | `096d6884971c27a2` |
| 03 | `03-directive-003` | `directive-003`, `main` | **Original Directive 003 Python code**, 4 D003 experiments, results, plots, and `EXPERIMENT_REPORT_003.md` | **`8b0a88a388d7ae29`** |
| 04 | `04-directive-004` | `main` | Directive 004 simulation orchestration and execution audit | — |
| 05 | `05-directive-005` | `main` | Directive 005 observer architecture and integrity audit | — |
| 06 | `06-directive-005-1` | `main` | Directive 005.1 read-only re-audit (Parts 1–4, final report, combined bundle) | — |
| 07 | `07-directive-006` | `main` | Directive 006 correction plan | — |
| 08 | `08-directive-006-1-batch1` | `directive-006-1-batch1`, `main` | Directive 006.1 Batch 1 fixes, tests, and execution report | **`6847a3bc70e17ee9`** |
| 09 | `09-repository-001` | `main` | `REPOSITORY-001` reconstruction report | — |
| 10 | `10-directive-007` | `main` | Directive 007 repository integrity audit (reports 1–7, auditing `REPOSITORY-001`) | — |
| 11 | `11-repository-002` | `main` | `REPOSITORY-002` reconstruction report and external SHA-256 receipt | — |
| 12 | `12-math-stabilization-playbook` | `main` | Math Stabilization Playbook (P1–P8 problem → proposal → defense) | — |
| 13 | `13-emolab-002-stab-audit` | **`main`** (head) | `STAB-003..006` reports, `EMOLAB_REPOSITORY_002_REPORT.md`, and independent document audit | **`6847a3bc70e17ee9`** |
| 14 | `14-p1-exact-exponential` | `p1-p4-stabilization` | **P1:** Closed-form frozen-coefficient exponential P/B updates in `EXACT` | `4dd387b19489a7b5` |
| 15 | `15-p2-baseline-clamps` | `p1-p4-stabilization` | **P2:** Hard adaptive baseline clamps and `CLAMPED_BASELINE` defaults | `60ea556c4470b5d2` |
| 16 | `16-p3-bounded-hill-default` | `p1-p4-stabilization` | **P3:** Promote `BOUNDED_HILL` default (3.2x ceiling) and pin legacy scripts to `ORIGINAL` | `df04acdadf59d63e` |
| 17 | `17-p4-permission-gated-escalation` | `p1-p4-stabilization` | **P4:** Active corroborated escalation gate and dual-channel impulse isolation | `6d0c9c66a6a8cb62` |
| 18 | `18-p1-p4-handoff` | **`p1-p4-stabilization`** (head) | P1–P4 audit handoff report | `6d0c9c66a6a8cb62` |
| 19 | `19-p1-p4-strict-remediation` | `p1-p4-strict-remediation` | Strict re-audit fixes `S-01..S-04` and doc fixes `D-01..D-04` | **`d0cd3b7bd3708a5c`** |
| 20 | `20-p1-p4-strict-verified` | **`p1-p4-strict-remediation`** (head) | Strict P1–P4 re-audit report and this timeline | `d0cd3b7bd3708a5c` |
| 21 | `21-p5-p8-proposal` | **`p5-p8-proposal`** (head) | Validated P5–P8 stabilization proposal (**zero code changes**) | `d0cd3b7bd3708a5c` |

## Transparency / Gaps Disclosed
- **Directive 005.2 and 005.3:** No separate `Directive 005.2` or `Directive 005.3` files exist anywhere in this workspace; only `Directive 005` and `Directive 005.1` (Parts 1–4, final report, and combined bundle) exist and are committed in steps `05` and `06`.
- **Directive 001 vs 002 code:** The earliest code archive on disk (`emo-ai-lab-complete.zip`) already bundles Directive 001 and Directive 002 together, so they share commit `02-directive-001-002`.
- **P5–P8 code:** Intentionally not started yet. Branch `p5-p8-proposal` contains only the read-only proposal.
- **Unrelated attachment excluded:** The unrelated Lake Command spec (`Paste_December_21__2026_-_3_14PM_a6dbec13`) was intentionally omitted.
- **No nested binary `.bundle` bloat:** Every commit and tag is directly browsable in Git history without duplicated binary bundle files inside commits.

## Quick Git Commands
```bash
# View full branch graph chronologically
git log --all --graph --oneline --decorate

# Compare original Directive 003 code vs P1-P4 stabilized code
git diff directive-003..p1-p4-strict-remediation -- src/

# Push every branch and tag to your GitHub repo
git remote add origin https://github.com/<YOU>/<REPO>.git
git push --all origin
git push --tags origin
```
