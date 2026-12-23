# Emo-AI Neural Observatory — Visual State Mapping

Every visual channel is produced by the pure, read-only transform `mapSnapshotToVisuals(snapshot, localSustainedDwell, visualSettings)` in `src/observatory/stateMapping.ts`.

| Engine Variable | Visual Channel | Formula / Behavior | Status |
|---|---|---|---|
| `E[i] ∈ [0, 1]` | Intensity (Node Size & Brightness `L`) | Interior anchor scales radius & luminance `L` (`0.095 + 0.135·I + 0.04·P`) with bounded local drift (`<= 0.10` units); never slides onto axis lines | Live (Engine) |
| `max(R_pos[i], R_neg[i])` | Prominence (OKLCH Chroma `C`) | `C = 0.045 + Prom·(1.12·C_neon - 0.045)` — independent of luminance `L` | Live (Engine) |
| `B[i] ∈ [0, 1]` | Baseline Reference Ring | Separate concentric white torus ring around each interior anchor (`ringRadius = 0.175 + 0.20·B[i]`) | Live (Engine) |
| `P_expanded[i] ∈ [0, 1]` | Escalation Lattice & Boost | Expands escalation wireframe shell, boosts node size/glow/chroma, sustains tracers | Live (Engine) |
| `effective_impulse[i]` | Active Appraisal Bars | Live 6-coordinate appraisal input bars shown under the compact curve graph on the Brain view | Live (Engine) |
| `-λ_eff[i]·(E[i] - B_target)` | Mathematical Decay | Computed directly via `primary_derivative`; displayed in telemetry | Live (Engine) |
| `baseline_dwell_time` + rolling dwell > `B[i]+0.08` | Persistence Aura Ring | Sustained-activity visual halo only; explicitly **NOT** P8 | Dwell Proxy (No P8) |
| `p8_level` / `p8_high_dwell_time` | P8 Persistence Gate | Reported as `null` / `unavailable_in_local_engine` — never fabricated | Unavailable (`3c8a6a4`) |
| Tracer lifetime / fade / trail / glow | Ribbon Trail Only | Strictly rendering-only; zero write-back to `E`, `B`, `P`, or provenance | Render Only |

## Channel Orthogonality Verification

The bottom control dock exposes separate **Intensity bias** and **Prominence bias** sliders so operators can verify all four visual quadrants live:
1. High brightness, moderate saturation.
2. High saturation, moderate brightness.
3. Both high.
4. Both low (muted neon at resting hue — never pastel).
