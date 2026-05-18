from app.models.enums import ScenarioEnum
from app.utils.scenario import parse_scenario, scenario_to_api_slug


def test_ui_scenario_is_accepted_and_returned_as_api_slug():
    assert parse_scenario("UI") == ScenarioEnum.ui
    assert parse_scenario("sense_vr") == ScenarioEnum.ui
    assert scenario_to_api_slug(ScenarioEnum.ui) == "ui"
