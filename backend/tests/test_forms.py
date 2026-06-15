from datetime import datetime, timezone
from unittest.mock import AsyncMock, patch
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.core.exceptions import AppError
from app.core.security import create_access_token
from app.schemas.form import (
    ActiveFormOut,
    FormDefinitionCreate,
    FormDefinitionOut,
    FormDefinitionTranslateIn,
    FormDefinitionTranslateOut,
    FormFieldOut,
    FormOptionOut,
)
from app.services import form_translation_service


def make_valid_form(**overrides):
    payload = {
        "name": "pre_experiment_v1",
        "title": "Formulario pre-experimento",
        "version": "1",
        "is_active": True,
        "fields": [
            {
                "field": "estado_inicial",
                "label": "Estado inicial",
                "type": "word_list",
                "order": 1,
                "required": True,
                "options": [{"label": "Calmado", "value": "calmado", "order": 1}],
            },
            {
                "field": "comentario",
                "label": "Comentario",
                "type": "text",
                "order": 2,
                "required": False,
                "options": [],
            },
            {
                "field": "rango",
                "label": "Rango",
                "type": "number_pair",
                "order": 3,
                "required": True,
                "options": [
                    {"label": "Minimo", "value": "min", "order": 1},
                    {"label": "Maximo", "value": "max", "order": 2},
                ],
            },
        ],
    }
    payload.update(overrides)
    return payload


def test_form_definition_accepts_v1_field_types():
    body = FormDefinitionCreate.model_validate(make_valid_form(name=" Pre_Experiment_V1 "))

    assert body.name == "pre_experiment_v1"
    assert [field.type for field in body.fields] == ["word_list", "text", "number_pair"]


def test_form_definition_rejects_invalid_field_shapes():
    with pytest.raises(ValidationError):
        FormDefinitionCreate.model_validate(
            make_valid_form(
                fields=[
                    {
                        "field": "rango",
                        "label": "Rango",
                        "type": "number_pair",
                        "order": 1,
                        "options": [{"label": "Uno", "value": "uno", "order": 1}],
                    }
                ]
            )
        )

    with pytest.raises(ValidationError):
        FormDefinitionCreate.model_validate(
            make_valid_form(
                fields=[
                    {
                        "field": "estado",
                        "label": "Estado",
                        "type": "word_list",
                        "order": 1,
                        "options": [],
                    }
                ]
            )
        )

    with pytest.raises(ValidationError):
        FormDefinitionCreate.model_validate(
            make_valid_form(
                fields=[
                    {
                        "field": "comentario",
                        "label": "Comentario",
                        "type": "text",
                        "order": 1,
                        "options": [{"label": "No", "value": "no", "order": 1}],
                    }
                ]
            )
        )


def test_form_definition_rejects_duplicate_fields_and_orders():
    duplicate_fields = make_valid_form()
    duplicate_fields["fields"][1]["field"] = "estado_inicial"
    with pytest.raises(ValidationError):
        FormDefinitionCreate.model_validate(duplicate_fields)

    duplicate_orders = make_valid_form()
    duplicate_orders["fields"][1]["order"] = 1
    with pytest.raises(ValidationError):
        FormDefinitionCreate.model_validate(duplicate_orders)


def test_form_translation_request_normalizes_target_languages():
    body = FormDefinitionTranslateIn.model_validate(
        {"source": make_valid_form(lang="en"), "target_langs": [" ES ", "ca"]}
    )

    assert body.source.lang == "en"
    assert body.target_langs == ["es", "ca"]

    with pytest.raises(ValidationError):
        FormDefinitionTranslateIn.model_validate(
            {"source": make_valid_form(lang="en"), "target_langs": ["es", "ES"]}
        )


def test_payload_from_translation_preserves_technical_keys():
    source = FormDefinitionCreate.model_validate(
        make_valid_form(
            lang="en",
            title="Before the experiment",
            description="How do you feel right now?",
            fields=[
                {
                    "field": "initial_state",
                    "label": "Initial state",
                    "type": "select",
                    "order": 1,
                    "required": True,
                    "options": [
                        {"label": "Calm", "value": "calm", "order": 1},
                        {"label": "Nervous", "value": "nervous", "order": 2},
                    ],
                },
                {
                    "field": "effort",
                    "label": "Effort",
                    "type": "likert_1_7",
                    "order": 2,
                    "required": False,
                    "options": [],
                    "config": {"min_label": "Very little", "max_label": "A lot"},
                },
            ],
        )
    )
    translated = form_translation_service._TranslatedContent.model_validate(
        {
            "title": "Antes del experimento",
            "description": "¿Cómo te sientes ahora mismo?",
            "fields": [
                {
                    "field": "initial_state",
                    "label": "Estado inicial",
                    "options": [
                        {"value": "calm", "label": "Calmado"},
                        {"value": "nervous", "label": "Nervioso"},
                    ],
                    "config": {},
                },
                {
                    "field": "effort",
                    "label": "Esfuerzo",
                    "options": [],
                    "config": {"min_label": "Muy poco", "max_label": "Mucho"},
                },
            ],
        }
    )

    payload = form_translation_service._payload_from_translation(
        source=source,
        target_lang="es",
        translated=translated,
    )

    assert payload.name == source.name
    assert payload.version == source.version
    assert payload.lang == "es"
    assert payload.fields[0].field == "initial_state"
    assert payload.fields[0].options[0].value == "calm"
    assert payload.fields[0].options[0].label == "Calmado"
    assert payload.fields[1].config == {"min_label": "Muy poco", "max_label": "Mucho"}


def test_translation_map_preserves_source_structure():
    source = FormDefinitionCreate.model_validate(
        make_valid_form(
            lang="en",
            title="Before the experiment",
            description="How do you feel right now?",
            fields=[
                {
                    "field": "initial_state",
                    "label": "Initial state",
                    "type": "select",
                    "order": 1,
                    "required": True,
                    "options": [
                        {"label": "Calm", "value": "calm", "order": 1},
                        {"label": "Nervous", "value": "nervous", "order": 2},
                    ],
                },
                {
                    "field": "effort",
                    "label": "Effort",
                    "type": "likert_1_7",
                    "order": 2,
                    "required": False,
                    "options": [],
                    "config": {"min_label": "Very little", "max_label": "A lot"},
                },
            ],
        )
    )
    text_map = form_translation_service._TranslationMap.model_validate(
        {
            "translations": {
                "title": "Antes del experimento",
                "description": "Como te sientes ahora mismo?",
                "fields.initial_state.label": "Estado inicial",
                "fields.initial_state.options.calm.label": "Calmado",
                "fields.initial_state.options.nervous.label": "Nervioso",
                "fields.effort.label": "Esfuerzo",
                "fields.effort.config.min_label": "Muy poco",
                "fields.effort.config.max_label": "Mucho",
            }
        }
    )

    translated = form_translation_service._translated_content_from_map(source, text_map)
    payload = form_translation_service._payload_from_translation(
        source=source,
        target_lang="es",
        translated=translated,
    )

    assert payload.title == "Antes del experimento"
    assert payload.description == "Como te sientes ahora mismo?"
    assert payload.fields[0].field == "initial_state"
    assert payload.fields[0].options[0].value == "calm"
    assert payload.fields[0].options[0].label == "Calmado"
    assert payload.fields[1].config == {"min_label": "Muy poco", "max_label": "Mucho"}


def test_get_form_by_name_requires_unity_token(client):
    r = client.get("/forms/by-name/pre_experiment_v1")
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "UNITY_TOKEN_INVALID"


def test_get_form_by_name_route_returns_active_form(client):
    form_id = uuid4()
    response = ActiveFormOut(
        definition_id=form_id,
        name="pre_experiment_v1",
        title="Formulario pre-experimento",
        version="1",
        lang="es",
        fields=[
            FormFieldOut(
                field="estado",
                label="Estado",
                type="word_list",
                order=1,
                required=True,
                options=[FormOptionOut(label="Calmado", value="calmado", order=1)],
            )
        ],
    )

    with patch(
        "app.api.routes.forms.form_service.get_active_form_by_name",
        new=AsyncMock(return_value=response),
    ):
        r = client.get(
            "/forms/by-name/pre_experiment_v1",
            headers={"X-Unity-Token": "dev-unity-token"},
        )

    assert r.status_code == 200
    assert r.json()["definition_id"] == str(form_id)
    assert r.json()["fields"][0]["type"] == "word_list"


def test_get_form_by_name_route_returns_404_for_inactive_form(client):
    with patch(
        "app.api.routes.forms.form_service.get_active_form_by_name",
        new=AsyncMock(
            side_effect=AppError(
                "ACTIVE_FORM_NOT_FOUND",
                "No active form for this name",
                status_code=404,
            )
        ),
    ):
        r = client.get(
            "/forms/by-name/pre_experiment_v1",
            headers={"X-Unity-Token": "dev-unity-token"},
        )

    assert r.status_code == 404
    assert r.json()["error"]["code"] == "ACTIVE_FORM_NOT_FOUND"


def test_get_forms_by_moment_requires_unity_token(client):
    r = client.get("/forms/by-moment/before_experiment")
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "UNITY_TOKEN_INVALID"


def test_get_forms_by_moment_route_returns_active_forms(client):
    form_id = uuid4()
    response = [
        ActiveFormOut(
            definition_id=form_id,
            name="pre_experiment_v1",
            title="Formulario pre-experimento",
            version="1",
            lang="es",
            moment="before_experiment",
            fields=[
                FormFieldOut(
                    field="estado",
                    label="Estado",
                    type="word_list",
                    order=1,
                    required=True,
                    options=[FormOptionOut(label="Calmado", value="calmado", order=1)],
                )
            ],
        )
    ]

    with patch(
        "app.api.routes.forms.form_service.list_active_forms_by_moment",
        new=AsyncMock(return_value=response),
    ) as service_mock:
        r = client.get(
            "/forms/by-moment/before_experiment?lang=es",
            headers={"X-Unity-Token": "dev-unity-token"},
        )

    assert r.status_code == 200
    assert r.json()[0]["definition_id"] == str(form_id)
    assert r.json()[0]["moment"] == "before_experiment"
    service_mock.assert_awaited_once()


def test_translate_form_route_requires_dashboard_auth(client):
    r = client.post("/forms/translate", json={"source": make_valid_form(lang="en")})

    assert r.status_code == 401
    assert r.json()["error"]["code"] == "BEARER_REQUIRED"


def test_translate_form_route_returns_saved_translations(client):
    response = FormDefinitionTranslateOut(
        source_lang="en",
        target_langs=["es"],
        model="test-model",
        items=[
            FormDefinitionOut(
                id=uuid4(),
                name="pre_experiment_v1",
                title="Formulario previo",
                version="1",
                lang="es",
                description=None,
                moment=None,
                is_active=True,
                fields=[
                    FormFieldOut(
                        field="estado",
                        label="Estado",
                        type="select",
                        order=1,
                        required=True,
                        options=[FormOptionOut(label="Calmado", value="calmado", order=1)],
                    )
                ],
                created_at=datetime.now(timezone.utc),
                updated_at=datetime.now(timezone.utc),
            )
        ],
    )

    with patch(
        "app.api.routes.forms.form_translation_service.translate_and_save_form_definition",
        new=AsyncMock(return_value=response),
    ):
        r = client.post(
            "/forms/translate",
            json={"source": make_valid_form(lang="en"), "target_langs": ["es"]},
            headers={"Authorization": f"Bearer {create_access_token('admin')}"},
        )

    assert r.status_code == 200
    assert r.json()["model"] == "test-model"
    assert r.json()["items"][0]["lang"] == "es"
