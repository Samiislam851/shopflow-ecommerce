import hashlib
import uuid
from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.core.config import settings

ALGORITHM = "HS256"

_password_hash = PasswordHash.recommended()  # Argon2id


def hash_password(password: str) -> str:
    return _password_hash.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return _password_hash.verify(password, password_hash)


def refresh_token_expires_at(now: datetime) -> datetime:
    return now + timedelta(days=settings.refresh_token_expire_days)


def create_access_token(user_id: int, now: datetime | None = None, role: str = "user") -> str:
    now = now or datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_expire_minutes),
    }
    return jwt.encode(payload, settings.access_token_secret_key, algorithm=ALGORITHM)


def create_refresh_token(user_id: int, now: datetime | None = None) -> str:
    now = now or datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": refresh_token_expires_at(now),
        # Unique per token, so two tokens issued in the same second are never identical.
        "jti": uuid.uuid4().hex,
    }
    return jwt.encode(payload, settings.refresh_token_secret_key, algorithm=ALGORITHM)


def _decode(token: str, key: str) -> int:
    payload = jwt.decode(
        token, key, algorithms=[ALGORITHM], options={"require": ["exp", "sub"]}
    )
    return int(payload["sub"])


def decode_access_token(token: str) -> int:
    """Return the user id in a valid access token. Raises jwt.InvalidTokenError otherwise."""
    return _decode(token, settings.access_token_secret_key)


def decode_refresh_token(token: str) -> int:
    """Return the user id in a valid refresh token. Raises jwt.InvalidTokenError otherwise."""
    return _decode(token, settings.refresh_token_secret_key)


def hash_refresh_token(token: str) -> str:
    # SHA-256, not bcrypt/Argon2: the token is a signed JWT, not a guessable password,
    # and bcrypt would silently ignore everything after its first 72 bytes.
    return hashlib.sha256(token.encode()).hexdigest()
