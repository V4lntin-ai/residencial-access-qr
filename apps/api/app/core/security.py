from datetime import datetime, timedelta, timezone
from typing import Any
import hashlib
import secrets

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(user_id: int, role: str, neighborhood_id: int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.JWT_ACCESS_EXPIRE_MINUTES
    )
    payload = {
        "sub": str(user_id),
        "role": role,
        "nid": neighborhood_id,
        "exp": expire,
        "type": "access"
    }
    return jwt.encode(payload, settings.JWT_ACCESS_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    payload = jwt.decode(
        token,
        settings.JWT_ACCESS_SECRET,
        algorithms=[settings.JWT_ALGORITHM]
    )
    if payload.get("type") != "access":
        raise JWTError("Token type mismatch")
    return payload


def create_refresh_token(user_id: int) -> tuple[str, str]:
    expire = datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_EXPIRE_DAYS)
    raw_token = jwt.encode(
        {
            "sub": str(user_id),
            "exp": expire,
            "type": "refresh",
            "jti": secrets.token_hex(16)
        },
        settings.JWT_REFRESH_SECRET,
        algorithm=settings.JWT_ALGORITHM
    )
    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
    return raw_token, token_hash


def decode_refresh_token(token: str) -> dict[str, Any]:
    payload = jwt.decode(
        token,
        settings.JWT_REFRESH_SECRET,
        algorithms=[settings.JWT_ALGORITHM]
    )
    if payload.get("type") != "refresh":
        raise JWTError("Token type mismatch")
    return payload


def create_qr_token(invitation_token: str, neighborhood_id: int, valid_until: datetime) -> str:
    payload = {
        "inv": invitation_token,
        "nid": neighborhood_id,
        "exp": valid_until,
        "type": "qr"
    }
    return jwt.encode(payload, settings.JWT_QR_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_qr_token(token: str) -> dict[str, Any]:
    payload = jwt.decode(
        token,
        settings.JWT_QR_SECRET,
        algorithms=[settings.JWT_ALGORITHM]
    )
    if payload.get("type") != "qr":
        raise JWTError("Token type mismatch")
    return payload
