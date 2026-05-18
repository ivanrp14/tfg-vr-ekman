import pytest
from pydantic import ValidationError

from app.schemas.questionnaire import QuestionnaireDefinitionCreate
from app.schemas.session import QuestionnaireIn


def test_questionnaire_requires_responses_field():
    with pytest.raises(ValidationError):
        QuestionnaireIn.model_validate({})


def test_questionnaire_rejects_legacy_respostes_json_field():
    with pytest.raises(ValidationError):
        QuestionnaireIn.model_validate({"respostes_json": {"estat_anim": "calmat"}})


def test_questionnaire_accepts_single_responses_object():
    body = QuestionnaireIn.model_validate({"responses": {"estat_anim": "neutre", "comentari": "ok"}})

    assert body.responses["estat_anim"] == "neutre"
    assert body.responses["comentari"] == "ok"


def test_questionnaire_accepts_dynamic_answers_array():
    body = QuestionnaireIn.model_validate(
        {
            "responses": {
                "activacio": 3,
                "answers": [
                    {
                        "question_id": "arousal",
                        "key": "activacio",
                        "field": "activacio",
                        "value": "3",
                        "numeric_value": 3,
                        "temps_reaccio_ms": 1200,
                        "ordre": 1,
                    }
                ],
            }
        }
    )

    assert body.responses["answers"][0]["question_id"] == "arousal"
    assert body.responses["answers"][0]["numeric_value"] == 3


def test_dynamic_questionnaire_definition_validates_unique_questions():
    payload = {
        "questionnaire_id": "baseline-vr",
        "title": "Cuestionario inicial VR",
        "version": "1",
        "scenario": "Museu",
        "mode": "VR",
        "is_active": True,
        "questions": [
            {
                "id": "arousal",
                "field": "activacio",
                "title": "Nivel de activacion",
                "ordre": 1,
                "options": [{"label": "1", "value": "1", "numeric_value": 1, "ordre": 1}],
            },
            {
                "id": "arousal",
                "field": "valencia",
                "title": "Valencia emocional",
                "ordre": 2,
                "options": [{"label": "1", "value": "1", "numeric_value": 1, "ordre": 1}],
            },
        ],
    }

    with pytest.raises(ValidationError):
        QuestionnaireDefinitionCreate.model_validate(payload)


def test_dynamic_questionnaire_definition_normalizes_scope():
    body = QuestionnaireDefinitionCreate.model_validate(
        {
            "questionnaire_id": "baseline-vr",
            "title": "Cuestionario inicial VR",
            "version": "1",
            "scenario": " Museu ",
            "mode": " VR ",
            "is_active": True,
            "questions": [
                {
                    "id": "arousal",
                    "field": "activacio",
                    "title": "Nivel de activacion",
                    "ordre": 1,
                    "options": [{"label": "1", "value": "1", "numeric_value": 1, "ordre": 1}],
                }
            ],
        }
    )

    assert body.scenario == "museu"
    assert body.mode == "vr"
