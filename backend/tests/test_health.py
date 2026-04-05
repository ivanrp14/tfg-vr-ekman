def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_health_db_mocked(client_mock_db):
    r = client_mock_db.get("/health/db")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "database": "reachable"}


def test_openapi(client):
    r = client.get("/openapi.json")
    assert r.status_code == 200
    assert "paths" in r.json()
