from app.core.exceptions import AppError

# Maps API-facing status values to the database representation.
_API_TO_DB: dict[str, str] = {
    "completed": "completada",
    "error": "error",
    "interrupted": "interrupted",
}

# Maps database status values back to the API representation.
_DB_TO_API: dict[str, str] = {
    "active": "active",
    "completada": "completed",
    "completed": "completed",  # legacy rows written before migration 016
    "error": "error",
    "interrupted": "interrupted",
}


def parse_status_patch(value: str) -> str:
    """Validate and translate an API status string to the DB representation.

    Raises ``AppError`` with code ``INVALID_SESSION_STATUS`` if the value is
    not one of the accepted API values.
    """
    key = value.strip().lower()
    if key not in _API_TO_DB:
        allowed = ", ".join(sorted(_API_TO_DB))
        raise AppError(
            "INVALID_SESSION_STATUS",
            f"status must be one of: {allowed}.",
            status_code=400,
        )
    return _API_TO_DB[key]


def status_to_api(db_value: str) -> str:
    """Translate a DB status value to the API representation (pass-through on unknown)."""
    return _DB_TO_API.get(db_value, db_value)
