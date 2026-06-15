import pytest
from pydantic import ValidationError

from app.schemas.participant import ParticipantCreate, ParticipantUpdate
from app.services.participant_service import _next_web_code_number, is_registration_pending


def test_unity_provisional_code_format_is_accepted():
    body = ParticipantCreate(
        code="VR-20260517123045-001",
        age=18,
        gender="na",
        origin="unity",
        exp_vr="none",
        vr_hours=0,
    )

    assert body.code == "VR-20260517123045-001"


def test_unity_scenario_header_code_format_is_accepted():
    body = ParticipantCreate(code="123-erifnd-dfdfdf", age=18)

    assert body.code == "123-erifnd-dfdfdf"


def test_web_code_counter_uses_global_sequence():
    assert _next_web_code_number(["123-0", "213-7", "VR-20260517123045-001"]) == 8


def test_pending_registration_depends_on_participant_profile_data():
    class Participant:
        age = None
        gender = "pending"
        country = None
        city = None
        area = None
        education = None
        exp_vr = "web_pending"
        dominant_hand = None
        visual_correction = None
        vr_sickness = None

    assert is_registration_pending(Participant())


def test_participant_update_allows_real_data_payload():
    body = ParticipantUpdate(
        code="P001",
        age=25,
        gender="woman",
        country="spain",
        city="barcelona",
        area="bachelor_student",
        education="degree",
        exp_vr="some",
        dominant_hand="right",
        visual_correction="glasses",
        vr_sickness="never",
    )

    assert body.model_dump(exclude_unset=True) == {
        "code": "P001",
        "age": 25,
        "gender": "woman",
        "country": "spain",
        "city": "barcelona",
        "area": "bachelor_student",
        "education": "degree",
        "exp_vr": "some",
        "dominant_hand": "right",
        "visual_correction": "glasses",
        "vr_sickness": "never",
    }


def test_participant_profile_rejects_free_text_choices():
    with pytest.raises(ValidationError):
        ParticipantUpdate(code="P001", gender="text lliure")


def test_participants_lookup_and_patch_require_jwt(client):
    by_code = client.get("/participants/by-code/VR-20260517123045-001")
    assert by_code.status_code == 401
    assert by_code.json()["error"]["code"] == "BEARER_REQUIRED"

    patch = client.patch(
        "/participants/00000000-0000-0000-0000-000000000000",
        json={"code": "P001"},
    )
    assert patch.status_code == 401
    assert patch.json()["error"]["code"] == "BEARER_REQUIRED"

    web_create = client.post("/participants/web", json={})
    assert web_create.status_code == 401
    assert web_create.json()["error"]["code"] == "BEARER_REQUIRED"
