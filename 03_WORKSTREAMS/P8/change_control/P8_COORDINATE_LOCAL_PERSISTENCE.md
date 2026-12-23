# P8 — Coordinate-Local Persistence

Status: implemented on the isolated `p8-coordinate-local-persistence` branch; P8-specific gates passed (22 tests); complete regression suite passed (213 tests). This is a verified implementation candidate, not evidence of psychological calibration.

## Scope

P8 adds persistence control to the existing six-coordinate state. It does not add dimensions, couple coordinates, alter escalation architecture, or change the existing primary input response.

Each coordinate stores an integer persistence level:

\[
L_i \in \{0,1,2\}, \qquad i \in \{+X,-X,+Y,-Y,+Z,-Z\}
\]

During cooldown only, its primary recovery coefficient is scaled:

\[
\lambda_{i,\mathrm{effective}} = \lambda_{i,\mathrm{existing}} \cdot 0.5^{L_i}
\]

| Level | Decay multiplier | Relative cooling time |
|---:|---:|---:|
| 0 | 1.00 | 1× |
| 1 | 0.50 | 2× |
| 2 | 0.25 | 4× |

The factor applies to the existing recovery term, not to input gain. If a coordinate has positive supporting primary input during a step, P8 uses a multiplier of 1 for that coordinate. Existing escalation modulation remains intact and therefore still affects the underlying decay coefficient.

## Hysteresis

- A coordinate advances one level after its value remains at or above its configured high mark for the configured high dwell interval.
- A coordinate steps down one level per simulation update while its value is below its low mark.
- The low mark must be strictly below the high mark.
- Level is bounded to 0–2. At level 2, the high dwell accumulator is cleared.
- Thresholds are coordinate-local six-element vectors. The current implementation evaluates the coordinate activation value \(E_i\).

The default P8 configuration is disabled to preserve existing simulation trajectories unless explicitly enabled. Default marks are 0.70 high and 0.40 low, with a 5.0 time-unit high dwell. These are provisional engineering defaults, not psychologically calibrated values.

## Integration coverage

The P8 multiplier is applied in the shared derivative path for Euler, RK4, and RK45, and in the exponential primary step for EXACT. EXACT's coupled-system fallback passes the P8 levels through to RK4.

## Gates

- Six-coordinate level shape and integer domain validation.
- High/low threshold ordering and high dwell validation.
- Active-input response unchanged within numerical solver tolerance.
- Cooldown slows by the expected coordinate-local amount.
- No cross-coordinate changes to E or P under strict B3 independence.
- Hysteresis level-up, level-down, and level cap.
- Zero-input recovery toward baseline.
- Disabled P8 preserves legacy trajectories.

Full-suite validation and numerical sensitivity review are required before treating P8 as accepted rather than merely implemented.
