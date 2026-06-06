from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from app.models.enums import ScenarioEnum
from app.schemas.session import QuestionnaireIn
from app.services import questionnaire_service


@pytest.mark.asyncio
async def test_save_questionnaire_preserves_form_metadata_without_questionnaire_injection(monkeypatch):
    session_id = uuid4()
    session = SimpleNamespace(id=session_id, escenari=ScenarioEnum.museu, participant_id=uuid4())
    saved = SimpleNamespace(
        id=uuid4(),
        session_id=session_id,
        respostes_json={
            "_form": {
                "definition_id": str(uuid4()),
                "name": "pre_registration",
                "title": "Formulario previo",
                "version": "1",
            },
            "answers": [],
        },
        creat_a=datetime.now(timezone.utc),
    )

    get_active = AsyncMock()
    monkeypatch.setattr(questionnaire_service.session_repository, "get_by_id", AsyncMock(return_value=session))
    monkeypatch.setattr(questionnaire_service.questionari_repository, "get_by_session", AsyncMock(return_value=None))
    monkeypatch.setattr(questionnaire_service.questionari_repository, "create", AsyncMock(return_value=saved))
    monkeypatch.setattr(questionnaire_service.questionnaire_definition_repository, "get_active", get_active)

    out = await questionnaire_service.save_questionnaire(
        AsyncMock(),
        session_id,
        QuestionnaireIn.model_validate({"responses": saved.respostes_json}),
    )

    assert out.responses["_form"]["name"] == "pre_registration"
    assert "_questionnaire" not in out.responses
    get_active.assert_not_called()
