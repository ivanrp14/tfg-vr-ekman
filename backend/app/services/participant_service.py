import re
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.repositories import participant_repository
from app.schemas.participant import (
    ParticipantCreate,
    ParticipantListResponse,
    ParticipantOut,
    ParticipantUpdate,
    ParticipantWebCreate,
    ParticipantWebCreateOut,
)
from app.schemas.session import SessionOut
from app.services import scenario_order_service
from app.utils.scenario import scenario_to_api_slug
from app.utils.session_status import status_to_api

PENDING_PROFILE_VALUES = {"", "na", "web_pending", "pending"}
_WEB_CODE_RE = re.compile(r"^(?P<header>\d{3})-(?P<number>\d+)$")


def _is_pending_text(value: str | None) -> bool:
    return value is None or value.strip().lower() in PENDING_PROFILE_VALUES


def is_registration_pending(participant) -> bool:
    return (
        participant.age is None
        or _is_pending_text(participant.gender)
        or _is_pending_text(participant.country)
        or _is_pending_text(participant.city)
        or _is_pending_text(participant.area)
        or _is_pending_text(participant.education)
        or _is_pending_text(participant.exp_vr)
        or _is_pending_text(participant.dominant_hand)
        or _is_pending_text(participant.visual_correction)
        or _is_pending_text(participant.vr_sickness)
    )


def _next_web_code_number(codes: list[str]) -> int:
    highest = -1
    valid_headers = set(scenario_order_service.VALID_HEADERS)
    for code in codes:
        match = _WEB_CODE_RE.match(code)
        if not match or match.group("header") not in valid_headers:
            continue
        highest = max(highest, int(match.group("number")))
    return highest + 1


async def create_participant(db: AsyncSession, body: ParticipantCreate) -> ParticipantOut:
    data = {
        "code": body.code.strip(),
        "age": body.age,
        "gender": body.gender,
        "origin": body.origin,
        "country": body.country,
        "city": body.city,
        "area": body.area,
        "education": body.education,
        "exp_vr": body.exp_vr,
        "vr_hours": body.vr_hours,
        "dominant_hand": body.dominant_hand,
        "visual_correction": body.visual_correction,
        "vr_sickness": body.vr_sickness,
    }

    existing = await participant_repository.get_by_code(db, data["code"])
    if existing:
        p = await participant_repository.update(db, existing, data=data)
        return ParticipantOut.model_validate(p)

    p = await participant_repository.create(db, data=data)
    return ParticipantOut.model_validate(p)


async def create_web_participant(
    db: AsyncSession,
    body: ParticipantWebCreate,
) -> ParticipantWebCreateOut:
    if body.header is None:
        header = (await scenario_order_service.get_scenario_order_header(db)).header
    else:
        header = body.header
        if header not in scenario_order_service.VALID_HEADERS:
            raise AppError(
                "INVALID_HEADER",
                "header must be one of the valid scenario-order permutations",
                status_code=422,
            )

    codes = await participant_repository.list_codes_by_headers(
        db, list(scenario_order_service.VALID_HEADERS)
    )
    next_number = _next_web_code_number(codes)

    for offset in range(20):
        code = f"{header}-{next_number + offset}"
        if await participant_repository.get_by_code(db, code):
            continue
        participant = await create_participant(
            db,
            ParticipantCreate(
                code=code,
                gender="pending",
                origin="dashboard",
                exp_vr="pending",
                vr_hours=0,
            ),
        )
        return ParticipantWebCreateOut(
            participant=participant,
            participant_id=participant.id,
            code=participant.code,
            header=header,
            order=scenario_order_service.order_for_header(header),
            mapping=scenario_order_service.SCENARIO_DIGIT_MAPPING,
        )

    raise AppError(
        "PARTICIPANT_CODE_GENERATION_FAILED",
        "Could not generate a unique participant code",
        status_code=409,
    )


async def get_participant(db: AsyncSession, participant_id: UUID) -> ParticipantOut:
    p = await participant_repository.get_by_id(db, participant_id)
    if not p:
        raise AppError("PARTICIPANT_NOT_FOUND", "Participant not found", status_code=404)
    return ParticipantOut.model_validate(p)


async def get_participant_by_code(db: AsyncSession, code: str) -> ParticipantOut:
    code_clean = code.strip()
    if not code_clean:
        raise AppError("PARTICIPANT_CODE_REQUIRED", "Participant code is required", status_code=400)
    p = await participant_repository.get_by_code(db, code_clean)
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
    if "code" in data:
        if data["code"] is None:
            raise AppError("PARTICIPANT_CODE_REQUIRED", "Participant code is required", status_code=400)
        code_clean = data["code"].strip()
        existing = await participant_repository.get_by_code(db, code_clean)
        if existing and existing.id != participant_id:
            raise AppError("PARTICIPANT_CODE_EXISTS", "Participant code already exists", status_code=409)
        data["code"] = code_clean

    for field in (
        "gender",
        "origin",
        "country",
        "city",
        "area",
        "education",
        "exp_vr",
        "dominant_hand",
        "visual_correction",
        "vr_sickness",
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
    code: str | None = None,
) -> ParticipantListResponse:
    code_clean = code.strip() if code else None
    total = await participant_repository.count_filtered(
        db, date_from=date_from, date_to=date_to, code=code_clean
    )
    rows = await participant_repository.list_filtered(
        db, skip=skip, limit=limit, date_from=date_from, date_to=date_to, code=code_clean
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
        n = await session_repository.count_responses(db, s.id)
        out.append(
            SessionOut(
                id=s.id,
                participant_id=s.participant_id,
                scenario=scenario_to_api_slug(s.scenario),
                status=status_to_api(s.status),
                started_at=s.started_at,
                ended_at=s.ended_at,
                notes=s.notes,
                n_responses=n,
            )
        )
    return out
