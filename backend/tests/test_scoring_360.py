from datetime import date, timedelta


def test_360_scoring_gap_and_classification(client, admin_headers):
    # Create an evaluated user
    u = client.post(
        "/api/users",
        headers=admin_headers,
        json={
            "name": "Ana Evaluada",
            "email": "ana@estrellaguia.mx",
            "password": "Password123!",
            "role": "evaluador",
            "area": "Educación continua",
            "position": "Coordinadora",
        },
    ).json()

    templates = client.get("/api/templates", headers=admin_headers).json()
    t360 = next(t for t in templates if t["category"] == "EVAL_360")
    scale_qs = [q for q in t360["questions"] if q["type"] == "scale_5"]

    camp = client.post(
        "/api/campaigns",
        headers=admin_headers,
        json={
            "template_id": t360["id"],
            "title": "Evaluación 360° 2026",
            "fecha_fin": (date.today() + timedelta(days=30)).isoformat(),
            "evaluated_user_ids": [u["id"]],
        },
    ).json()

    assert len(camp["targets"]) == 1
    target = camp["targets"][0]
    assert target["evaluated_user_id"] == u["id"]
    assert target["link_hash"]

    # Check public survey returns target metadata & 4 roles
    pub = client.get(f"/api/public/survey/{target['link_hash']}").json()
    assert pub["mode"] == "target"
    assert pub["target"]["evaluated_name"] == "Ana Evaluada"
    assert pub["allowed_roles"] == ["auto", "jefe", "par", "colaborador"]

    # Auto rates 5 on Liderazgo (blind spot when others rate 3), 3 on Integridad (hidden strength when others rate 5)
    auto_ans = {}
    jefe_ans = {}
    par_ans = {}
    for q in scale_qs:
        if q["dimension"] == "Liderazgo":
            auto_ans[q["id"]] = 5
            jefe_ans[q["id"]] = 3
            par_ans[q["id"]] = 3
        elif q["dimension"] == "Integridad":
            auto_ans[q["id"]] = 3
            jefe_ans[q["id"]] = 5
            par_ans[q["id"]] = 5
        else:
            auto_ans[q["id"]] = 4
            jefe_ans[q["id"]] = 4
            par_ans[q["id"]] = 4

    for role, ans, comment in [
        ("auto", auto_ans, "Creo que lidero bien"),
        ("jefe", jefe_ans, "Gran integridad profesional"),
        ("par", par_ans, "Muy confiable en el equipo"),
    ]:
        r = client.post(
            f"/api/public/survey/{target['link_hash']}",
            json={
                "evaluator_role": role,
                "answers": ans,
                "open_answers": {"areas_fuertes": comment, "areas_oportunidad": "Delegar más"},
            },
        )
        assert r.status_code == 201

    rep = client.get(
        f"/api/reports/360/{camp['id']}?target_id={target['id']}",
        headers=admin_headers,
    )
    assert rep.status_code == 200
    data = rep.json()

    assert data["total_responses"] == 3
    assert data["role_counts"]["auto"] == 1
    assert data["role_counts"]["jefe"] == 1
    assert data["role_counts"]["par"] == 1

    # Check classifications
    by_comp = {c["competency"]: c for c in data["competency_scores"]}
    assert by_comp["Integridad"]["external_avg"] == 5.0
    assert by_comp["Integridad"]["classification"] == "Fortaleza"
    assert by_comp["Liderazgo"]["external_avg"] == 3.0
    assert by_comp["Liderazgo"]["classification"] == "Necesidad"

    # Check gap analysis
    gaps = {g["competency"]: g for g in data["gap_analysis"]}
    assert gaps["Liderazgo"]["gap"] == 2.0
    assert gaps["Liderazgo"]["gap_type"] == "Punto ciego"
    assert gaps["Integridad"]["gap"] == -2.0
    assert gaps["Integridad"]["gap_type"] == "Fortaleza oculta"

    # Comments grouped by role & question
    assert "areas_fuertes" in data["comments_grouped"]
    assert len(data["comments_grouped"]["areas_fuertes"]) == 3
