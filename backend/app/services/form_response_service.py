from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.repositories import form_response_repository, session_repository
from app.schemas.session import FormResponseIn, FormResponseOut


def _instrument_key(responses: dict) -> str:
    """Stable identifier for the form inside a submission."""
    form = responses.get("_form")
    if isinstance(form, dict):
        name = str(form.get("name") or "").strip()
        if name:
            return f"form:{name}"
    return "default"


async def save_form_response(
    db: AsyncSession,
    session_id: UUID,
    body: FormResponseIn,
) -> FormResponseOut:
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    responses = dict(body.responses)

    incoming_key = _instrument_key(responses)
    existing = await form_response_repository.list_by_session(db, session_id)
    if any(_instrument_key(e.respostes_json) == incoming_key for e in existing):
        raise AppError(
            "FORM_RESPONSE_EXISTS",
            "This form has already been submitted for this session",
            status_code=409,
        )

    q = await form_response_repository.create(
        db,
        session_id=session_id,
        respostes_json=responses,
    )
    return FormResponseOut.from_orm(q)


async def get_form_response(db: AsyncSession, session_id: UUID) -> FormResponseOut:
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    q = await form_response_repository.get_by_session(db, session_id)
    if q:
        return FormResponseOut.from_orm(q)

    inherited = await form_response_repository.get_latest_for_participant(
        db,
        sess.participant_id,
        exclude_session_id=session_id,
    )
    if inherited:
        return FormResponseOut.from_orm(
            inherited,
            inherited_from_session_id=inherited.session_id,
        )

    raise AppError(
        "FORM_RESPONSE_NOT_FOUND",
        "No form response for this session",
        status_code=404,
    )


async def aggregate_form_responses(db: AsyncSession) -> dict:
    n = await form_response_repository.count_all(db)
    return {
        "total_form_responses": n,
        "meta": {
            "note": "Estadistiques extensibles; afegir mes camps JSON al TFG segons disseny.",
        },
    }
