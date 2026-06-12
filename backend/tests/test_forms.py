from unittest.mock import AsyncMock, patch
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.core.exceptions import AppError
from app.schemas.form import ActiveFormOut, FormDefinitionCreate, FormFieldOut, FormOptionOut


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
                "ordre": 1,
                "required": True,
                "options": [{"label": "Calmado", "value": "calmado", "ordre": 1}],
            },
            {
                "field": "comentario",
                "label": "Comentario",
                "type": "text",
                "ordre": 2,
                "required": False,
                "options": [],
            },
            {
                "field": "rango",
                "label": "Rango",
                "type": "number_pair",
                "ordre": 3,
                "required": True,
                "options": [
                    {"label": "Minimo", "value": "min", "ordre": 1},
                    {"label": "Maximo", "value": "max", "ordre": 2},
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
                        "ordre": 1,
                        "options": [{"label": "Uno", "value": "uno", "ordre": 1}],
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
                        "ordre": 1,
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
                        "ordre": 1,
                        "options": [{"label": "No", "value": "no", "ordre": 1}],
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
    duplicate_orders["fields"][1]["ordre"] = 1
    with pytest.raises(ValidationError):
        FormDefinitionCreate.model_validate(duplicate_orders)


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
        fields=[
            FormFieldOut(
                field="estado",
                label="Estado",
                type="word_list",
                ordre=1,
                required=True,
                options=[FormOptionOut(label="Calmado", value="calmado", ordre=1)],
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
