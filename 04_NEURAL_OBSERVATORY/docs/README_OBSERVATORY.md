# Emo-AI Neural Observatory (Build 001)

Interactive full-stack wrapper and high-saturation neon 3D neural visualization around the unmodified local **Emo-AI** engine (`emo-ai-chronological/src/emo_ai/` at commit `3c8a6a4030cfd44e99d8bbc7b41956085c41b853`, `engine_sha256 = d0cd3b7bd3708a5c`).

## Running Locally

```bash
npm run dev       # Express + Vite middleware + Python wrapper on port 3000
npm run lint      # tsc --noEmit
npm run build     # vite build
npm run start     # node server.ts (serves built dist/ + API)
```

Optional environment variables:
- `EMO_AI_ENGINE_ROOT`: Override path to a future accepted Emo-AI engine source directory (containing `emo_ai/` or `src/emo_ai/`).
- `EMO_AI_PYTHON`: Override Python interpreter path (defaults to `/tmp/p1p4_venv/bin/python` if present, else `python3`).

## Executed Test Summary

- Wrapper integration suite (`/tmp/p1p4_venv/bin/python -m pytest wrapper/tests/test_wrapper.py -v`): **8 passed in 5.25s**
- Unmodified core & P1–P4 engine tests (`test_state_integrity`, `test_coordinates`, `test_primary_dynamics`, `test_baselines`, `test_provenance`, `test_escalation`, `test_p1_exact_exponential`, `test_p2_baseline_clamps`, `test_p3_bounded_hill_default`, `test_p4_permission_gated_escalation`): **52 passed in 2.61s**
- Engine cleanliness check (`git -C emo-ai-chronological status --short`): **clean (zero modifications)**
- Typecheck (`tsc --noEmit`) & Vite production build (`vite build`): **passed**

## Security & Safety Safeguards

- Strict finite/domain/enum input validation in `wrapper/engine_adapter.py`.
- Shell-free Python subprocess execution (`shell: false`) with explicit timeouts (`30s` / `60s`) and `16MB` stdout limit in `server.ts`.
- Experiment storage strictly confined inside `.observatory_data/experiments/` with regex ID validation (`^[a-zA-Z0-9_-]{1,64}$`) and resolved-path containment checks.
- Express JSON body size capped at `1mb`.

## Files Created / Updated

- **Python Wrapper:** `wrapper/__init__.py`, `wrapper/engine_adapter.py`, `wrapper/fuzzing.py`, `wrapper/cli.py`, `wrapper/tests/test_wrapper.py`
- **API Server:** `server.ts`, `package.json` (`dev`/`start` scripts, `three` & `@types/three` deps)
- **3D Engine & State Mapping:** `src/observatory/types.ts`, `src/observatory/api.ts`, `src/observatory/colorField.ts`, `src/observatory/stateMapping.ts`, `src/observatory/brainGeometry.ts`, `src/observatory/tracerSystem.ts`, `src/observatory/NeuralObservatoryCanvas.tsx`
- **Workspaces & Shell:** `src/components/TimeSeriesChart.tsx`, `src/components/ControlWorkspace.tsx`, `src/components/FuzzLabWorkspace.tsx`, `src/components/HistoryWorkspace.tsx`, `src/components/DiagnosticsWorkspace.tsx`, `src/App.tsx`, `src/index.css`, `index.html`
- **Documentation:** `WRAPPER_ARCHITECTURE.md`, `WRAPPER_API.md`, `WRAPPER_STATUS.md`, `NEURAL_VISUALIZATION_SPEC.md`, `VISUAL_STATE_MAPPING.md`, `README_OBSERVATORY.md` (mirrored to `public/outputs/` for in-app viewing)
