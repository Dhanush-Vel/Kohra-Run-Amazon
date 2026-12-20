"""Rider brief generation via Strands Agents SDK (Bedrock / Ollama) with deterministic fallback."""

from __future__ import annotations

import json
import os
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
from typing import Any

BEDROCK_TIMEOUT_SECONDS = 8.0


def _build_template_brief(plan_result: dict[str, Any], language: str, city: str) -> str:
    """Deterministic English or Tamil rider brief (<120 words) when LLM providers are unavailable."""
    opt = plan_result.get("optimized", {})
    orig = plan_result.get("original", {})
    details = opt.get("stopDetails", [])
    flags = plan_result.get("flags", [])
    warm_break = plan_result.get("warmBreak")

    orig_danger = orig.get("stopsInDanger", 0)
    opt_danger = opt.get("stopsInDanger", 0)

    first_stops = ", ".join(f"{d['name']} ({d['eta']})" for d in details[:3])
    last_stop = details[-1] if details else None

    if language == "hi":
        lines = [
            f"1. {city} कोहरा डिस्पैच: खतरनाक कोहरे वाले स्टॉप {orig_danger} से घटकर {opt_danger} रह गए हैं।",
        ]
        if first_stops:
            lines.append(f"2. शुरुआत इन स्टॉप से करें: {first_stops}।")
        if last_stop:
            lines.append(
                f"3. खुला/हाईवे स्टॉप {last_stop['name']} साफ दृश्यता में {last_stop['eta']} बजे निर्धारित है।"
            )
        if flags:
            lines.append(
                f"4. कोहरा चेतावनी: {len(flags)} स्टॉप पर दृश्यता 200 मीटर से कम है; गति धीमी रखें।"
            )
        else:
            lines.append("4. सभी अनुकूलित स्टॉप समय पर दृश्यता 200 मीटर से ऊपर रहेगी।")
        if warm_break:
            lines.append(
                f"5. {warm_break['afterStopName']} ({warm_break['atTime']}) के बाद 10 मिनट का वार्म ब्रेक लें।"
            )
        else:
            lines.append("5. ठंड लगने पर हाथ गर्म करने के लिए छोटा ब्रेक लें।")
        lines.append(
            "सुरक्षा संदेश: सुरक्षित गति से चलाएं; यह केवल एक मार्गदर्शक सहायता है, सुरक्षा की गारंटी नहीं।"
        )
        return "\n".join(lines)

    if language == "ta":
        lines = [
            f"1. {city} பனி வழித்தடத் திட்டம்: அபாய நிறுத்தங்கள் {orig_danger} இலிருந்து {opt_danger} ஆகக் குறைக்கப்பட்டது.",
        ]
        if first_stops:
            lines.append(f"2. முதலில் நெருக்கமான நிறுத்தங்கள்: {first_stops}.")
        if last_stop:
            lines.append(
                f"3. திறந்த சாலை நிறுத்தம் ({last_stop['name']}) தெளிவான நேரத்தில் {last_stop['eta']} மணிக்கு திட்டமிடப்பட்டுள்ளது."
            )
        if flags:
            lines.append(
                f"4. பனி எச்சரிக்கை: {len(flags)} நிறுத்தங்களில் பார்வைத்திறன் 200 மீ-க்குக் கீழ்; வேகத்தைக் குறைக்கவும்."
            )
        else:
            lines.append("4. அனைத்து நிறுத்தங்களிலும் பார்வைத்திறன் 200 மீ-க்கு மேல் உள்ளது.")
        if warm_break:
            lines.append(
                f"5. {warm_break['afterStopName']} ({warm_break['atTime']}) பிறகு 10 நிமிட வெப்ப ஓய்வு எடுக்கவும்."
            )
        else:
            lines.append("5. குளிரில் கைகள் மரத்துப் போனால் 5-10 நிமிட ஓய்வு எடுக்கவும்.")
        lines.append(
            "பாதுகாப்பு குறிப்பு: இது வழிகாட்டி மட்டுமே; முகப்பு விளக்குகளை ஒளிரச் செய்து கவனமாக ஓட்டவும்."
        )
        return "\n".join(lines)

    lines = [
        f"1. {city} fog dispatch: Stops in dangerous fog reduced from {orig_danger} to {opt_danger}.",
    ]
    if first_stops:
        lines.append(f"2. Start with: {first_stops}.")
    if last_stop:
        lines.append(
            f"3. Open/highway stop {last_stop['name']} is scheduled at {last_stop['eta']} in clearer visibility."
        )
    if flags:
        lines.append(
            f"4. Fog alert: {flags[0]['reason']}. Keep speed low and use dipped headlights."
        )
    else:
        lines.append("4. Visibility stays above 200 m at all optimized stop ETAs.")
    if warm_break:
        lines.append(
            f"5. Take a 10-min warm break after {warm_break['afterStopName']} around {warm_break['atTime']}."
        )
    else:
        lines.append("5. Take a brief warm-up break if hands feel cold.")
    lines.append(
        "Safety reminder: Ride at a safe speed; this brief is a decision aid, not a safety guarantee."
    )
    return "\n".join(lines)


def _system_prompt(language: str) -> str:
    lang_map = {"ta": "Tamil", "hi": "Hindi", "en": "English"}
    lang_name = lang_map.get(language, "English")
    return (
        "You are a calm dispatcher helping a delivery rider in winter fog. "
        "Write a brief under 120 words with clear numbered steps, mention visibility drops with times, "
        "suggest one warm break, and finish with one safety reminder. "
        f"Language: {lang_name}. Never claim guaranteed safety."
    )


def _call_strands_provider(
    provider: str, structured_payload: dict[str, Any], language: str
) -> str:
    """Invoke Strands Agent backed by Bedrock or Ollama."""
    from strands import Agent

    sys_prompt = _system_prompt(language)
    prompt = (
        "Generate the rider brief from this structured route plan JSON:\n"
        + json.dumps(structured_payload, ensure_ascii=False)
    )

    if provider == "bedrock":
        from strands.models import BedrockModel

        model_id = os.environ.get(
            "BEDROCK_MODEL_ID", "anthropic.claude-3-5-haiku-20241022-v1:0"
        )
        region = os.environ.get("AWS_REGION", "ap-south-1")
        model = BedrockModel(model_id=model_id, region_name=region)
    elif provider == "ollama":
        from strands.models.ollama import OllamaModel

        host = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434")
        model_id = os.environ.get("OLLAMA_MODEL_ID", "llama3.2")
        model = OllamaModel(host=host, model_id=model_id)
    else:
        raise ValueError(f"Unsupported BRIEF_PROVIDER: {provider}")

    agent = Agent(model=model, system_prompt=sys_prompt)
    response = agent(prompt)
    text = str(response).strip()
    if not text:
        raise ValueError(f"Empty response from {provider} agent")
    return text


def generate_brief(
    plan_result: dict[str, Any],
    language: str = "en",
    city: str = "City",
) -> tuple[str, str]:
    """Return (brief_text, brief_source) using BRIEF_PROVIDER or template fallback."""
    provider = os.environ.get("BRIEF_PROVIDER", "template").strip().lower()
    if provider not in ("bedrock", "ollama"):
        return _build_template_brief(plan_result, language, city), "template"

    structured_payload = {
        "city": city,
        "language": language,
        "originalStopsInDanger": plan_result.get("original", {}).get("stopsInDanger", 0),
        "optimizedStopsInDanger": plan_result.get("optimized", {}).get("stopsInDanger", 0),
        "optimizedStops": [
            {
                "name": d["name"],
                "roadType": d["roadType"],
                "eta": d["eta"],
                "visibilityM": d["visibilityM"],
                "tempC": d["tempC"],
            }
            for d in plan_result.get("optimized", {}).get("stopDetails", [])
        ],
        "flags": plan_result.get("flags", []),
        "warmBreak": plan_result.get("warmBreak"),
    }

    try:
        with ThreadPoolExecutor(max_workers=1) as pool:
            future = pool.submit(_call_strands_provider, provider, structured_payload, language)
            brief_text = future.result(timeout=BEDROCK_TIMEOUT_SECONDS)
            return brief_text, provider
    except (FuturesTimeoutError, Exception):
        return _build_template_brief(plan_result, language, city), "template"
