from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from app.core.exceptions import AppError
from app.schemas.participant import ParticipantCreate, ParticipantInitialRegister, ParticipantUpdate
from app.services.participant_service import is_registration_pending
from app.services.session_service import parse_registration_status


def test_unity_provisional_code_format_is_accepted():
    body = ParticipantCreate(
        codi="VR-20260517123045-001",
        edat=18,
        genere="na",
        origen="web_pending",
        exp_vr="web_pending",
        exp_vr_hores=0,
    )

    assert body.codi == "VR-20260517123045-001"


def test_unity_scenario_header_code_format_is_accepted():
    body = ParticipantCreate(codi="123-erifnd-dfdfdf", edat=18)

    assert body.codi == "123-erifnd-dfdfdf"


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


def test_initial_register_defaults_to_pending_web_data():
    body = ParticipantInitialRegister(codi="VR-20260517123045-001", scenario="museum")

    assert body.genere == "na"
    assert body.origen == "web_pending"
    assert body.exp_vr == "web_pending"
    assert body.exp_vr_hores == 0


def test_pending_registration_depends_on_participant_data_not_session_status():
    pending = SimpleNamespace(
        edat=None,
        genere="na",
        pais=None,
        ciutat=None,
        ambit=None,
        estudis=None,
        exp_vr="web_pending",
        ma_dominant=None,
        correccio_visual=None,
        mareig_vr=None,
    )
    completed = SimpleNamespace(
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

    assert is_registration_pending(pending)
    assert not is_registration_pending(completed)


def test_registration_status_aliases_are_normalized():
    assert parse_registration_status(None) is None
    assert parse_registration_status("pendent") == "pending"
    assert parse_registration_status("registered") == "completed"

    with pytest.raises(AppError):
        parse_registration_status("active")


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

    initial = client.post(
        "/participants/initial-register",
        json={"codi": "VR-20260517123045-001", "scenario": "museum"},
    )
    assert initial.status_code == 401
    assert initial.json()["error"]["code"] == "BEARER_REQUIRED"
