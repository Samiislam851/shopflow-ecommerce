from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select, update

from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
    hash_refresh_token,
)
from app.main import app
from app.models import Session, User

REGISTER = "/api/v1/auth/register"
LOGIN = "/api/v1/auth/login"
REFRESH = "/api/v1/auth/refresh"
CREDS = {"name": "Ann Lee", "email": "ann@example.com", "password": "correct-horse"}
AUTH_PATH = "/api/v1/auth"


def user_count(db):
    return db.scalar(select(func.count()).select_from(User))


def session_count(db):
    return db.scalar(select(func.count()).select_from(Session))


def active_sessions(db):
    return db.scalar(select(func.count()).select_from(Session).where(Session.revoked_at.is_(None)))


def as_utc(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=UTC)  # SQLite drops the timezone


def refresh_cookie(client) -> str:
    return client.cookies.get("refresh_token", path=AUTH_PATH)


# ---------- register ----------


def test_register_returns_access_token_and_sets_refresh_cookie(client, db_session):
    response = client.post(REGISTER, json=CREDS)

    assert response.status_code == 201
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == 300
    assert "refresh_token" not in body  # the refresh token is only in the cookie

    user = db_session.scalar(select(User))
    assert decode_access_token(body["access_token"]) == user.id

    cookie = response.headers["set-cookie"].lower()
    assert cookie.startswith("refresh_token=")
    assert "httponly" in cookie
    assert f"path={AUTH_PATH}" in cookie
    assert "samesite=lax" in cookie
    assert f"max-age={7 * 24 * 60 * 60}" in cookie
    assert "secure" not in cookie  # development runs over plain http
    assert response.headers["cache-control"] == "no-store"


def test_both_tokens_are_jwts_signed_with_different_keys(client, db_session):
    response = client.post(REGISTER, json=CREDS)
    access = response.json()["access_token"]
    refresh = response.cookies["refresh_token"]
    user = db_session.scalar(select(User))

    assert access.count(".") == 2 and refresh.count(".") == 2  # both are JWTs
    assert decode_access_token(access) == user.id
    assert decode_refresh_token(refresh) == user.id
    with pytest.raises(jwt.InvalidSignatureError):
        decode_refresh_token(access)
    with pytest.raises(jwt.InvalidSignatureError):
        decode_access_token(refresh)


def test_register_stores_only_hashes(client, db_session):
    response = client.post(REGISTER, json=CREDS)
    refresh_token = response.cookies["refresh_token"]

    user = db_session.scalar(select(User))
    assert user.password_hash.startswith("$argon2id$")
    assert CREDS["password"] not in user.password_hash

    session = db_session.scalar(select(Session))
    assert session.user_id == user.id
    assert session.token_hash == hash_refresh_token(refresh_token)
    assert session.token_hash != refresh_token
    assert refresh_token not in session.token_hash
    assert len(session.token_hash) == 64
    assert session.revoked_at is None
    expected = datetime.now(UTC) + timedelta(days=7)
    assert abs(as_utc(session.expires_at) - expected) < timedelta(minutes=1)


def test_register_normalizes_email_case(client, db_session):
    client.post(REGISTER, json={**CREDS, "email": "Ann@Example.COM"})
    assert db_session.scalar(select(User)).email == "ann@example.com"
    assert client.post(LOGIN, json=CREDS).status_code == 200


def test_duplicate_registration_is_rejected(client, db_session):
    assert client.post(REGISTER, json=CREDS).status_code == 201

    response = client.post(REGISTER, json=CREDS)
    assert response.status_code == 409
    assert response.json() == {"detail": "Email already registered"}
    assert user_count(db_session) == 1
    assert "set-cookie" not in response.headers


def test_duplicate_registration_ignores_email_case(client, db_session):
    client.post(REGISTER, json=CREDS)
    response = client.post(REGISTER, json={**CREDS, "email": "ANN@example.com"})
    assert response.status_code == 409
    assert user_count(db_session) == 1


@pytest.mark.parametrize(
    "payload",
    [
        {**CREDS, "email": "not-an-email"},
        {**CREDS, "email": ""},
        {**CREDS, "password": "short"},
        {**CREDS, "password": "x" * 129},
        {**CREDS, "name": ""},
        {**CREDS, "name": "   "},
        {**CREDS, "name": "x" * 101},
        {"email": "ann@example.com", "password": "correct-horse"},
        {"name": "Ann Lee", "email": "ann@example.com"},
        {"name": "Ann Lee", "password": "correct-horse"},
        {}
    ],
)
def test_register_rejects_invalid_input(client, db_session, payload):
    response = client.post(REGISTER, json=payload)
    assert response.status_code == 422
    assert user_count(db_session) == 0
    assert "set-cookie" not in response.headers


def test_register_accepts_password_at_the_length_limits(client):
    assert client.post(REGISTER, json={**CREDS, "password": "x" * 8}).status_code == 201
    assert client.post(REGISTER, json={**CREDS, "email": "b@example.com", "password": "x" * 128}).status_code == 201


# ---------- login ----------


def test_login_returns_tokens_and_starts_a_new_session(client, db_session):
    client.post(REGISTER, json=CREDS)

    response = client.post(LOGIN, json=CREDS)

    assert response.status_code == 200
    user = db_session.scalar(select(User))
    assert decode_access_token(response.json()["access_token"]) == user.id
    assert decode_refresh_token(response.cookies["refresh_token"]) == user.id
    assert "httponly" in response.headers["set-cookie"].lower()
    assert session_count(db_session) == 2  # register + login


def test_the_access_token_carries_the_users_role_through_login_and_refresh(client, db_session):
    client.post(REGISTER, json=CREDS)
    key = settings.access_token_secret_key

    def role_of(token):
        return jwt.decode(token, key, algorithms=["HS256"])["role"]

    assert role_of(client.post(LOGIN, json=CREDS).json()["access_token"]) == "user"

    db_session.scalar(select(User)).role = "admin"
    db_session.commit()
    assert role_of(client.post(LOGIN, json=CREDS).json()["access_token"]) == "admin"
    assert role_of(client.post(REFRESH).json()["access_token"]) == "admin"


def test_login_with_wrong_password_fails(client):
    client.post(REGISTER, json=CREDS)
    response = TestClient(app).post(LOGIN, json={**CREDS, "password": "wrong-horse"})
    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid email or password"}
    assert response.headers["www-authenticate"] == "Bearer"
    assert "set-cookie" not in response.headers


def test_login_with_unknown_email_gives_the_same_answer(client):
    client.post(REGISTER, json=CREDS)
    wrong_password = client.post(LOGIN, json={**CREDS, "password": "wrong-horse"})
    unknown_email = client.post(LOGIN, json={"email": "nobody@example.com", "password": "whatever"})

    assert unknown_email.status_code == wrong_password.status_code == 401
    assert unknown_email.json() == wrong_password.json()  # does not reveal which emails exist


def test_login_email_is_case_insensitive(client):
    client.post(REGISTER, json=CREDS)
    assert client.post(LOGIN, json={**CREDS, "email": "ANN@EXAMPLE.COM"}).status_code == 200


@pytest.mark.parametrize("payload", [{}, {"email": "ann@example.com"}, {"email": "bad", "password": "x"}])
def test_login_rejects_malformed_input(client, payload):
    assert client.post(LOGIN, json=payload).status_code == 422


# ---------- refresh (rotation) ----------


def test_refresh_issues_new_access_token_and_rotates_refresh_token(client, db_session):
    client.post(REGISTER, json=CREDS)
    old_refresh = refresh_cookie(client)

    response = client.post(REFRESH)  # immediately: same second as register

    assert response.status_code == 200
    user = db_session.scalar(select(User))
    assert decode_access_token(response.json()["access_token"]) == user.id
    new_refresh = response.cookies["refresh_token"]
    assert new_refresh != old_refresh
    assert decode_refresh_token(new_refresh) == user.id

    old_session = db_session.scalar(select(Session).where(Session.token_hash == hash_refresh_token(old_refresh)))
    new_session = db_session.scalar(select(Session).where(Session.token_hash == hash_refresh_token(new_refresh)))
    assert old_session.revoked_at is not None
    assert new_session.revoked_at is None
    assert active_sessions(db_session) == 1
    expected = datetime.now(UTC) + timedelta(days=7)
    assert abs(as_utc(new_session.expires_at) - expected) < timedelta(minutes=1)  # fresh 7 days


def test_a_rotated_refresh_token_cannot_be_used_again(client):
    client.post(REGISTER, json=CREDS)
    old_refresh = refresh_cookie(client)
    assert client.post(REFRESH).status_code == 200  # rotates

    client.cookies.set("refresh_token", old_refresh, path=AUTH_PATH)
    response = client.post(REFRESH)
    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid or expired refresh token"}


def test_refresh_can_be_repeated_with_each_new_token(client, db_session):
    client.post(REGISTER, json=CREDS)
    for _ in range(3):
        assert client.post(REFRESH).status_code == 200
    assert active_sessions(db_session) == 1
    assert session_count(db_session) == 4


def test_refresh_without_cookie_is_rejected(client):
    response = client.post(REFRESH)
    assert response.status_code == 401
    assert response.json() == {"detail": "Missing refresh token"}


@pytest.mark.parametrize("value", ["not-a-real-token", "a.b.c", "x" * 300])
def test_refresh_with_garbage_token_is_rejected(client, value):
    client.cookies.set("refresh_token", value, path=AUTH_PATH)
    assert client.post(REFRESH).status_code == 401


def test_an_access_token_is_not_accepted_as_a_refresh_token(client):
    register = client.post(REGISTER, json=CREDS)
    client.cookies.set("refresh_token", register.json()["access_token"], path=AUTH_PATH)
    assert client.post(REFRESH).status_code == 401


def test_a_correctly_signed_token_that_was_never_issued_is_rejected(client, db_session):
    client.post(REGISTER, json=CREDS)
    user_id = db_session.scalar(select(User)).id
    client.cookies.set("refresh_token", create_refresh_token(user_id), path=AUTH_PATH)  # valid JWT, not stored
    assert client.post(REFRESH).status_code == 401


def test_expired_refresh_jwt_is_rejected(client, db_session):
    client.post(REGISTER, json=CREDS)
    user_id = db_session.scalar(select(User)).id
    expired = create_refresh_token(user_id, now=datetime.now(UTC) - timedelta(days=8))
    client.cookies.set("refresh_token", expired, path=AUTH_PATH)
    assert client.post(REFRESH).status_code == 401


def test_refresh_enforces_jwt_expiry_even_if_the_stored_session_looks_active(client, db_session):
    client.post(REGISTER, json=CREDS)
    user_id = db_session.scalar(select(User)).id
    expired = create_refresh_token(user_id, now=datetime.now(UTC) - timedelta(days=8))
    db_session.add(
        Session(  # an active row for a token whose own expiry has passed
            user_id=user_id,
            token_hash=hash_refresh_token(expired),
            expires_at=datetime.now(UTC) + timedelta(days=1),
        )
    )
    db_session.commit()

    client.cookies.set("refresh_token", expired, path=AUTH_PATH)
    assert client.post(REFRESH).status_code == 401


def test_refresh_is_rejected_when_the_stored_session_has_expired(client, db_session):
    client.post(REGISTER, json=CREDS)  # the JWT itself is still valid
    db_session.execute(update(Session).values(expires_at=datetime.now(UTC) - timedelta(seconds=1)))
    db_session.commit()

    assert client.post(REFRESH).status_code == 401


def test_each_browser_has_its_own_session(client, db_session):
    """Refreshing in one browser must not affect another browser logged in as the same user."""
    browser_a = client
    browser_b = TestClient(app)  # separate cookie jar, same app and database
    browser_a.post(REGISTER, json=CREDS)
    browser_b.post(LOGIN, json=CREDS)
    assert active_sessions(db_session) == 2

    assert browser_a.post(REFRESH).status_code == 200
    assert browser_a.post(REFRESH).status_code == 200

    assert browser_b.post(REFRESH).status_code == 200  # untouched by A's rotations
    assert active_sessions(db_session) == 2


def test_refresh_cookie_is_only_sent_to_the_auth_routes(client):
    client.post(REGISTER, json=CREDS)

    products = client.get("/api/v1/products")
    assert "cookie" not in products.request.headers  # not attached to product requests

    refresh = client.post(REFRESH)
    assert "refresh_token=" in refresh.request.headers["cookie"]


def test_cookie_is_secure_in_production(client, monkeypatch):
    monkeypatch.setattr(settings, "app_env", "production")
    response = client.post(REGISTER, json=CREDS)
    assert "secure" in response.headers["set-cookie"].lower()


# ---------- logout ----------

LOGOUT = "/api/v1/auth/logout"


def test_logout_revokes_the_session_and_clears_the_cookie(client, db_session):
    client.post(REGISTER, json=CREDS)
    token = refresh_cookie(client)

    response = client.post(LOGOUT)

    assert response.status_code == 204
    assert response.content == b""
    cookie = response.headers["set-cookie"].lower()
    assert cookie.startswith('refresh_token=""') or cookie.startswith("refresh_token=;")
    assert "max-age=0" in cookie
    assert f"path={AUTH_PATH}" in cookie
    session = db_session.scalar(select(Session).where(Session.token_hash == hash_refresh_token(token)))
    assert session.revoked_at is not None
    assert active_sessions(db_session) == 0


def test_refresh_token_cannot_be_used_after_logout(client):
    client.post(REGISTER, json=CREDS)
    token = refresh_cookie(client)
    client.post(LOGOUT)

    client.cookies.set("refresh_token", token, path=AUTH_PATH)  # e.g. a copy kept by an attacker
    assert client.post(REFRESH).status_code == 401


def test_logout_only_ends_this_browsers_session(client, db_session):
    browser_b = TestClient(app)
    client.post(REGISTER, json=CREDS)
    browser_b.post(LOGIN, json=CREDS)

    client.post(LOGOUT)

    assert active_sessions(db_session) == 1
    assert browser_b.post(REFRESH).status_code == 200


def test_logout_without_a_session_still_succeeds(client, db_session):
    assert client.post(LOGOUT).status_code == 204  # no cookie

    client.cookies.set("refresh_token", "not-a-real-token", path=AUTH_PATH)
    assert client.post(LOGOUT).status_code == 204  # unknown token
    assert session_count(db_session) == 0


def test_logging_out_twice_is_harmless(client):
    client.post(REGISTER, json=CREDS)
    token = refresh_cookie(client)
    assert client.post(LOGOUT).status_code == 204
    client.cookies.set("refresh_token", token, path=AUTH_PATH)
    assert client.post(LOGOUT).status_code == 204


def test_can_sign_in_again_after_logout(client):
    client.post(REGISTER, json=CREDS)
    client.post(LOGOUT)
    assert client.post(LOGIN, json=CREDS).status_code == 200
    assert client.post(REFRESH).status_code == 200


# ---------- whitespace is trimmed on the backend too ----------


def test_register_and_login_trim_surrounding_whitespace(client, db_session):
    padded = {"name": "  Ann Lee  ", "email": "  ann@example.com ", "password": "  correct-horse  "}
    assert client.post(REGISTER, json=padded).status_code == 201
    user = db_session.scalar(select(User))
    assert (user.name, user.email) == ("Ann Lee", "ann@example.com")

    assert client.post(LOGIN, json=CREDS).status_code == 200  # untrimmed input matches
    assert client.post(LOGIN, json=padded).status_code == 200  # padded input is trimmed too


def test_register_accepts_a_name_at_the_length_limit(client):
    assert client.post(REGISTER, json={**CREDS, "name": "x" * 100}).status_code == 201
