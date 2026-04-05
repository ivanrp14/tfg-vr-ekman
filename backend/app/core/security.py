from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
from jose import JWTError, jwt

from app.core.config import get_settings

ALGORITHM = "HS256"


def verify_password(plain: str, password_hash: str) -> bool:
    """
    Comprova el hash bcrypt. Es fa servir el paquet `bcrypt` directament perquè
    `passlib` + `bcrypt` >= 4.1 fallen (mòdul sense `__about__.__version__`).
    """
    if not password_hash:
        return False
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), password_hash.encode("utf-8"))
    except Exception:
        return False


def create_access_token(subject: str, expires_delta: timedelta | None = None) -> str:
    settings = get_settings()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.jwt_access_expire_minutes)
    )
    payload: dict[str, Any] = {"sub": subject, "exp": expire, "type": "access"}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=ALGORITHM)


def create_refresh_token(subject: str) -> str:
    settings = get_settings()
    expire = datetime.now(timezone.utc) + timedelta(days=settings.jwt_refresh_expire_days)
    payload: dict[str, Any] = {"sub": subject, "exp": expire, "type": "refresh"}
    return jwt.encode(payload, settings.jwt_refresh_secret_key, algorithm=ALGORITHM)


def decode_access_token(token: str) -> str | None:
    settings = get_settings()
    try:
        data = jwt.decode(token, settings.jwt_secret_key, algorithms=[ALGORITHM])
        if data.get("type") != "access":
            return None
        sub = data.get("sub")
        return str(sub) if sub else None
    except JWTError:
        return None


def decode_refresh_token(token: str) -> str | None:
    settings = get_settings()
    try:
        data = jwt.decode(token, settings.jwt_refresh_secret_key, algorithms=[ALGORITHM])
        if data.get("type") != "refresh":
            return None
        sub = data.get("sub")
        return str(sub) if sub else None
    except JWTError:
        return None
