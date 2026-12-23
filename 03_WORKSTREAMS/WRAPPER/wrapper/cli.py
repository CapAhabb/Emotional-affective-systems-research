"""JSON stdin/stdout CLI bridge invoked safely by Express server.ts."""

from __future__ import annotations

import json
import sys
import traceback

from .engine_adapter import EmoEngineAdapter, EngineAdapterError
from .fuzzing import FUZZ_SCENARIOS, run_fuzz_experiment


def main() -> int:
    try:
        raw = sys.stdin.read()
        req = json.loads(raw) if raw.strip() else {}
        op = req.get("op", "info")
        payload = req.get("payload") or {}
        adapter = EmoEngineAdapter()

        if op == "info":
            result = adapter.info()
            result["fuzz_scenarios"] = list(FUZZ_SCENARIOS)
        elif op == "init":
            result = adapter.init_session(payload)
        elif op == "evaluate_event":
            result = adapter.evaluate_event(payload)
        elif op == "step":
            result = adapter.step(payload)
        elif op == "simulate":
            result = adapter.simulate(payload)
        elif op == "fuzz":
            result = run_fuzz_experiment(payload)
        else:
            raise EngineAdapterError(f"Unsupported operation '{op}'")

        sys.stdout.write(json.dumps({"ok": True, "data": result}))
        return 0
    except EngineAdapterError as exc:
        sys.stdout.write(json.dumps({"ok": False, "error": str(exc), "kind": "validation"}))
        return 0
    except Exception as exc:
        sys.stdout.write(
            json.dumps({
                "ok": False,
                "error": str(exc),
                "kind": "engine_error",
                "trace": traceback.format_exc(limit=4),
            })
        )
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
