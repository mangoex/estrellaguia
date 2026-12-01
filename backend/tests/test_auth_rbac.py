from tests.conftest import login_as


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert isinstance(data["ai_enabled"], bool)


def test_admin_login_and_me(client):
    res = client.post(
        "/api/auth/login",
        json={"email": "admin@estrellaguia.mx", "password": "EstrellaGuia2026!"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["role"] == "admin"
    assert body["user"]["email"] == "admin@estrellaguia.mx"

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {body['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == "admin@estrellaguia.mx"


def test_login_invalid_password(client):
    res = client.post(
        "/api/auth/login",
        json={"email": "admin@estrellaguia.mx", "password": "wrong-password"},
    )
    assert res.status_code == 401


def test_organization_get_and_update(client, admin_headers):
    res = client.get("/api/organization")
    assert res.status_code == 200
    org = res.json()
    assert org["name"] == "Estrella Guía I.A.P."
    assert org["primary_color"] == "#008B6B"
    assert org["accent_color"] == "#C7E678"
    assert "Administración" in org["areas"]
    assert "AFYCC" in org["areas"]

    upd = client.put(
        "/api/organization",
        headers=admin_headers,
        json={"name": "Estrella Guía I.A.P. Updated", "primary_color": "#006B52"},
    )
    assert upd.status_code == 200
    assert upd.json()["name"] == "Estrella Guía I.A.P. Updated"
    assert upd.json()["primary_color"] == "#006B52"


def test_users_crud_and_my_team_hierarchy(client, admin_headers):
    # Create manager (evaluador)
    r_mgr = client.post(
        "/api/users",
        headers=admin_headers,
        json={
            "name": "Laura Líder",
            "email": "laura@estrellaguia.mx",
            "password": "Password123!",
            "role": "evaluador",
            "area": "Vinculación",
            "position": "Coordinadora",
        },
    )
    assert r_mgr.status_code == 201
    mgr = r_mgr.json()

    # Create subordinate
    r_sub = client.post(
        "/api/users",
        headers=admin_headers,
        json={
            "name": "Carlos Colaborador",
            "email": "carlos@estrellaguia.mx",
            "password": "Password123!",
            "role": "evaluador",
            "area": "Vinculación",
            "position": "Especialista",
            "manager_id": mgr["id"],
        },
    )
    assert r_sub.status_code == 201
    sub = r_sub.json()

    # Create unrelated user
    r_other = client.post(
        "/api/users",
        headers=admin_headers,
        json={
            "name": "Sofía Otra",
            "email": "sofia@estrellaguia.mx",
            "password": "Password123!",
            "role": "evaluador",
            "area": "Recaudación",
            "position": "Analista",
        },
    )
    assert r_other.status_code == 201
    other = r_other.json()

    # Evaluador cannot list /api/users or create users
    mgr_headers = login_as(client, "laura@estrellaguia.mx", "Password123!")
    assert client.get("/api/users", headers=mgr_headers).status_code == 403
    assert client.put("/api/organization", headers=mgr_headers, json={"name": "Hack"}).status_code == 403

    # Evaluador my-team returns [self, subordinate] only
    team = client.get("/api/users/my-team", headers=mgr_headers)
    assert team.status_code == 200
    team_ids = {u["id"] for u in team.json()}
    assert team_ids == {mgr["id"], sub["id"]}
    assert other["id"] not in team_ids

    # Admin cannot delete self
    me = client.get("/api/auth/me", headers=admin_headers).json()
    del_self = client.delete(f"/api/users/{me['id']}", headers=admin_headers)
    assert del_self.status_code == 400

    # Admin can update and delete other user
    upd = client.put(
        f"/api/users/{other['id']}",
        headers=admin_headers,
        json={"position": "Senior Analista"},
    )
    assert upd.status_code == 200
    assert upd.json()["position"] == "Senior Analista"

    dele = client.delete(f"/api/users/{other['id']}", headers=admin_headers)
    assert dele.status_code == 200
    assert dele.json() == {"deleted": True}
