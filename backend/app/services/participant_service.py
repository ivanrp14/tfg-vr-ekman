from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.repositories import participant_repository
from app.schemas.participant import (
    ParticipantCreate,
    ParticipantInitialRegister,
    ParticipantInitialRegisterOut,
    ParticipantListResponse,
    ParticipantOut,
    ParticipantUpdate,
)
from app.schemas.session import SessionCreate
from app.schemas.session import SessionOut
from app.utils.scenario import scenario_to_api_slug
from app.utils.session_status import status_to_api

PENDING_PROFILE_VALUES = {"", "na", "web_pending", "pendent"}


def _is_pending_text(value: str | None) -> bool:
    return value is None or value.strip().lower() in PENDING_PROFILE_VALUES


def is_registration_pending(participant) -> bool:
    return (
        participant.edat is None
        or _is_pending_text(participant.genere)
        or _is_pending_text(participant.pais)
        or _is_pending_text(participant.ciutat)
        or _is_pending_text(participant.ambit)
        or _is_pending_text(participant.estudis)
        or _is_pending_text(participant.exp_vr)
        or _is_pending_text(participant.ma_dominant)
        or _is_pending_text(participant.correccio_visual)
        or _is_pending_text(participant.mareig_vr)
    )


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
            "pais": body.pais,
            "ciutat": body.ciutat,
            "ambit": body.ambit,
            "estudis": body.estudis,
            "exp_vr": body.exp_vr,
            "exp_vr_hores": body.exp_vr_hores,
            "ma_dominant": body.ma_dominant,
            "correccio_visual": body.correccio_visual,
            "mareig_vr": body.mareig_vr,
        },
    )
    return ParticipantOut.model_validate(p)


async def create_initial_registration(
    db: AsyncSession,
    body: ParticipantInitialRegister,
) -> ParticipantInitialRegisterOut:
    session_to_link = None
    if body.session_id is not None:
        from app.repositories import session_repository

        session_to_link = await session_repository.get_by_id(db, body.session_id)
        if not session_to_link:
            raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)
        current_participant = await participant_repository.get_by_id(db, session_to_link.participant_id)
        if current_participant and not is_registration_pending(current_participant):
            raise AppError(
                "SESSION_ALREADY_REGISTERED",
                "Session already has completed participant registration",
                status_code=409,
            )

    codi_clean = body.codi.strip()
    existing = await participant_repository.get_by_codi(db, codi_clean)
    if existing:
        participant = ParticipantOut.model_validate(existing)
    else:
        participant = await create_participant(
            db,
            ParticipantCreate(
                codi=body.codi,
                edat=body.edat,
                genere=body.genere,
                origen=body.origen,
                pais=body.pais,
                ciutat=body.ciutat,
                ambit=body.ambit,
                estudis=body.estudis,
                exp_vr=body.exp_vr,
                exp_vr_hores=body.exp_vr_hores,
                ma_dominant=body.ma_dominant,
                correccio_visual=body.correccio_visual,
                mareig_vr=body.mareig_vr,
            ),
        )

    if session_to_link is not None:
        session_to_link.participant_id = participant.id
        if body.notes is not None:
            session_to_link.notes = body.notes
        await db.flush()
        return ParticipantInitialRegisterOut(
            participant=participant,
            session_id=session_to_link.id,
            imatges=[],
        )

    from app.services import session_service

    session = await session_service.create_session(
        db,
        SessionCreate(
            participant_id=participant.id,
            scenario=body.scenario,
            notes=body.notes,
        ),
    )
    return ParticipantInitialRegisterOut(
        participant=participant,
        session_id=session.session_id,
        imatges=session.imatges,
    )


async def get_participant(db: AsyncSession, participant_id: UUID) -> ParticipantOut:
    p = await participant_repository.get_by_id(db, participant_id)
    if not p:
        raise AppError("PARTICIPANT_NOT_FOUND", "Participant not found", status_code=404)
    return ParticipantOut.model_validate(p)


async def get_participant_by_codi(db: AsyncSession, codi: str) -> ParticipantOut:
    codi_clean = codi.strip()
    if not codi_clean:
        raise AppError("PARTICIPANT_CODE_REQUIRED", "Participant code is required", status_code=400)
    p = await participant_repository.get_by_codi(db, codi_clean)
    if not p:
        raise AppError("PARTICIPANT_NOT_FOUND", "Participant not found", status_code=404)
    return ParticipantOut.model_validate(p)


async def update_participant(
    db: AsyncSession,
    participant_id: UUID,
    body: ParticipantUpdate,
) -> ParticipantOut:
    p = await participant_repository.get_by_id(db, participant_id)
    if not p:
        raise AppError("PARTICIPANT_NOT_FOUND", "Participant not found", status_code=404)

    data = body.model_dump(exclude_unset=True)
    if "codi" in data:
        if data["codi"] is None:
            raise AppError("PARTICIPANT_CODE_REQUIRED", "Participant code is required", status_code=400)
        codi_clean = data["codi"].strip()
        existing = await participant_repository.get_by_codi(db, codi_clean)
        if existing and existing.id != participant_id:
            raise AppError("PARTICIPANT_CODE_EXISTS", "Participant code already exists", status_code=409)
        data["codi"] = codi_clean

    for field in (
        "genere",
        "origen",
        "pais",
        "ciutat",
        "ambit",
        "estudis",
        "exp_vr",
        "ma_dominant",
        "correccio_visual",
        "mareig_vr",
    ):
        if field in data and isinstance(data[field], str):
            data[field] = data[field].strip() or None

    if data:
        p = await participant_repository.update(db, p, data=data)

    return ParticipantOut.model_validate(p)


async def list_participants(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    date_from,
    date_to,
    codi: str | None = None,
) -> ParticipantListResponse:
    codi_clean = codi.strip() if codi else None
    total = await participant_repository.count_filtered(
        db, date_from=date_from, date_to=date_to, codi=codi_clean
    )
    rows = await participant_repository.list_filtered(
        db, skip=skip, limit=limit, date_from=date_from, date_to=date_to, codi=codi_clean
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
