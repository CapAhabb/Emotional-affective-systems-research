#!/usr/bin/env python3
"""Read-only verification wrapper for P1-P7 Correction Contract V3."""

from __future__ import annotations

import copy
import dataclasses
import hashlib
import json
import pathlib
import re
import sys
from typing import Any

import numpy as np

EXPECTED_ENGINE_SHA256 = "0c4d284dde786a217fd46e2fd19627efe3ec3a46e07dc74cdefe8ab7826ee0ec"


def compute_engine_fingerprint(engine_dir: pathlib.Path) -> tuple[str, dict[str, str]]:
    files = sorted(engine_dir.glob("*.py"))
    h = hashlib.sha256()
    per_file: dict[str, str] = {}
    for p in files:
        raw = p.read_bytes()
        h.update(p.name.encode("utf-8"))
        h.update(raw)
        per_file[p.name] = hashlib.sha256(raw).hexdigest()
    return h.hexdigest(), per_file


def validate_v3_contract(v3_path: pathlib.Path) -> dict[str, Any]:
    text = v3_path.read_text(encoding="utf-8")
    required_sections = [
        "## 1. Preserved Decisions",
        "## 2. Verified Baseline Test Accounting",
        "## 3. Final Owner Decision Ballot",
        "## 4. Complete F-01–F-20 Traceability Table",
        "## 5. Full Unconditional Defect Specifications",
        "## 6. D7 Enumerated Benchmark Suite",
    ]
    missing_sections = [s for s in required_sections if s not in text]

    # Validate D1-D7, F-11/F-19, C-08 in ballot and D8 preserved
    required_decisions = ["D1", "D2", "D3", "D4", "D5", "D6", "D7", "F-11 / F-19", "C-08"]
    missing_decisions = [d for d in required_decisions if f"| **{d}**" not in text]
    d8_preserved = "D8" in text and "CLOSED & PRESERVED" in text
    ballot_not_approved = "PROPOSED — NOT APPROVED" in text

    # Validate F-01..F-20 in traceability table
    missing_findings = [
        f"F-{i:02d}" for i in range(1, 21) if f"| **F-{i:02d}**" not in text
    ]

    # Validate C-01..C-09 in Section 5
    missing_corrections = [
        f"C-{i:02d}" for i in range(1, 10) if f"- **C-{i:02d}" not in text
    ]

    # Validate BM-01..BM-05 in Section 6
    missing_benchmarks = [
        f"BM-0{i}" for i in range(1, 6) if f"`BM-0{i}`" not in text
    ]

    return {
        "ok": not (
            missing_sections
            or missing_decisions
            or missing_findings
            or missing_corrections
            or missing_benchmarks
            or not d8_preserved
            or not ballot_not_approved
        ),
        "v3_sha256": hashlib.sha256(text.encode("utf-8")).hexdigest(),
        "missing_sections": missing_sections,
        "missing_decisions": missing_decisions,
        "d8_preserved": d8_preserved,
        "ballot_marked_proposed_not_approved": ballot_not_approved,
        "missing_findings": missing_findings,
        "missing_corrections": missing_corrections,
        "missing_benchmarks": missing_benchmarks,
    }


def check_d7_benchmark_parameters(v3_path: pathlib.Path, engine_src_root: pathlib.Path) -> dict[str, Any]:
    sys.path.insert(0, str(engine_src_root))
    from emo_ai.baselines import BaselineConfig
    from emo_ai.escalation import EscalationConfig
    from emo_ai.primary_dynamics import PrimaryConfig

    text = v3_path.read_text(encoding="utf-8")
    sec6 = text.split("## 6. D7 Enumerated Benchmark Suite", 1)[-1]

    config_classes = {
        "PrimaryConfig": PrimaryConfig,
        "BaselineConfig": BaselineConfig,
        "EscalationConfig": EscalationConfig,
    }
    missing_by_config: dict[str, list[str]] = {}
    checked_counts: dict[str, int] = {}

    for cname, cls in config_classes.items():
        fields = [f.name for f in dataclasses.fields(cls)]
        checked_counts[cname] = len(fields)
        missing = [fname for fname in fields if not re.search(rf"\b{re.escape(fname)}\b", sec6)]
        if missing:
            missing_by_config[cname] = missing

    return {
        "ok": len(missing_by_config) == 0,
        "checked_field_counts": checked_counts,
        "missing_fields_by_config": missing_by_config,
    }


def validate_c09_rng_restoration() -> dict[str, Any]:
    rng1 = np.random.Generator(np.random.PCG64(seed=12345))
    # Advance once to ensure non-initial state is also handled
    _ = rng1.random(3)
    captured_state = copy.deepcopy(rng1.bit_generator.state)

    # JSON round-trip check
    serialized = json.dumps(captured_state)
    restored_dict = json.loads(serialized)

    expected_draws = rng1.random(10).tolist()

    bg_cls = getattr(np.random, restored_dict["bit_generator"])
    bg = bg_cls()
    bg.state = copy.deepcopy(restored_dict)
    rng2 = np.random.Generator(bg)
    replayed_draws = rng2.random(10).tolist()

    exact_match = expected_draws == replayed_draws
    return {
        "ok": exact_match,
        "bit_generator": restored_dict["bit_generator"],
        "json_round_trip_bytes": len(serialized),
        "exact_draw_match": exact_match,
        "sample_first_draw": expected_draws[0],
    }


def render_markdown_report(report: dict[str, Any]) -> str:
    fp = report["engine_fingerprint"]
    v3 = report["v3_validation"]
    d7 = report["d7_benchmark_parameter_check"]
    c09 = report["c09_rng_restoration"]
    overall = "PASS" if report["overall_ok"] else "FAIL"

    lines = [
        "# P1–P7 Contract Verification Wrapper Report",
        "",
        f"**Overall Status:** **{overall}**  ",
        f"**Engine Root:** `{report['engine_root']}`  ",
        f"**Contract Path:** `{report['v3_path']}`  ",
        "**Write Compliance:** Read-only verification only; zero modifications to canonical source, tests, configs, or Git history.",
        "",
        "## 1. Engine Fingerprint Verification",
        f"- **Expected SHA-256:** `{fp['expected_sha256']}`",
        f"- **Observed SHA-256:** `{fp['observed_sha256']}`",
        f"- **Match:** `{fp['match']}` ({len(fp['per_file_sha256'])} Python modules)",
        "",
        "## 2. V3 Contract Structure & Decision Ballot",
        f"- **Contract SHA-256:** `{v3['v3_sha256']}`",
        f"- **Valid:** `{v3['ok']}`",
        f"- **D8 Closed & Preserved:** `{v3['d8_preserved']}`",
        f"- **Ballot Marked `PROPOSED — NOT APPROVED`:** `{v3['ballot_marked_proposed_not_approved']}`",
        f"- **Missing Sections:** `{v3['missing_sections']}`",
        f"- **Missing Decisions:** `{v3['missing_decisions']}`",
        f"- **Missing Findings (`F-01`–`F-20`):** `{v3['missing_findings']}`",
        f"- **Missing Corrections (`C-01`–`C-09`):** `{v3['missing_corrections']}`",
        f"- **Missing Benchmarks (`BM-01`–`BM-05`):** `{v3['missing_benchmarks']}`",
        "",
        "## 3. D7 Benchmark Parameter Completeness",
        f"- **Valid:** `{d7['ok']}`",
        f"- **Checked Config Fields:** `{d7['checked_field_counts']}`",
        f"- **Missing Fields by Config:** `{d7['missing_fields_by_config']}`",
        "",
        "## 4. C-09 RNG State Serialization & Restoration",
        f"- **Valid:** `{c09['ok']}`",
        f"- **BitGenerator:** `{c09['bit_generator']}`",
        f"- **JSON Round-Trip Bytes:** `{c09['json_round_trip_bytes']}`",
        f"- **Bit-Exact Replay Match (10 draws):** `{c09['exact_draw_match']}`",
        "",
    ]
    return "\n".join(lines)


def main() -> int:
    engine_root = pathlib.Path(
        "/home/kali/.gemini/antigravity/brain/6d81e8f7-9f56-40cc-b241-733350b6cf5e/scratch/p1p7_verify"
    )
    v3_path = pathlib.Path(
        "/home/kali/antigravity/Untitled/p1p7_audit_review/phase2_3_correction_contract/P1_P7_CORRECTION_CONTRACT_V3.md"
    )
    out_dir = pathlib.Path(
        "/home/kali/antigravity/Untitled/p1p7_audit_review/contract_verifier/outputs"
    )
    out_dir.mkdir(parents=True, exist_ok=True)

    obs_sha, per_file = compute_engine_fingerprint(engine_root / "src" / "emo_ai")
    fp_res = {
        "ok": obs_sha == EXPECTED_ENGINE_SHA256,
        "expected_sha256": EXPECTED_ENGINE_SHA256,
        "observed_sha256": obs_sha,
        "match": obs_sha == EXPECTED_ENGINE_SHA256,
        "per_file_sha256": per_file,
    }
    v3_res = validate_v3_contract(v3_path)
    d7_res = check_d7_benchmark_parameters(v3_path, engine_root / "src")
    c09_res = validate_c09_rng_restoration()

    overall_ok = fp_res["ok"] and v3_res["ok"] and d7_res["ok"] and c09_res["ok"]
    report = {
        "overall_ok": overall_ok,
        "engine_root": str(engine_root),
        "v3_path": str(v3_path),
        "engine_fingerprint": fp_res,
        "v3_validation": v3_res,
        "d7_benchmark_parameter_check": d7_res,
        "c09_rng_restoration": c09_res,
    }

    (out_dir / "contract_verification_report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    (out_dir / "CONTRACT_VERIFICATION_REPORT.md").write_text(
        render_markdown_report(report), encoding="utf-8"
    )
    print(json.dumps({"overall_ok": overall_ok, "fp_match": fp_res["match"], "v3_ok": v3_res["ok"], "d7_ok": d7_res["ok"], "c09_ok": c09_res["ok"]}))
    return 0 if overall_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
