from app.db.seed import seed_database


def test_seed_is_idempotent_and_creates_three_templates(client, db_session, admin_headers):
    # Re-run seed to confirm idempotency
    seed_database(db_session)

    res = client.get("/api/templates", headers=admin_headers)
    assert res.status_code == 200
    templates = res.json()
    assert len(templates) == 3

    by_cat = {t["category"]: t for t in templates}
    assert set(by_cat.keys()) == {"CLIMA_LABORAL", "EVAL_360", "EVAL_180"}

    # Validate Clima Laboral Estrella Guía
    clima = by_cat["CLIMA_LABORAL"]
    assert clima["is_system_seed"] is True
    assert len(clima["dimensions"]) == 8
    likert_qs = [q for q in clima["questions"] if q["type"] == "likert_4"]
    assert len(likert_qs) == 32
    area_qs = [q for q in clima["questions"] if q["type"] == "area_select"]
    assert len(area_qs) == 2
    sat_qs = [q for q in clima["questions"] if q["type"] == "single_choice"]
    assert len(sat_qs) == 1
    open_qs = [q for q in clima["questions"] if q["type"] == "open_text"]
    assert len(open_qs) >= 3

    # Validate 360 template
    t360 = by_cat["EVAL_360"]
    assert len(t360["dimensions"]) == 26
    scale_qs_360 = [q for q in t360["questions"] if q["type"] == "scale_5"]
    assert len(scale_qs_360) == 78
    for q in scale_qs_360:
        assert q.get("text_third_person")
        assert q.get("text_first_person")
        assert q.get("dimension") in t360["dimensions"]
    open_360 = [q for q in t360["questions"] if q["type"] == "open_text"]
    assert {q["id"] for q in open_360} == {"areas_fuertes", "areas_oportunidad", "otros_comentarios"}

    # Validate 180 template
    t180 = by_cat["EVAL_180"]
    assert len(t180["dimensions"]) == 26
    assert len([q for q in t180["questions"] if q["type"] == "scale_5"]) == 78
    assert t180["scale_config"]["roles"] == ["auto", "jefe"]


def test_template_crud(client, admin_headers):
    create = client.post(
        "/api/templates",
        headers=admin_headers,
        json={
            "name": "Encuesta Pulso Q3",
            "category": "PERSONALIZADA",
            "description": "Pulso rápido trimestral",
            "intent_prompt": "Medir satisfacción rápida con alertas debajo de 75%",
            "scale_config": {"type": "likert_4", "min": 1, "max": 4, "favorable_min": 3},
            "dimensions": ["Bienestar"],
            "questions": [
                {"id": "p1", "dimension": "Bienestar", "type": "likert_4", "text": "Me siento apoyado."}
            ],
            "report_config": {"alert_threshold": 75},
        },
    )
    assert create.status_code == 201
    tpl = create.json()
    assert tpl["name"] == "Encuesta Pulso Q3"

    get_one = client.get(f"/api/templates/{tpl['id']}", headers=admin_headers)
    assert get_one.status_code == 200
    assert get_one.json()["id"] == tpl["id"]

    upd = client.put(
        f"/api/templates/{tpl['id']}",
        headers=admin_headers,
        json={"description": "Pulso actualizado"},
    )
    assert upd.status_code == 200
    assert upd.json()["description"] == "Pulso actualizado"

    dele = client.delete(f"/api/templates/{tpl['id']}", headers=admin_headers)
    assert dele.status_code == 200
    assert dele.json() == {"deleted": True}
