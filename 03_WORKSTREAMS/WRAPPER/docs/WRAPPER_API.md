# Emo-AI Neural Observatory — Wrapper API Reference

All endpoints live under `/api/observatory` and return JSON envelopes `{ "ok": true, "data": ... }` or `{ "ok": false, "error": "..." }`.

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/observatory/info` | Connected engine metadata (`git_commit`, `engine_sha256`, Python/NumPy/SciPy versions, enums, `capabilities`, `fuzz_scenarios`). |
| `GET` | `/api/observatory/state` | Current live session config, state, latest enriched snapshot, snapshot history, events, diagnostics, and capabilities. |
| `POST` | `/api/observatory/reset` | Re-initializes the live session with optional `config` and `initial_state` (`E`, `B`, `P`). |
| `POST` | `/api/observatory/event` | Validates and evaluates an `ObservationEvent` through the engine's provenance gate and queues it in the live session. |
| `POST` | `/api/observatory/step` | Advances the live session by `duration` seconds via `emo_ai.simulation.run_simulation` and appends enriched snapshots. |
| `POST` | `/api/observatory/simulate` | Runs a standalone simulation from `initial_state` over `events` and `duration`; optionally saves to History. |
| `POST` | `/api/observatory/save-session` | Persists the current live session trajectory as an experiment record in `.observatory_data/experiments/`. |
| `POST` | `/api/observatory/fuzz` | Executes one of 11 deterministic seeded fuzzing scenarios (`scenario`, `seed`, `n_runs`, `duration`, `config`, `save`). |
| `GET` | `/api/observatory/experiments` | Lists saved experiment summaries sorted newest first. |
| `GET` | `/api/observatory/experiments/:id` | Loads a full saved experiment record for inspection and 3D replay. |
| `DELETE` | `/api/observatory/experiments/:id` | Deletes a saved experiment record (ID validated against `^[a-zA-Z0-9_-]{1,64}$` and path-confined). |

## Input Validation

- All numeric vectors (`E`, `B`, `raw_appraisal`, `lambda_0`, `kappa_0`, `tau_B`, `theta_rel`) must be finite length-6 arrays within valid engine domains.
- Enums (`architecture`, `integration_method`, `baseline.policy`, `boundary_policy`, `provenance_policy`, `escalation.modulation_law`, `source_type`, `evidence_type`) are strictly validated against the authoritative Python engine enums.
- Request bodies are capped at `1mb`.
- Python invocations use `shell: false`, explicit timeouts (`30s` standard, `60s` fuzz), and a `16MB` stdout cap.
