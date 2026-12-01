import json
import re
from collections import Counter
from typing import Dict, List

import httpx

from app.core.config import settings
from app.db.seed_data import (
    CLIMA_DIMENSIONS,
    CLIMA_REPORT_CONFIG,
    CLIMA_SCALE_CONFIG,
    COMPETENCIES_360_DIMENSIONS,
    REPORT_CONFIG_360,
    SCALE_CONFIG_180,
    SCALE_CONFIG_360,
)

THEME_KEYWORDS: Dict[str, List[str]] = {
    "Comunicación": ["comunicación", "comunicacion", "información", "informacion", "reunión", "reunion", "retroalimentación", "feedback"],
    "Capacitación y desarrollo": ["capacitación", "capacitacion", "curso", "formación", "formacion", "aprender", "entrenamiento", "habilidades"],
    "Liderazgo y dirección": ["líder", "lider", "liderazgo", "jefe", "dirección", "direccion", "apoyo", "delegar"],
    "Trabajo en equipo": ["equipo", "colaboración", "colaboracion", "áreas", "areas", "compañeros", "companeros"],
    "Ambiente y cultura": ["ambiente", "clima", "respeto", "confianza", "cultura", "integración", "integracion"],
    "Condiciones y herramientas": ["salario", "horario", "instalaciones", "herramientas", "digital", "recursos", "beneficios", "tecnología"],
    "Reconocimiento y motivación": ["reconocimiento", "motivación", "motivacion", "incentivo", "logro", "orgullo"],
}


def interpret_prompt_deterministic(category: str, intent_prompt: str) -> dict:
    prompt_lower = (intent_prompt or "").lower()

    if category == "CLIMA_LABORAL":
        scale_config = dict(CLIMA_SCALE_CONFIG)
        report_config = dict(CLIMA_REPORT_CONFIG)
        suggested_dimensions = list(CLIMA_DIMENSIONS)
        # Detect custom alert threshold percentage e.g. "85%" or "debajo de 75"
        m = re.search(r"(\d{2})\s*%", prompt_lower)
        if not m:
            m = re.search(r"(?:umbral|alerta|debajo de|menor a)\s*(\d{2})", prompt_lower)
        if m:
            report_config["alert_threshold"] = float(m.group(1))
        notes = f"Configuración determinista para Clima Laboral (escala 1-4, favorabilidad %, alerta < {report_config['alert_threshold']}%)."
    elif category == "EVAL_360":
        scale_config = dict(SCALE_CONFIG_360)
        report_config = dict(REPORT_CONFIG_360)
        suggested_dimensions = COMPETENCIES_360_DIMENSIONS[:8]
        notes = "Configuración determinista para Evaluación 360° (escala 1-5, roles auto/jefe/par/colaborador, análisis de brechas)."
    elif category == "EVAL_180":
        scale_config = dict(SCALE_CONFIG_180)
        report_config = dict(REPORT_CONFIG_360)
        suggested_dimensions = COMPETENCIES_360_DIMENSIONS[:8]
        notes = "Configuración determinista para Evaluación 180° (escala 1-5, roles auto/jefe, análisis de brechas)."
    else:
        # PERSONALIZADA
        use_scale_5 = any(w in prompt_lower for w in ["1 a 5", "1-5", "cinco", "competencia", "desempeño"])
        if use_scale_5:
            scale_config = {
                "type": "scale_5",
                "min": 1,
                "max": 5,
                "favorable_min": 4,
                "labels": {"1": "Muy bajo", "2": "Bajo", "3": "Regular", "4": "Alto", "5": "Muy alto"},
            }
        else:
            scale_config = dict(CLIMA_SCALE_CONFIG)

        report_config = dict(CLIMA_REPORT_CONFIG)
        m = re.search(r"(\d{2})\s*%", prompt_lower)
        if m:
            report_config["alert_threshold"] = float(m.group(1))

        suggested_dimensions = [
            theme for theme, kws in THEME_KEYWORDS.items() if any(kw in prompt_lower for kw in kws)
        ] or ["Satisfacción general", "Comunicación", "Mejora continua"]
        notes = "Configuración determinista para encuesta personalizada basada en palabras clave del objetivo."

    return {
        "mode": "deterministic",
        "scale_config": scale_config,
        "report_config": report_config,
        "suggested_dimensions": suggested_dimensions,
        "notes": notes,
    }


def interpret_prompt(category: str, intent_prompt: str) -> dict:
    base = interpret_prompt_deterministic(category, intent_prompt)
    if not settings.ai_enabled:
        return base

    try:
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"gemini-2.0-flash:generateContent?key={settings.gemini_api_key}"
        )
        system_msg = (
            "Eres un experto en psicometría y RH. Devuelve SOLO JSON válido con las llaves: "
            "suggested_dimensions (lista de strings), notes (string breve), alert_threshold (opcional número)."
        )
        payload = {
            "contents": [
                {
                    "parts": [
                        {
                            "text": f"{system_msg}\nCategoría: {category}\nObjetivo del usuario: {intent_prompt}"
                        }
                    ]
                }
            ]
        }
        resp = httpx.post(url, json=payload, timeout=10.0)
        if resp.status_code == 200:
            body = resp.json()
            text = body["candidates"][0]["content"]["parts"][0]["text"]
            text = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.MULTILINE).strip()
            parsed = json.loads(text)
            if isinstance(parsed.get("suggested_dimensions"), list) and parsed["suggested_dimensions"]:
                base["suggested_dimensions"] = parsed["suggested_dimensions"]
            if parsed.get("notes"):
                base["notes"] = str(parsed["notes"])
            if parsed.get("alert_threshold"):
                base["report_config"]["alert_threshold"] = float(parsed["alert_threshold"])
            base["mode"] = "ai"
    except Exception:
        pass

    return base


def summarize_texts_deterministic(texts: List[str]) -> dict:
    cleaned = [t.strip() for t in texts if t and t.strip()]
    if not cleaned:
        return {
            "mode": "deterministic",
            "summary": "No se registraron respuestas abiertas en el alcance seleccionado.",
            "themes": [],
        }

    theme_hits: Dict[str, List[str]] = {k: [] for k in THEME_KEYWORDS}
    unmatched: List[str] = []

    for txt in cleaned:
        low = txt.lower()
        matched = False
        for theme, kws in THEME_KEYWORDS.items():
            if any(kw in low for kw in kws):
                theme_hits[theme].append(txt)
                matched = True
        if not matched:
            unmatched.append(txt)

    themes = []
    for theme, examples in sorted(theme_hits.items(), key=lambda item: len(item[1]), reverse=True):
        if examples:
            themes.append({"theme": theme, "count": len(examples), "examples": examples[:3]})

    if unmatched:
        themes.append({"theme": "Otros comentarios", "count": len(unmatched), "examples": unmatched[:3]})

    top_names = ", ".join(t["theme"] for t in themes[:3])
    summary = (
        f"Se analizaron {len(cleaned)} comentarios abiertos. "
        f"Los temas más recurrentes son: {top_names}."
    )
    return {
        "mode": "deterministic",
        "summary": summary,
        "themes": themes,
    }


def summarize_open_answers(texts: List[str]) -> dict:
    base = summarize_texts_deterministic(texts)
    if not settings.ai_enabled or not texts:
        return base

    try:
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"gemini-2.0-flash:generateContent?key={settings.gemini_api_key}"
        )
        sample = "\n".join(f"- {t[:300]}" for t in texts[:60])
        prompt = (
            "Resume ejecutivamente en español (máximo 3 oraciones) los siguientes comentarios "
            "de una encuesta organizacional, sin inventar datos:\n" + sample
        )
        resp = httpx.post(url, json={"contents": [{"parts": [{"text": prompt}]}]}, timeout=12.0)
        if resp.status_code == 200:
            text = resp.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
            if text:
                base["summary"] = text
                base["mode"] = "ai"
    except Exception:
        pass

    return base
