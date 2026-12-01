from datetime import date, timedelta
from types import SimpleNamespace

from app.core.campaign_policy import is_campaign_open, closing_has_occurred


def test_inclusive_fecha_fin_policy():
    today = date(2026, 7, 15)

    # Open on exact fecha_fin (inclusive)
    c_today = SimpleNamespace(is_active=True, fecha_fin=today)
    assert is_campaign_open(c_today, today=today) is True
    assert closing_has_occurred(c_today, today=today) is False

    # Closed the day after fecha_fin
    c_past = SimpleNamespace(is_active=True, fecha_fin=today - timedelta(days=1))
    assert is_campaign_open(c_past, today=today) is False
    assert closing_has_occurred(c_past, today=today) is True

    # Open when fecha_fin is None and is_active is True
    c_no_end = SimpleNamespace(is_active=True, fecha_fin=None)
    assert is_campaign_open(c_no_end, today=today) is True

    # Closed when is_active is False
    c_inactive = SimpleNamespace(is_active=False, fecha_fin=today + timedelta(days=10))
    assert is_campaign_open(c_inactive, today=today) is False

    # Closed when target is inactive even if campaign is active
    target_inactive = SimpleNamespace(is_active=False)
    assert is_campaign_open(c_today, target=target_inactive, today=today) is False


def test_public_survey_rejects_expired_and_inactive_campaigns(client, admin_headers):
    templates = client.get("/api/templates", headers=admin_headers).json()
    clima_id = next(t["id"] for t in templates if t["category"] == "CLIMA_LABORAL")

    yesterday = (date.today() - timedelta(days=1)).isoformat()
    c_exp = client.post(
        "/api/campaigns",
        headers=admin_headers,
        json={"template_id": clima_id, "title": "Clima Expirado", "fecha_fin": yesterday},
    ).json()

    assert c_exp["accepting_responses"] is False
    assert c_exp["closing_has_occurred"] is True

    # GET and POST public must return 404 for expired campaign
    assert client.get(f"/api/public/survey/{c_exp['link_hash']}").status_code == 404
    assert (
        client.post(
            f"/api/public/survey/{c_exp['link_hash']}",
            json={"respondent_area": "Administración", "answers": {}, "open_answers": {}},
        ).status_code
        == 404
    )

    # Active campaign with today's fecha_fin is open
    today_iso = date.today().isoformat()
    c_open = client.post(
        "/api/campaigns",
        headers=admin_headers,
        json={"template_id": clima_id, "title": "Clima Hoy", "fecha_fin": today_iso},
    ).json()
    assert c_open["accepting_responses"] is True
    assert client.get(f"/api/public/survey/{c_open['link_hash']}").status_code == 200

    # Deactivating closes it immediately
    client.patch(
        f"/api/campaigns/{c_open['id']}",
        headers=admin_headers,
        json={"is_active": False},
    )
    assert client.get(f"/api/public/survey/{c_open['link_hash']}").status_code == 404
