from unittest.mock import AsyncMock, patch

from app.schemas.scenario_order import ScenarioOrderHeaderOut
from app.services.scenario_order_service import choose_balanced_header, order_for_header


def test_balanced_header_defaults_to_123_without_counts():
    assert choose_balanced_header({}) == "123"
    assert order_for_header("123") == ["museum", "tension", "relaxed"]


def test_balanced_header_uses_least_used_with_lexicographic_tie_break():
    counts = {"123": 4, "132": 1, "213": 1, "231": 2, "312": 3, "321": 5}

    assert choose_balanced_header(counts) == "132"


def test_scenario_order_header_requires_unity_token(client):
    r = client.get("/scenario-orders/header")

    assert r.status_code == 401
    assert r.json()["error"]["code"] == "UNITY_TOKEN_INVALID"


def test_scenario_order_header_route_returns_header(client):
    response = ScenarioOrderHeaderOut(
        header="123",
        order=["museum", "tension", "relaxed"],
        mapping={"1": "museum", "2": "tension", "3": "relaxed"},
    )

    with patch(
        "app.api.routes.scenario_orders.scenario_order_service.get_scenario_order_header",
        new=AsyncMock(return_value=response),
    ):
        r = client.get("/scenario-orders/header", headers={"X-Unity-Token": "dev-unity-token"})

    assert r.status_code == 200
    assert r.json() == {
        "header": "123",
        "order": ["museum", "tension", "relaxed"],
        "mapping": {"1": "museum", "2": "tension", "3": "relaxed"},
    }
