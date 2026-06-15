import random
from collections.abc import Mapping
from itertools import permutations

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.repositories import app_settings_repository, participant_repository
from app.schemas.scenario_order import ScenarioOrderByCodeOut, ScenarioOrderHeaderOut

SCENARIO_DIGIT_MAPPING: dict[str, str] = {
    "1": "museum",
    "2": "tension",
    "3": "relaxed",
}

VALID_HEADERS: tuple[str, ...] = tuple(
    "".join(parts) for parts in permutations(SCENARIO_DIGIT_MAPPING.keys())
)


def order_for_header(header: str) -> list[str]:
    return [SCENARIO_DIGIT_MAPPING[digit] for digit in header]


def choose_balanced_header(counts: Mapping[str, int]) -> str:
    return min(VALID_HEADERS, key=lambda header: (int(counts.get(header, 0)), header))


async def get_scenario_order_header(db: AsyncSession) -> ScenarioOrderHeaderOut:
    settings = await app_settings_repository.get(db)
    mode = settings.scenario_order_mode

    if mode == "fixed":
        fixed = settings.scenario_order_fixed_header
        if not fixed or fixed not in VALID_HEADERS:
            raise AppError(
                "INVALID_FIXED_HEADER",
                "scenario_order_fixed_header is not set or not a valid permutation",
                status_code=500,
            )
        header = fixed
    elif mode == "random":
        header = random.choice(VALID_HEADERS)
    else:
        # Default: balanced (least used)
        counts = await participant_repository.count_by_code_headers(db, list(VALID_HEADERS))
        header = choose_balanced_header(counts)

    return ScenarioOrderHeaderOut(
        header=header,
        order=order_for_header(header),
        mapping=SCENARIO_DIGIT_MAPPING,
    )


async def get_order_for_code(db: AsyncSession, code: str) -> ScenarioOrderByCodeOut:
    """Return the participant UUID and scenario order for a web-created participant code."""
    participant = await participant_repository.get_by_code(db, code.strip())
    if participant is None:
        raise AppError("PARTICIPANT_NOT_FOUND", "Participant code not found", status_code=404)

    header = code[:3]
    if header not in VALID_HEADERS:
        raise AppError(
            "INVALID_HEADER",
            "The first 3 characters of this code do not form a valid scenario order",
            status_code=422,
        )

    return ScenarioOrderByCodeOut(
        participant_id=participant.id,
        code=participant.code,
        header=header,
        order=order_for_header(header),
        mapping=SCENARIO_DIGIT_MAPPING,
    )
