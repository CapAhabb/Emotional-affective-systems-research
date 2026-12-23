# Emo-AI Neural Observatory — Wrapper Status & Capability Boundary

## Connected Authoritative Engine

- **Path:** `emo-ai-chronological/src/emo_ai/` (unmodified, verified clean via `git status`)
- **Commit:** `3c8a6a4030cfd44e99d8bbc7b41956085c41b853`
- **Engine SHA-256:** `d0cd3b7bd3708a5c`
- **Python Environment:** `/tmp/p1p4_venv/bin/python` (Python `3.11.2`, `numpy==2.4.6`, `scipy==1.17.1`, `pytest==8.4.2`, `hypothesis==6.177.1`)

## Capability Matrix

| Capability | Status | Notes |
|---|---|---|
| Six independent unipolar coordinates (`[+X,-X,+Y,-Y,+Z,-Z]`) | Available | Non-canceling opposing activation verified |
| Adaptive baselines (`frozen`, `gated_slow_ema`, `bounded_anchor`) | Available | Real engine baseline rings & `dB/dt` |
| Provenance gating (`strict_corroborated`, `binary_trusted_only`, `unfiltered_control`) | Available | Live event gating & rejection log |
| Escalation architectures (`A`, `B1`, `B2`, `B3`, `C`) | Available | Real `P_expanded` and derivatives |
| Integration methods (`exact`, `euler`, `rk4`, `rk45`) | Available | Including `dt` sensitivity comparison |
| Coordinate-local P5–P7 permission masks (`5a5ca602`) | Unavailable | Separate external branch; not present on `3c8a6a4` |
| P8 Coordinate-Local Persistence (`d31a5866`) | Unavailable | `p8_level` / `p8_high_dwell_time` absent on `3c8a6a4`; never fabricated |

## Persistence Aura Proxy Disclosure

Because the connected local engine (`3c8a6a4`) does not implement P8 persistence, the 3D persistence aura ring reflects real sustained-activity dwell timers (`baseline_dwell_time` plus rolling client-side duration above `B[i] + 0.08`) strictly as a visual indicator, labeled explicitly as a dwell proxy rather than P8.

## Executed Verification Results

- **Wrapper integration tests (`wrapper/tests/test_wrapper.py`):** `8 passed in 5.25s`
- **Existing unmodified engine tests (10 core/P1–P4 test modules):** `52 passed in 2.61s`
- **Frontend typecheck (`tsc --noEmit`):** Passed with zero errors
- **Frontend build (`vite build`):** Succeeded
