# P5–P7 Coordinate Independence and Provenance-Gate Correction

**Status:** Implementation and focused regression verified; full-suite completion is not claimed.
**Working branch:** `p5-p7-coordinate-independence`
**Source baseline:** `main` at `69a3727a96120fe2c05f744243f1327e8d4ae77b`; implementation copied from the repository's `emo-ai-lab-p1p4/` snapshot into a new `emo-ai-lab-p5-p7/` working directory. The existing P1–P4 directory and main branch files are not modified.

## 1. Finding and corrected terminology

The prior description “six independent directional coordinates” was too broad. The six E and B values are separately stored and opposing values do not cancel, but the supported architectures can couple their dynamics:

- B1 and C share one escalation state across all six directions.
- B2 shares one escalation state across each opposing pair.
- Nonzero primary coupling `beta_coupling` and nonzero mode-1 coupling `W` directly link coordinates.

The mathematical specification now distinguishes separate storage/non-cancellation from conditional dynamical independence.

## 2. Provenance-gate correction

The previous simulation aggregated `permitted_for_escalation` into one step-wide Boolean. That meant a trusted event on one coordinate could unlock R-feedback from an uncorroborated event on another coordinate. This is not acceptable even in architectures whose escalation state is shared.

The simulation now maintains a six-element escalation-permission mask. Only coordinates with positive effective impulse from active provenance-permitted events contribute their own shock and R-feedback terms. B1/C still produce one shared P value, B2 still produces three pair-level P values, and B3 produces six directional P values; the evidence gate itself is coordinate-local in all cases.

The mixed-event regression now runs with `use_r_feedback=True` and compares the full P history for trusted-only versus trusted-plus-untrusted events. It is parameterized over B1, B2, B3, and C.

## 3. Baseline dwell correction

`EmoState.baseline_dwell_time` is now a six-element vector. A scalar passed during initialization remains accepted as a compatibility convenience and is broadcast once at state construction. During simulation, each coordinate's dwell timer advances only if:

1. an active event is permitted for baseline migration;
2. that event carries positive effective impulse on the same coordinate; and
3. the coordinate's own displacement meets `min_displacement`.

Otherwise, only that coordinate's timer resets. Baseline derivative and split-exponential updates consume coordinate-local permission and dwell vectors. The regression verifies that trusted +X evidence cannot advance -Z dwell or migrate -Z baseline.

## 4. Strict independence contract

`SimulationConfig(require_coordinate_independence=True)` is an explicit strict test configuration. It requires B3 and rejects any nonzero primary `beta_coupling` or escalation `mode1_coupling` matrix.

**Testable rule:** If an input event changes only coordinate i, the complete E, B, and P trajectories for each of the other five coordinates must match the otherwise identical no-event control run.

The test is run for all six possible input coordinates and all four integration methods (EXACT, EULER, RK4, RK45), with R-feedback enabled. B3 rejects a scalar escalation permission; it requires the coordinate-local six-element mask.

## 5. Focused verification

- Coordinate-independence, mixed-event provenance, and P5 baseline-dwell regression group: **80 passed** (including B3 rejection of scalar escalation and baseline permission gates, plus P1 EXACT B2/B3 integration regressions).
- `git diff --check`: passed.
- `compileall` over source and tests after the final B3 permission-shape guards: passed.
- The broader suite was started but not completed; no full-suite pass claim is made.
- Engine fingerprint: `0c4d284dde786a21` (Python 3.14.10; NumPy 2.4.6; SciPy 1.17.1; pytest 8.4.2; Hypothesis 6.177.1).

## 6. Scope and preservation

- This work is isolated in the new `emo-ai-lab-p5-p7/` directory on branch `p5-p7-coordinate-independence`.
- The original `emo-ai-lab/` and existing `emo-ai-lab-p1p4/` directories are preserved unchanged.
- No changes are made to `main` or the P1–P4 snapshot.
- P8 is not implemented by this correction.

[executed on device: kali (b261e3b0-e592-43af-b56d-f96b7de90901)]