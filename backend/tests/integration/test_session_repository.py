from datetime import UTC, datetime, timedelta

from app.models import Session, User
from app.repositories.session_repository import SessionRepository


def make_session(db_session) -> Session:
    user = User(name="Test User", email="a@example.com", password_hash="x")
    db_session.add(user)
    db_session.flush()
    session = Session(
        user_id=user.id,
        token_hash="h" * 64,
        expires_at=datetime.now(UTC) + timedelta(days=7),
    )
    db_session.add(session)
    db_session.commit()
    return session


def test_revoke_succeeds_once_then_reports_already_revoked(db_session):
    """The second caller of a concurrent refresh must lose, so a token can be used only once."""
    session = make_session(db_session)
    repo = SessionRepository(db_session)
    now = datetime.now(UTC)

    assert repo.revoke(session.id, now) is True
    assert repo.revoke(session.id, now) is False


def test_active_lookup_skips_revoked_and_expired_sessions(db_session):
    session = make_session(db_session)
    repo = SessionRepository(db_session)
    now = datetime.now(UTC)

    assert repo.get_active_by_token_hash("h" * 64, now) is not None
    assert repo.get_active_by_token_hash("unknown", now) is None
    assert repo.get_active_by_token_hash("h" * 64, now + timedelta(days=8)) is None  # expired

    repo.revoke(session.id, now)
    assert repo.get_active_by_token_hash("h" * 64, now) is None  # revoked
