from datetime import date, timedelta
from tests.conftest import login_as


def test_rbac_report_isolation_clima_and_360(client, admin_headers):
    # Create Manager (Vinculación), Subordinate (Vinculación), and Other User (Recaudación)
    mgr = client.post(
        "/api/users",
        headers=admin_headers,
        json={
            "name": "Jefe Vinculación",
            "email": "jefe.vinc@estrellaguia.mx",
            "password": "Password123!",
            "role": "evaluador",
            "area": "Vinculación",
            "position": "Jefe",
        },
    ).json()

    sub = client.post(
        "/api/users",
        headers=admin_headers,
        json={
            "name": "Sub Vinculación",
            "email": "sub.vinc@estrellaguia.mx",
            "password": "Password123!",
            "role": "evaluador",
            "area": "Vinculación",
            "position": "Analista",
            "manager_id": mgr["id"],
        },
    ).json()

    other = client.post(
        "/api/users",
        headers=admin_headers,
        json={
            "name": "Otro Recaudación",
            "email": "otro.rec@estrellaguia.mx",
            "password": "Password123!",
            "role": "evaluador",
            "area": "Recaudación",
            "position": "Especialista",
        },
    ).json()

    templates = client.get("/api/templates", headers=admin_headers).json()
    clima_tpl = next(t for t in templates if t["category"] == "CLIMA_LABORAL")
    eval360_tpl = next(t for t in templates if t["category"] == "EVAL_360")

    # 1. Clima campaign with responses in Vinculación and Recaudación
    c_clima = client.post(
        "/api/campaigns",
        headers=admin_headers,
        json={
            "template_id": clima_tpl["id"],
            "title": "Clima RBAC",
            "fecha_fin": (date.today() + timedelta(days=10)).isoformat(),
        },
    ).json()
    likert_qs = [q for q in clima_tpl["questions"] if q["type"] == "likert_4"]
    ans = {q["id"]: 4 for q in likert_qs}

    client.post(
        f"/api/public/survey/{c_clima['link_hash']}",
        json={"respondent_area": "Vinculación", "answers": ans, "open_answers": {}},
    )
    client.post(
        f"/api/public/survey/{c_clima['link_hash']}",
        json={"respondent_area": "Recaudación", "answers": ans, "open_answers": {}},
    )

    mgr_headers = login_as(client, "jefe.vinc@estrellaguia.mx", "Password123!")

    # Evaluador requesting Clima without area filter gets ONLY their own area
    r_own = client.get(f"/api/reports/clima/{c_clima['id']}", headers=mgr_headers)
    assert r_own.status_code == 200
    assert r_own.json()["total_responses"] == 1
    assert [row["area"] for row in r_own.json()["area_indicator_heatmap"]] == ["Vinculación"]

    # Evaluador requesting another area explicitly -> 403
    r_forbid = client.get(
        f"/api/reports/clima/{c_clima['id']}?area=Recaudación",
        headers=mgr_headers,
    )
    assert r_forbid.status_code == 403

    # 2. 360 campaign with targets for mgr, sub, other
    c_360 = client.post(
        "/api/campaigns",
        headers=admin_headers,
        json={
            "template_id": eval360_tpl["id"],
            "title": "360 RBAC",
            "fecha_fin": (date.today() + timedelta(days=10)).isoformat(),
            "evaluated_user_ids": [mgr["id"], sub["id"], other["id"]],
        },
    ).json()

    targets_by_uid = {t["evaluated_user_id"]: t for t in c_360["targets"]}

    # Campaigns list for evaluador filters targets to [mgr, sub] only
    camps_mgr = client.get("/api/campaigns", headers=mgr_headers).json()
    c360_mgr = next(c for c in camps_mgr if c["id"] == c_360["id"])
    visible_uids = {t["evaluated_user_id"] for t in c360_mgr["targets"]}
    assert visible_uids == {mgr["id"], sub["id"]}
    assert other["id"] not in visible_uids

    # Evaluador can view self and subordinate reports, NOT other user's report
    assert (
        client.get(
            f"/api/reports/360/{c_360['id']}?target_id={targets_by_uid[mgr['id']]['id']}",
            headers=mgr_headers,
        ).status_code
        == 200
    )
    assert (
        client.get(
            f"/api/reports/360/{c_360['id']}?target_id={targets_by_uid[sub['id']]['id']}",
            headers=mgr_headers,
        ).status_code
        == 200
    )
    assert (
        client.get(
            f"/api/reports/360/{c_360['id']}?target_id={targets_by_uid[other['id']]['id']}",
            headers=mgr_headers,
        ).status_code
        == 403
    )
