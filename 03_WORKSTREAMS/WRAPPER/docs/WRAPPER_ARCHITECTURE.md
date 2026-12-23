# Emo-AI Neural Observatory — Wrapper Architecture

## Layer Separation

1. **Authoritative Local Engine (Unmodified, Read-Only)**
   - Location: `emo-ai-chronological/src/emo_ai/` (commit `3c8a6a4030cfd44e99d8bbc7b41956085c41b853`, `engine_sha256 = d0cd3b7bd3708a5c`).
   - Six independent unipolar coordinates `[+X, -X, +Y, -Y, +Z, -Z]` across paired axes `X, Y, Z`, adaptive baselines `B`, provenance gating, and escalation architectures `A, B1, B2, B3, C`.
   - Zero engine files are modified by the wrapper.

2. **Python Wrapper Adapter & Fuzzing Engine**
   - `wrapper/engine_adapter.py`: Stateless facade around `emo_ai.simulation.run_simulation`, with strict finite/range/enum input validation, dynamic `p8_persistence` capability detection, and exact derivative enrichment (`lambda_eff`, `kappa_eff`, `dE_dt`, `decay_term`, `dB_dt`, `dP_dt`, `axis_conflict`, `non_destructive_net_summary`, `P_expanded`).
   - `wrapper/fuzzing.py`: 11 real randomized scenarios executed directly through `run_simulation` with anomaly detection.
   - `wrapper/cli.py`: JSON stdin/stdout bridge invoked safely without a shell.
   - Future engines can be connected via the `EMO_AI_ENGINE_ROOT` environment variable without altering the API or frontend.

3. **Express API Server (`server.ts`)**
   - Spawns Python via `spawn(PYTHON_BIN, ['-m', 'wrapper.cli'], { shell: false })` with execution timeouts and output size caps.
   - Stores saved simulations and fuzz runs as JSON files strictly confined inside `.observatory_data/experiments/` using strict ID validation and resolved-path containment checks.
   - Mounts Vite middleware in development and serves `dist/` static assets in production.

4. **Frontend React + Three.js Neural Observatory**
   - `src/observatory/colorField.ts`: Gamut-safe binary-search OKLCH → linear sRGB neon color engine and continuous 3D spatial hue field.
   - `src/observatory/stateMapping.ts`: Pure read-only transform separating Intensity, Prominence, Baseline, Escalation, Decay, and Persistence dwell proxy.
   - `src/observatory/brainGeometry.ts`: Deterministic bilateral brain silhouette separating engine-defined axis guides from illustrative cortical pathways.
   - `src/observatory/tracerSystem.ts`: Render-only ribbon tracer pool with spatial OKLCH gradient trails and zero write-back to engine state.
   - `src/observatory/NeuralObservatoryCanvas.tsx`: Isolated WebGL lifecycle with software-GL adaptation, damped OrbitControls, composite hubs, raycasting selection, and disposal.
   - Workspaces: `Brain`, `Control`, `Fuzz Lab`, `History`, `Diagnostics`.

## Invariants Preserved

- No 12-dimensional expansion, RASS, observer implementation, unvalidated emotion-label mappings, personality systems, or LLM-driven state control loops.
- Opposing coordinates (`+X` and `-X`) remain strictly independent and non-canceling.
- Render-only visual settings (tracer lifetime, fade, brightness, trail length, bloom, spectrum shift, channel bias sliders) never mutate engine state.
