#!/usr/bin/env python3
"""
GP Smart Workflow — Zero-Dependency Python KPI & Forecast Analytics Engine.

Reads workflow summary JSON (from --input <path> or stdin) or runs with --demo
to compute KPI velocity, completion rate, weighted pipeline forecast, and emit
a structured executive JSON report (stdout or --output <path>).
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

STAGE_WEIGHTS: dict[str, float] = {
    "lead": 0.20,
    "proposal": 0.45,
    "negotiation": 0.75,
    "won": 1.00,
}

DEMO_PAYLOAD: dict[str, Any] = {
    "tasks": [
        {"status": "done", "estimateHours": 10},
        {"status": "done", "estimateHours": 4},
        {"status": "done", "estimateHours": 5},
        {"status": "done", "estimateHours": 3},
        {"status": "review", "estimateHours": 5},
        {"status": "review", "estimateHours": 3},
        {"status": "in_progress", "estimateHours": 8},
        {"status": "in_progress", "estimateHours": 6},
        {"status": "backlog", "estimateHours": 7},
        {"status": "backlog", "estimateHours": 4},
    ],
    "pipeline": [
        {"stage": "won", "value": 9_900_000},
        {"stage": "won", "value": 6_500_000},
        {"stage": "negotiation", "value": 14_500_000},
        {"stage": "proposal", "value": 12_900_000},
        {"stage": "proposal", "value": 8_200_000},
        {"stage": "lead", "value": 11_200_000},
    ],
    "daysWindow": 7,
}


def compute_analytics(payload: dict[str, Any]) -> dict[str, Any]:
    tasks: list[dict[str, Any]] = list(payload.get("tasks") or [])
    pipeline: list[dict[str, Any]] = list(payload.get("pipeline") or [])
    days_window = max(1, int(payload.get("daysWindow") or 7))

    status_counts = {"backlog": 0, "in_progress": 0, "review": 0, "done": 0}
    total_hours = 0.0
    completed_hours = 0.0

    for task in tasks:
        status = str(task.get("status") or "backlog").lower()
        hours = float(task.get("estimateHours") or 0)
        total_hours += hours
        if status in status_counts:
            status_counts[status] += 1
        if status == "done":
            completed_hours += hours

    total_tasks = len(tasks)
    done_tasks = status_counts["done"]
    completion_rate = round((done_tasks / total_tasks) * 100, 1) if total_tasks else 0.0
    velocity_per_day = round(done_tasks / days_window, 2)
    hours_burn_rate = round((completed_hours / total_hours) * 100, 1) if total_hours else 0.0

    stage_totals: dict[str, int] = {"lead": 0, "proposal": 0, "negotiation": 0, "won": 0}
    stage_counts: dict[str, int] = {"lead": 0, "proposal": 0, "negotiation": 0, "won": 0}
    pipeline_value = 0
    weighted_forecast = 0.0

    for lead in pipeline:
        stage = str(lead.get("stage") or "lead").lower()
        value = int(round(float(lead.get("value") or 0)))
        pipeline_value += value
        if stage in stage_totals:
            stage_totals[stage] += value
            stage_counts[stage] += 1
        weighted_forecast += value * STAGE_WEIGHTS.get(stage, 0.2)

    won_rate = round((stage_counts["won"] / len(pipeline)) * 100, 1) if pipeline else 0.0
    avg_deal = int(round(pipeline_value / len(pipeline))) if pipeline else 0

    return {
        "engine": "GP DIGITAL Python Analytics Engine v1.0",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "windowDays": days_window,
        "kpi": {
            "totalTasks": total_tasks,
            "completedTasks": done_tasks,
            "completionRatePct": completion_rate,
            "velocityTasksPerDay": velocity_per_day,
            "totalEstimatedHours": round(total_hours, 1),
            "completedHours": round(completed_hours, 1),
            "hoursBurnRatePct": hours_burn_rate,
        },
        "pipeline": {
            "totalDeals": len(pipeline),
            "pipelineValueVnd": pipeline_value,
            "wonValueVnd": stage_totals["won"],
            "weightedForecastVnd": int(round(weighted_forecast)),
            "winRatePct": won_rate,
            "avgDealValueVnd": avg_deal,
            "stageCounts": stage_counts,
            "stageTotalsVnd": stage_totals,
        },
        "taskStatusCounts": status_counts,
        "speedMultiplier": 3,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Compute KPI velocity, completion rate & pipeline forecast for GP Smart Workflow."
    )
    parser.add_argument("--demo", action="store_true", help="Run with built-in GP DIGITAL demo dataset")
    parser.add_argument("--input", type=Path, help="Path to JSON file containing { tasks, pipeline }")
    parser.add_argument("--output", type=Path, help="Optional path to write the JSON report")
    args = parser.parse_args()

    if args.demo:
        payload = DEMO_PAYLOAD
    elif args.input:
        payload = json.loads(args.input.read_text(encoding="utf-8"))
    elif not sys.stdin.isatty():
        raw = sys.stdin.read().strip()
        payload = json.loads(raw) if raw else DEMO_PAYLOAD
    else:
        payload = DEMO_PAYLOAD

    report = compute_analytics(payload)
    encoded = json.dumps(report, ensure_ascii=False, indent=2)

    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(encoded + "\n", encoding="utf-8")
        print(f"Report written to {args.output}")
    else:
        print(encoded)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
