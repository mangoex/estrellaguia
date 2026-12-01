from datetime import date, timedelta


def _create_clima_campaign(client, admin_headers, title="Clima 2026"):
    templates = client.get("/api/templates", headers=admin_headers).json()
    clima = next(t for t in templates if t["category"] == "CLIMA_LABORAL")
    c = client.post(
        "/api/campaigns",
        headers=admin_headers,
        json={
            "template_id": clima["id"],
            "title": title,
            "fecha_fin": (date.today() + timedelta(days=30)).isoformat(),
        },
    ).json()
    return c, clima


def test_clima_scoring_and_report(client, admin_headers):
    camp, tpl = _create_clima_campaign(client, admin_headers, "Clima 2026")
    likert_qs = [q for q in tpl["questions"] if q["type"] == "likert_4"]

    # Submit 3 favorable responses for Administración, 1 mixed/low for Vinculación
    for idx in range(3):
        ans = {q["id"]: 4 if q["dimension"] != "Comunicación" else 2 for q in likert_qs}
        ans["c_te_area"] = "Vinculación"
        ans["c_com_area"] = "Administración"
        ans["c_ve_innov"] = "Sí"
        ans["c_clima_satisfaccion"] = "Muy satisfecho"
        r = client.post(
            f"/api/public/survey/{camp['link_hash']}",
            json={
                "respondent_area": "Administración",
                "respondent_position": "Analista",
                "answers": ans,
                "open_answers": {
                    "c_cap_open": f"Curso de Excel {idx}",
                    "c_generales_rec": "Mejorar comunicación entre áreas",
                },
            },
        )
        assert r.status_code == 201

    # 1 low response in Vinculación (triggers small sample n < 3)
    ans_low = {q["id"]: 1 for q in likert_qs}
    ans_low["c_clima_satisfaccion"] = "Insatisfecho"
    r_low = client.post(
        f"/api/public/survey/{camp['link_hash']}",
        json={
            "respondent_area": "Vinculación",
            "respondent_position": "Coordinador",
            "answers": ans_low,
            "open_answers": {"c_generales_rec": "Más capacitación"},
        },
    )
    assert r_low.status_code == 201

    rep = client.get(f"/api/reports/clima/{camp['id']}", headers=admin_headers)
    assert rep.status_code == 200
    data = rep.json()

    assert data["total_responses"] == 4
    assert data["alert_threshold"] == 80.0
    assert 0 <= data["global_score_pct"] <= 100
    assert len(data["indicator_averages"]) == 8

    # Comunicación should be 0% -> in indicator_alerts
    alert_dims = {a["dimension"] for a in data["indicator_alerts"]}
    assert "Comunicación" in alert_dims

    # Heatmap should have Administración and Vinculación
    areas_in_heatmap = {row["area"] for row in data["area_indicator_heatmap"]}
    assert areas_in_heatmap == {"Administración", "Vinculación"}
    vinc_row = next(r for r in data["area_indicator_heatmap"] if r["area"] == "Vinculación")
    assert vinc_row["small_sample"] is True
    assert vinc_row["count"] == 1

    # Area mentions and satisfaction distribution
    assert len(data["area_mentions"]) >= 1
    assert data["satisfaction_distribution"].get("Muy satisfecho") == 3
    assert data["satisfaction_distribution"].get("Insatisfecho") == 1
    assert len(data["open_answers"]) >= 4

    # Historical comparison with a second campaign
    camp2, _ = _create_clima_campaign(client, admin_headers, "Clima 2025")
    ans_old = {q["id"]: 4 for q in likert_qs}
    client.post(
        f"/api/public/survey/{camp2['link_hash']}",
        json={"respondent_area": "Administración", "answers": ans_old, "open_answers": {}},
    )
    rep_cmp = client.get(
        f"/api/reports/clima/{camp['id']}?compare_campaign_id={camp2['id']}",
        headers=admin_headers,
    )
    assert rep_cmp.status_code == 200
    assert rep_cmp.json()["comparison"] is not None
    assert rep_cmp.json()["comparison"]["campaign"]["id"] == camp2["id"]
