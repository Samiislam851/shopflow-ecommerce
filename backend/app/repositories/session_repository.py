from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.orm import Session as DbSession

from app.models import Session


class SessionRepository:
    """Refresh-token sessions: one row per login on one browser."""

    def __init__(self, db: DbSession) -> None:
        self.db = db

    def add(self, session: Session) -> Session:
        self.db.add(session)
        self.db.flush()
        return session

    def get_active_by_token_hash(self, token_hash: str, now: datetime) -> Session | None:
        stmt = select(Session).where(
            Session.token_hash == token_hash,
            Session.revoked_at.is_(None),
            Session.expires_at > now,
        )
        return self.db.scalar(stmt)

    def revoke(self, session_id: int, now: datetime) -> bool:
        """Revoke a session. Returns False if it was already revoked (e.g. a concurrent refresh won)."""
        result = self.db.execute(
            update(Session)
            .where(Session.id == session_id, Session.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        return result.rowcount == 1
