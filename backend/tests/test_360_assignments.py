from datetime import date, timedelta
from tests.conftest import login_as


def _create_user(client, admin_headers, name, email, level="", manager_id=None):
    res = client.post(
        "/api/users",
        headers=admin_headers,
        json={
            "name": name,
            "email": email,
            "password": "Password123!",
            "role": "evaluador",
            "area": "Educación continua",
            "position": level or "Colaborador",
            "hierarchy_level": level,
            "manager_id": manager_id,
        },
    )
    assert res.status_code == 201
    return res.json()


def test_360_assignments_suggestions_single_use_and_anonymity(client, admin_headers):
    jefe = _create_user(client, admin_headers, "Jefe Directo", "jefe.a@estrellaguia.mx", level="Dirección")
    evaluado = _create_user(
        client,
        admin_headers,
        "Persona Evaluada",
        "eval.a@estrellaguia.mx",
        level="Coordinación",
        manager_id=jefe["id"],
    )
    par1 = _create_user(client, admin_headers, "Par Uno", "par1@estrellaguia.mx", level="Coordinación", manager_id=jefe["id"])
    par2 = _create_user(client, admin_headers, "Par Dos", "par2@estrellaguia.mx", level="Coordinación", manager_id=jefe["id"])
    sub = _create_user(
        client,
        admin_headers,
        "Subordinado Uno",
        "sub.a@estrellaguia.mx",
        level="Operativo",
        manager_id=evaluado["id"],
    )
    otro_nivel = _create_user(client, admin_headers, "Otro Nivel", "otro.nivel@estrellaguia.mx", level="Operativo")

    templates = client.get("/api/templates", headers=admin_headers).json()
    t360 = next(t for t in templates if t["category"] == "EVAL_360")
    scale_qs = [q for q in t360["questions"] if q["type"] == "scale_5"]
    answers = {q["id"]: 4 for q in scale_qs}

    camp = client.post(
        "/api/campaigns",
        headers=admin_headers,
        json={
            "template_id": t360["id"],
            "title": "360 Asignaciones",
            "fecha_fin": (date.today() + timedelta(days=15)).isoformat(),
            "evaluated_user_ids": [evaluado["id"]],
        },
    ).json()
    target = camp["targets"][0]

    # 1. Check smart suggestions based on manager_id, subordinates, and hierarchy_level
    info = client.get(
        f"/api/campaigns/{camp['id']}/targets/{target['id']}/assignments",
        headers=admin_headers,
    ).json()
    suggestions = {(s["evaluator_user_id"], s["evaluator_role"]) for s in info["suggestions"]}
    assert (evaluado["id"], "auto") in suggestions
    assert (jefe["id"], "jefe") in suggestions
    assert (sub["id"], "colaborador") in suggestions
    assert (par1["id"], "par") in suggestions
    assert (par2["id"], "par") in suggestions
    assert (otro_nivel["id"], "par") not in suggestions

    # 2. Create assignments for par1 and par2
    created = client.post(
        f"/api/campaigns/{camp['id']}/targets/{target['id']}/assignments",
        headers=admin_headers,
        json={
            "assignments": [
                {"evaluator_user_id": par1["id"], "evaluator_role": "par"},
                {"evaluator_user_id": par2["id"], "evaluator_role": "par"},
            ]
        },
    )
    assert created.status_code == 201
    assert created.json()["created_count"] == 2
    a_par1, a_par2 = created.json()["assignments"]

    # 3. Public GET locks role to 'par'
    pub1 = client.get(f"/api/public/survey/{a_par1['link_hash']}")
    assert pub1.status_code == 200
    assert pub1.json()["mode"] == "assignment"
    assert pub1.json()["locked_role"] == "par"
    assert pub1.json()["allowed_roles"] == ["par"]

    # 4. Submit via assignment link forces assigned role even if payload tries 'jefe'
    sub1 = client.post(
        f"/api/public/survey/{a_par1['link_hash']}",
        json={
            "evaluator_role": "jefe",
            "answers": answers,
            "open_answers": {"areas_fuertes": "Trabajo colaborativo"},
        },
    )
    assert sub1.status_code == 201

    # 5. Re-using the same assignment link returns 409 Conflict
    assert client.get(f"/api/public/survey/{a_par1['link_hash']}").status_code == 409
    assert client.post(f"/api/public/survey/{a_par1['link_hash']}", json={"answers": answers}).status_code == 409

    # 6. Invalid role on open target link returns 400
    bad_role = client.post(
        f"/api/public/survey/{target['link_hash']}",
        json={"evaluator_role": "rol_inventado", "answers": answers},
    )
    assert bad_role.status_code == 400

    # 7. Anonymity threshold: with only 1 'par' response, evaluado viewing own report sees masked 'par'
    eval_headers = login_as(client, "eval.a@estrellaguia.mx", "Password123!")
    rep_masked = client.get(f"/api/reports/360/{camp['id']}?target_id={target['id']}", headers=eval_headers).json()
    assert rep_masked["competency_scores"][0]["role_averages"]["par"] is None
    assert rep_masked["competency_scores"][0]["external_avg"] == 4.0
    assert rep_masked["comments_grouped"]["areas_fuertes"][0]["role"] == "externo"

    # 8. After 2nd 'par' submits, 'par' average is unmasked
    sub2 = client.post(
        f"/api/public/survey/{a_par2['link_hash']}",
        json={"answers": answers, "open_answers": {"areas_fuertes": "Buena comunicación"}},
    )
    assert sub2.status_code == 201
    rep_unmasked = client.get(f"/api/reports/360/{camp['id']}?target_id={target['id']}", headers=eval_headers).json()
    assert rep_unmasked["competency_scores"][0]["role_averages"]["par"] == 4.0
