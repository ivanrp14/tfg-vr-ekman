import pytest
from pydantic import ValidationError

from app.schemas.participant import ParticipantCreate, ParticipantUpdate
from app.services.participant_service import _next_web_code_number, is_registration_pending


def test_unity_provisional_code_format_is_accepted():
    body = ParticipantCreate(
        codi="VR-20260517123045-001",
        edat=18,
        genere="na",
        origen="unity",
        exp_vr="cap",
        exp_vr_hores=0,
    )

    assert body.codi == "VR-20260517123045-001"


def test_unity_scenario_header_code_format_is_accepted():
    body = ParticipantCreate(codi="123-erifnd-dfdfdf", edat=18)

    assert body.codi == "123-erifnd-dfdfdf"


def test_web_code_counter_uses_global_sequence():
    assert _next_web_code_number(["123-0", "213-7", "VR-20260517123045-001"]) == 8


def test_pending_registration_depends_on_participant_profile_data():
    class Participant:
        edat = None
        genere = "pendent"
        pais = None
        ciutat = None
        ambit = None
        estudis = None
        exp_vr = "web_pending"
        ma_dominant = None
        correccio_visual = None
        mareig_vr = None

    assert is_registration_pending(Participant())


def test_participant_update_allows_real_data_payload():
    body = ParticipantUpdate(
        codi="P001",
        edat=25,
        genere="dona",
        pais="espanya",
        ciutat="barcelona",
        ambit="estudiant_grau",
        estudis="grau",
        exp_vr="una_mica",
        ma_dominant="dreta",
        correccio_visual="ulleres",
        mareig_vr="mai",
    )

    assert body.model_dump(exclude_unset=True) == {
        "codi": "P001",
        "edat": 25,
        "genere": "dona",
        "pais": "espanya",
        "ciutat": "barcelona",
        "ambit": "estudiant_grau",
        "estudis": "grau",
        "exp_vr": "una_mica",
        "ma_dominant": "dreta",
        "correccio_visual": "ulleres",
        "mareig_vr": "mai",
    }


def test_participant_profile_rejects_free_text_choices():
    with pytest.raises(ValidationError):
        ParticipantUpdate(codi="P001", genere="text lliure")


def test_participants_lookup_and_patch_require_jwt(client):
    by_code = client.get("/participants/by-code/VR-20260517123045-001")
    assert by_code.status_code == 401
    assert by_code.json()["error"]["code"] == "BEARER_REQUIRED"

    patch = client.patch(
        "/participants/00000000-0000-0000-0000-000000000000",
        json={"codi": "P001"},
    )
    assert patch.status_code == 401
    assert patch.json()["error"]["code"] == "BEARER_REQUIRED"

    web_create = client.post("/participants/web", json={})
    assert web_create.status_code == 401
    assert web_create.json()["error"]["code"] == "BEARER_REQUIRED"
