import random
from collections.abc import Mapping
from itertools import permutations

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.repositories import app_settings_repository, participant_repository
from app.schemas.scenario_order import ScenarioOrderHeaderOut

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
