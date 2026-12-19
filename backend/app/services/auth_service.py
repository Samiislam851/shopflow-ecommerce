from dataclasses import dataclass
from datetime import UTC, datetime

import jwt
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session as DbSession

from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    hash_password,
    hash_refresh_token,
    refresh_token_expires_at,
    verify_password,
)
from app.models import Session, User
from app.repositories.session_repository import SessionRepository
from app.repositories.user_repository import UserRepository

# Verified against when the email is unknown, so unknown-email and wrong-password
# logins take about the same time.
_DUMMY_PASSWORD_HASH = hash_password("not-a-real-password")


@dataclass
class AuthTokens:
    access_token: str
    refresh_token: str


class AuthService:
    def __init__(
        self, db: DbSession, users: UserRepository, sessions: SessionRepository
    ) -> None:
        self.db = db
        self.users = users
        self.sessions = sessions

    def register(self, name: str, email: str, password: str) -> AuthTokens:
        user = User(name=name, email=email, password_hash=hash_password(password))
        try:
            self.users.add(user)
        except IntegrityError:  # the unique index on users.email decides, so races are safe
            self.db.rollback()
            raise ConflictError("Email already registered") from None
        tokens = self._start_session(user.id, user.role)
        self.db.commit()
        return tokens

    def login(self, email: str, password: str) -> AuthTokens:
        user = self.users.get_by_email(email)
        if user is None:
            verify_password(password, _DUMMY_PASSWORD_HASH)
            raise UnauthorizedError("Invalid email or password")
        if not verify_password(password, user.password_hash):
            raise UnauthorizedError("Invalid email or password")
        tokens = self._start_session(user.id, user.role)
        self.db.commit()
        return tokens

    def refresh(self, refresh_token: str) -> AuthTokens:
        """Exchange a refresh token for a new access token and a new (rotated) refresh token."""
        try:
            decode_refresh_token(refresh_token)  # signature and expiry
        except jwt.InvalidTokenError:
            raise UnauthorizedError("Invalid or expired refresh token") from None

        now = datetime.now(UTC)
        session = self.sessions.get_active_by_token_hash(hash_refresh_token(refresh_token), now)
        if session is None or not self.sessions.revoke(session.id, now):
            raise UnauthorizedError("Invalid or expired refresh token")
        user = self.users.get(session.user_id)
        if user is None:
            raise UnauthorizedError("Invalid or expired refresh token")
        tokens = self._start_session(user.id, user.role)
        self.db.commit()
        return tokens

    def logout(self, refresh_token: str) -> None:
        """Revoke the session behind a refresh token. Unknown or already-ended tokens are ignored."""
        now = datetime.now(UTC)
        session = self.sessions.get_active_by_token_hash(hash_refresh_token(refresh_token), now)
        if session is not None:
            self.sessions.revoke(session.id, now)
            self.db.commit()

    def _start_session(self, user_id: int, role: str) -> AuthTokens:
        now = datetime.now(UTC)
        refresh_token = create_refresh_token(user_id, now)
        self.sessions.add(
            Session(
                user_id=user_id,
                token_hash=hash_refresh_token(refresh_token),  # only the hash is stored
                expires_at=refresh_token_expires_at(now),
            )
        )
        return AuthTokens(
            access_token=create_access_token(user_id, now, role), refresh_token=refresh_token
        )
