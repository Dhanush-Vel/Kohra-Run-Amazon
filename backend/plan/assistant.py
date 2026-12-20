"""Ask Kohra Assistant: deterministic plan-aware Q&A with optional Strands LLM."""

from __future__ import annotations

import json
import os
from typing import Any


def answer_question(question: str, plan_context: dict[str, Any] | None = None) -> dict[str, Any]:
    """Answer rider/dispatcher questions using deterministic plan tools + evidence."""
    q = (question or "").strip().lower()
    ctx = plan_context or {}
    city = ctx.get("city", "the selected city")
    opt = ctx.get("optimized", {})
    orig = ctx.get("original", {})
    details = opt.get("stopDetails", [])
    forecast = ctx.get("hourlyForecast", [])

    evidence: list[dict[str, str]] = []

    if not ctx or not details:
        return {
            "answer": (
                "No active route plan is loaded yet. Open the Planner, load a city sample, "
                "and click Optimize so I can inspect stop ETAs, fog visibility, and safe windows."
            ),
            "evidence": [{"label": "Status", "value": "No active plan context"}],
            "source": "deterministic-tools",
        }

    # Tool 1: Safest / best departure time
    if any(w in q for w in ("when", "time", "safest", "depart", "leave", "clear")):
        clear_hours = [h for h in forecast if (h.get("visibilityM") or 0) >= 200]
        if clear_hours:
            best_h = clear_hours[0]
            evidence.append({"label": "First clear hour", "value": f"{best_h['hour']} ({best_h['visibilityM']} m)"})
            evidence.append({"label": "Optimized danger", "value": f"{opt.get('stopsInDanger', 0)} stops"})
            return {
                "answer": (
                    f"For {city}, visibility climbs above the 200 m danger cutoff starting at "
                    f"{best_h['hour']} ({best_h['visibilityM']} m, {best_h['tempC']}°C). "
                    f"The optimized route already reduces dangerous stops from "
                    f"{orig.get('stopsInDanger', 0)} to {opt.get('stopsInDanger', 0)}."
                ),
                "evidence": evidence,
                "source": "deterministic-tools",
            }

    # Tool 2: Riskiest stop
    if any(w in q for w in ("risk", "danger", "worst", "careful", "flag")):
        riskiest = max(details, key=lambda d: d.get("risk", 0))
        evidence.append({"label": "Highest-risk stop", "value": riskiest["name"]})
        evidence.append({"label": "ETA & Visibility", "value": f"{riskiest['eta']} · {riskiest['visibilityM']} m"})
        evidence.append({"label": "Risk score", "value": str(riskiest["risk"])})
        return {
            "answer": (
                f"The highest-risk stop in {city} is {riskiest['name']} ({riskiest['roadType']}) "
                f"at ETA {riskiest['eta']} with {riskiest['visibilityM']} m visibility "
                f"(risk score {riskiest['risk']})."
            ),
            "evidence": evidence,
            "source": "deterministic-tools",
        }

    # Tool 3: Break / cold gear
    if any(w in q for w in ("break", "cold", "warm", "gear", "temp")):
        wb = ctx.get("warmBreak")
        min_temp = min((h.get("tempC") or 15 for h in forecast), default=15)
        evidence.append({"label": "Min temperature", "value": f"{min_temp}°C"})
        if wb:
            evidence.append({"label": "Warm break", "value": f"After {wb['afterStopName']} @ {wb['atTime']}"})
            return {
                "answer": f"Minimum forecast temp is {min_temp}°C. {wb['reason']}",
                "evidence": evidence,
                "source": "deterministic-tools",
            }
        return {
            "answer": (
                f"Minimum forecast temperature is {min_temp}°C. Wear a high-visibility vest, "
                "use dipped fog lamps, and take a 10-minute warm break if hands feel numb."
            ),
            "evidence": evidence,
            "source": "deterministic-tools",
        }

    # Default summary
    first = details[0]
    last = details[-1]
    evidence.append({"label": "Danger reduction", "value": f"{orig.get('stopsInDanger', 0)} -> {opt.get('stopsInDanger', 0)}"})
    evidence.append({"label": "First stop", "value": f"{first['name']} @ {first['eta']}"})
    evidence.append({"label": "Final stop", "value": f"{last['name']} @ {last['eta']}"})
    return {
        "answer": (
            f"In {city}, Kohra Run reduced stops in dangerous fog (<200 m) from "
            f"{orig.get('stopsInDanger', 0)} to {opt.get('stopsInDanger', 0)}. "
            f"Start at {first['name']} ({first['eta']}) and finish at {last['name']} ({last['eta']})."
        ),
        "evidence": evidence,
        "source": "deterministic-tools",
    }
