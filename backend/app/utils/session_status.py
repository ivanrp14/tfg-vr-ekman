from app.core.exceptions import AppError

_API_TO_DB = {
    "completed": "completada",
    "completada": "completada",
    "error": "error",
    "interrupted": "interrompuda",
    "interrompuda": "interrompuda",
}

_DB_TO_API = {"activa": "active", "completada": "completed", "error": "error", "interrompuda": "interrupted"}


def parse_status_patch(value: str) -> str:
    key = value.strip().lower()
    if key not in _API_TO_DB:
        raise AppError(
            "INVALID_SESSION_STATUS",
            "status must be one of: completed, error, interrupted (or catalan equivalents).",
            status_code=400,
        )
    return _API_TO_DB[key]


def status_to_api(db_value: str) -> str:
    return _DB_TO_API.get(db_value, db_value)
