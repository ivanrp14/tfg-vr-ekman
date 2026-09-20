from typing import Any

from fastapi import HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppError(Exception):
    """Domain error that maps to a stable HTTP JSON response for the client."""

    def __init__(
        self,
        code: str,
        message: str,
        *,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        details: Any = None,
    ) -> None:
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details
        super().__init__(message)


def error_payload(code: str, message: str, details: Any = None) -> dict[str, Any]:
    return {"error": {"code": code, "message": message, "details": details}}


async def app_error_handler(_request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content=error_payload(exc.code, exc.message, exc.details),
    )


async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    detail = exc.detail
    if isinstance(detail, dict) and "error" in detail:
        return JSONResponse(status_code=exc.status_code, content=detail)
    if isinstance(detail, dict) and "code" in detail:
        return JSONResponse(status_code=exc.status_code, content=detail)
    message = detail if isinstance(detail, str) else str(detail)
    code = {401: "UNAUTHORIZED", 403: "FORBIDDEN", 404: "NOT_FOUND"}.get(exc.status_code, "HTTP_ERROR")
    return JSONResponse(
        status_code=exc.status_code,
        content=error_payload(code, message, None),
    )


def _sanitize_pydantic_errors(errors: list) -> list:
    """
    Convert Pydantic v2 validation errors to JSON-serialisable dicts.

    Pydantic v2 can embed raw Python exceptions (e.g. ValueError) in the
    'ctx' key of an error dict, which makes the standard JSONResponse encoder
    fail.  We replace any non-serialisable value with its string representation.
    """
    import json

    safe: list = []
    for error in errors:
        try:
            json.dumps(error)
            safe.append(error)
        except TypeError:
            sanitized: dict = {}
            for k, v in error.items():
                try:
                    json.dumps(v)
                    sanitized[k] = v
                except TypeError:
                    sanitized[k] = str(v)
            safe.append(sanitized)
    return safe


async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=error_payload(
            "VALIDATION_ERROR",
            "Invalid request body or parameters",
            _sanitize_pydantic_errors(exc.errors()),
        ),
    )
