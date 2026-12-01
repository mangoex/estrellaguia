from app.core.prompt_engine import interpret_prompt_deterministic, summarize_texts_deterministic


def test_interpret_prompt_clima_deterministic(client, admin_headers):
    res = client.post(
        "/api/ai/interpret-prompt",
        headers=admin_headers,
        json={
            "category": "CLIMA_LABORAL",
            "intent_prompt": "Evaluar clima laboral con umbral de alerta 85% por área y liderazgo",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] in ("deterministic", "ai")
    assert data["report_config"]["alert_threshold"] == 85
    assert "scale_config" in data
    assert isinstance(data["suggested_dimensions"], list)
    assert len(data["suggested_dimensions"]) > 0


def test_interpret_prompt_360_deterministic():
    result = interpret_prompt_deterministic(
        "EVAL_360",
        "Evaluar liderazgo, comunicación y enfoque a resultados con brechas entre autoevaluación y jefe",
    )
    assert result["mode"] == "deterministic"
    assert result["scale_config"]["max"] == 5
    assert "auto" in result["scale_config"]["roles"]
    assert "jefe" in result["scale_config"]["roles"]
    assert "par" in result["scale_config"]["roles"]
    assert result["report_config"]["strength_threshold"] == 4.0


def test_summarize_open_answers_deterministic():
    texts = [
        "Necesitamos mejorar la comunicación entre áreas y reuniones semanales.",
        "La comunicación interna entre áreas debe ser más clara.",
        "Sería útil recibir capacitación en liderazgo y herramientas digitales.",
        "Excelente ambiente de trabajo y buen apoyo del equipo.",
    ]
    res = summarize_texts_deterministic(texts)
    assert res["mode"] == "deterministic"
    assert res["summary"]
    assert isinstance(res["themes"], list)
    assert len(res["themes"]) >= 1


def test_summarize_open_answers_endpoint(client, admin_headers):
    templates = client.get("/api/templates", headers=admin_headers).json()
    clima_id = next(t["id"] for t in templates if t["category"] == "CLIMA_LABORAL")
    camp = client.post(
        "/api/campaigns",
        headers=admin_headers,
        json={"template_id": clima_id, "title": "Clima Open AI"},
    ).json()
    client.post(
        f"/api/public/survey/{camp['link_hash']}",
        json={
            "respondent_area": "Administración",
            "answers": {},
            "open_answers": {"c_generales_rec": "Mejorar la comunicación y dar más capacitación."},
        },
    )
    res = client.post(
        "/api/ai/summarize-open-answers",
        headers=admin_headers,
        json={"campaign_id": camp["id"]},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["mode"] in ("deterministic", "ai")
    assert body["summary"]
    assert len(body["themes"]) >= 1


def test_database_url_normalization(monkeypatch):
    from app.core.config import Settings

    s = Settings()
    monkeypatch.setenv("DATABASE_URL", "postgres://user:pass@host/db")
    assert s.database_url == "postgresql+psycopg://user:pass@host/db"

    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@host/db")
    assert s.database_url == "postgresql+psycopg://user:pass@host/db"

    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("VERCEL", "1")
    assert s.database_url == "sqlite:////tmp/estrellaguia.db"

    monkeypatch.delenv("VERCEL", raising=False)
    assert s.database_url == "sqlite:///./estrellaguia.db"
