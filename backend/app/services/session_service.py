import random
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.repositories import imatge_repository, participant_repository, session_repository
from app.schemas.session import (
    SessionCreate,
    SessionCreateResponse,
    SessionDetailOut,
    SessionListResponse,
    SessionOut,
    SessionStatusPatch,
    TrialImageOut,
)
from app.utils.scenario import parse_scenario, scenario_to_api_slug
from app.utils.session_status import parse_status_patch, status_to_api

REGISTRATION_STATUS_ALIASES = {
    "pending": "pending",
    "pendent": "pending",
    "needs_registration": "pending",
    "unregistered": "pending",
    "completed": "completed",
    "complete": "completed",
    "registered": "completed",
    "registrat": "completed",
}


def parse_registration_status(value: str | None) -> str | None:
    if value is None:
        return None
    clean = value.strip().lower()
    if not clean:
        return None
    parsed = REGISTRATION_STATUS_ALIASES.get(clean)
    if parsed is None:
        raise AppError(
            "INVALID_REGISTRATION_STATUS",
            "registration_status must be pending or completed.",
            status_code=400,
        )
    return parsed


async def create_session(db: AsyncSession, body: SessionCreate) -> SessionCreateResponse:
    settings = get_settings()
    participant = await participant_repository.get_by_id(db, body.participant_id)
    if not participant:
        raise AppError("PARTICIPANT_NOT_FOUND", "Participant not found", status_code=404)

    scenario_enum = parse_scenario(body.scenario)
    images = await imatge_repository.list_actives(db)
    if not images:
        raise AppError(
            "NO_ACTIVE_IMAGES",
            "No active images configured",
            status_code=503,
        )

    ids = [image.id for image in images]
    random.shuffle(ids)

    sess = await session_repository.create(
        db,
        data={
            "participant_id": body.participant_id,
            "escenari": scenario_enum,
            "ordre_imatges": ids,
            "estat": "activa",
            "notes": body.notes,
        },
    )

    image_by_id = {image.id: image for image in images}
    base = settings.public_base_url.rstrip("/")
    trial_list = [
        TrialImageOut(
            imatge_id=iid,
            emocio=image_by_id[iid].emocio.value,
            url=f"{base}/images/{iid}/file",
        )
        for iid in ids
    ]
    return SessionCreateResponse(session_id=sess.id, imatges=trial_list)


async def patch_session_status(db: AsyncSession, session_id: UUID, body: SessionStatusPatch):
    estat_db = parse_status_patch(body.status)
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    sess.estat = estat_db
    if body.notes is not None:
        sess.notes = body.notes
    sess.fi_a = datetime.now(timezone.utc)
    return sess


async def get_session(db: AsyncSession, session_id: UUID) -> SessionDetailOut:
    s = await session_repository.get_by_id(db, session_id)
    if not s:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)
    return SessionDetailOut(
        id=s.id,
        participant_id=s.participant_id,
        scenario=scenario_to_api_slug(s.escenari),
        status=status_to_api(s.estat),
        inici_a=s.inici_a,
        fi_a=s.fi_a,
        notes=s.notes,
        ordre_imatges=list(s.ordre_imatges),
    )


async def list_sessions(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    date_from,
    date_to,
    participant_id: UUID | None,
    scenario: str | None,
    registration_status: str | None,
) -> SessionListResponse:
    from app.utils.scenario import parse_scenario_optional

    parsed_scenario = parse_scenario_optional(scenario) if scenario else None
    parsed_registration_status = parse_registration_status(registration_status)
    total = await session_repository.count_filtered(
        db,
        participant_id=participant_id,
        date_from=date_from,
        date_to=date_to,
        scenario=parsed_scenario,
        registration_status=parsed_registration_status,
    )
    rows = await session_repository.list_filtered(
        db,
        skip=skip,
        limit=limit,
        participant_id=participant_id,
        date_from=date_from,
        date_to=date_to,
        scenario=parsed_scenario,
        registration_status=parsed_registration_status,
    )
    items = [
        SessionOut(
            id=s.id,
            participant_id=s.participant_id,
            scenario=scenario_to_api_slug(s.escenari),
            status=status_to_api(s.estat),
            inici_a=s.inici_a,
            fi_a=s.fi_a,
            notes=s.notes,
            n_respostes=n,
        )
        for s, n in rows
    ]
    return SessionListResponse(total=total, skip=skip, limit=limit, items=items)
