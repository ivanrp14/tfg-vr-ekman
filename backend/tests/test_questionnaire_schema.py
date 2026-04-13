import pytest
from pydantic import ValidationError

from app.schemas.session import QuestionnaireIn


def test_questionnaire_requires_responses_field():
    with pytest.raises(ValidationError):
        QuestionnaireIn.model_validate({})


def test_questionnaire_rejects_legacy_respostes_json_field():
    with pytest.raises(ValidationError):
        QuestionnaireIn.model_validate({"respostes_json": {"nivell_ansietat": 3}})


def test_questionnaire_accepts_single_responses_object():
    body = QuestionnaireIn.model_validate(
        {"responses": {"nivell_ansietat": 3, "estat_anim": "neutre"}}
    )

    assert body.responses["nivell_ansietat"] == 3
    assert body.responses["estat_anim"] == "neutre"
