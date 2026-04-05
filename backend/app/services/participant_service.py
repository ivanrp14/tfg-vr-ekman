from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.repositories import participant_repository
from app.schemas.participant import ParticipantCreate, ParticipantListResponse, ParticipantOut
from app.schemas.session import SessionOut
from app.utils.scenario import scenario_to_api_slug
from app.utils.session_status import status_to_api


async def create_participant(db: AsyncSession, body: ParticipantCreate) -> ParticipantOut:
    existing = await participant_repository.get_by_codi(db, body.codi.strip())
    if existing:
        raise AppError("PARTICIPANT_CODE_EXISTS", "Participant code already exists", status_code=409)

    p = await participant_repository.create(
        db,
        data={
            "codi": body.codi.strip(),
            "edat": body.edat,
            "genere": body.genere,
            "origen": body.origen,
            "exp_vr": body.exp_vr,
            "exp_vr_hores": body.exp_vr_hores,
        },
    )
    return ParticipantOut.model_validate(p)


async def get_participant(db: AsyncSession, participant_id: UUID) -> ParticipantOut:
    p = await participant_repository.get_by_id(db, participant_id)
    if not p:
        raise AppError("PARTICIPANT_NOT_FOUND", "Participant not found", status_code=404)
    return ParticipantOut.model_validate(p)


async def list_participants(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    date_from,
    date_to,
) -> ParticipantListResponse:
    total = await participant_repository.count_filtered(db, date_from=date_from, date_to=date_to)
    rows = await participant_repository.list_filtered(
        db, skip=skip, limit=limit, date_from=date_from, date_to=date_to
    )
    return ParticipantListResponse(
        total=total,
        skip=skip,
        limit=limit,
        items=[ParticipantOut.model_validate(x) for x in rows],
    )


async def list_participant_sessions(db: AsyncSession, participant_id: UUID) -> list[SessionOut]:
    p = await participant_repository.get_by_id(db, participant_id)
    if not p:
        raise AppError("PARTICIPANT_NOT_FOUND", "Participant not found", status_code=404)
    sessions = await participant_repository.list_sessions_for_participant(db, participant_id)
    from app.repositories import session_repository

    out: list[SessionOut] = []
    for s in sessions:
        n = await session_repository.count_respostes(db, s.id)
        out.append(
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
        )
    return out
