from unittest.mock import patch

def test_login_rejects_without_hash(client):
    with patch("app.api.routes.auth.get_settings") as m:
        s = m.return_value
        s.dashboard_password_hash = ""
        s.dashboard_user = "admin"
        r = client.post("/auth/login", json={"username": "admin", "password": "x"})
        assert r.status_code == 503
        body = r.json()
        assert "error" in body
        assert body["error"]["code"] == "DASHBOARD_NOT_CONFIGURED"


def test_participants_list_requires_jwt(client):
    r = client.get("/participants")
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "BEARER_REQUIRED"


def test_unity_participant_requires_token(client):
    r = client.post("/participants", json={"code": "X1"})
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "UNITY_TOKEN_INVALID"


def test_validation_error_shape(client):
    r = client.post("/auth/login", json={})
    assert r.status_code == 422
    body = r.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"
