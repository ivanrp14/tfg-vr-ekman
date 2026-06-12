from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from app.models.enums import ScenarioEnum
from app.schemas.session import FormResponseIn
from app.services import form_response_service


@pytest.mark.asyncio
async def test_save_form_response_preserves_form_metadata(monkeypatch):
    session_id = uuid4()
    session = SimpleNamespace(id=session_id, escenari=ScenarioEnum.museu, participant_id=uuid4())
    saved = SimpleNamespace(
        id=uuid4(),
        session_id=session_id,
        respostes_json={
            "_form": {
                "definition_id": str(uuid4()),
                "name": "pre_experiment_v1",
                "title": "Formulari previ",
                "version": "1",
            },
            "answers": [],
        },
        creat_a=datetime.now(timezone.utc),
    )

    monkeypatch.setattr(
        form_response_service.session_repository,
        "get_by_id",
        AsyncMock(return_value=session),
    )
    monkeypatch.setattr(
        form_response_service.form_response_repository,
        "list_by_session",
        AsyncMock(return_value=[]),
    )
    monkeypatch.setattr(
        form_response_service.form_response_repository,
        "create",
        AsyncMock(return_value=saved),
    )

    out = await form_response_service.save_form_response(
        AsyncMock(),
        session_id,
        FormResponseIn.model_validate({"responses": saved.respostes_json}),
    )

    assert out.responses["_form"]["name"] == "pre_experiment_v1"


@pytest.mark.asyncio
async def test_save_form_response_rejects_duplicate_instrument(monkeypatch):
    session_id = uuid4()
    session = SimpleNamespace(id=session_id, escenari=ScenarioEnum.museu, participant_id=uuid4())
    existing_responses = {
        "_form": {"name": "pre_experiment_v1", "version": "1"},
        "answers": [],
    }
    existing = SimpleNamespace(respostes_json=existing_responses)

    monkeypatch.setattr(
        form_response_service.session_repository,
        "get_by_id",
        AsyncMock(return_value=session),
    )
    monkeypatch.setattr(
        form_response_service.form_response_repository,
        "list_by_session",
        AsyncMock(return_value=[existing]),
    )

    from app.core.exceptions import AppError

    with pytest.raises(AppError) as exc_info:
        await form_response_service.save_form_response(
            AsyncMock(),
            session_id,
            FormResponseIn.model_validate({"responses": existing_responses}),
        )
    assert exc_info.value.code == "FORM_RESPONSE_EXISTS"
