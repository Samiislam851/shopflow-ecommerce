from datetime import UTC, datetime, timedelta

import jwt
import pytest

from app.core.config import settings
from app.core.security import create_access_token, create_refresh_token
from app.models import User

ME = "/api/v1/auth/me"


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_me_returns_the_profile_without_secrets(client, make_user, db_session):
    uid = make_user("Ann@Example.com")
    res = client.get(ME, headers=bearer(create_access_token(uid)))
    assert res.status_code == 200
    body = res.json()
    assert set(body) == {"id", "email", "created_at"}
    assert body["id"] == uid
    assert body["email"] == "Ann@Example.com"
    assert "password" not in str(body)


def test_me_works_with_the_token_from_registration(client):
    token = client.post(
        "/api/v1/auth/register", json={"email": "bob@example.com", "password": "correct-horse"}
    ).json()["access_token"]
    assert client.get(ME, headers=bearer(token)).json()["email"] == "bob@example.com"


def test_me_returns_each_users_own_profile(client, make_user):
    a, b = make_user("a@example.com"), make_user("b@example.com")
    assert client.get(ME, headers=bearer(create_access_token(a))).json()["email"] == "a@example.com"
    assert client.get(ME, headers=bearer(create_access_token(b))).json()["email"] == "b@example.com"


def _expired() -> str:
    past = datetime.now(UTC) - timedelta(hours=1)
    payload = {"sub": "1", "iat": past, "exp": past + timedelta(minutes=5)}
    return jwt.encode(payload, settings.access_token_secret_key, algorithm="HS256")


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Authorization": "Bearer"},
        {"Authorization": "Bearer "},
        {"Authorization": "Basic dXNlcjpwYXNz"},
        {"Authorization": "Bearer not-a-jwt"},
        {"Authorization": "Token abc"},
    ],
)
def test_missing_or_malformed_credentials_are_401(client, headers):
    res = client.get(ME, headers=headers)
    assert res.status_code == 401
    assert res.headers["www-authenticate"] == "Bearer"


def test_expired_token_is_401(client, make_user):
    make_user()
    assert client.get(ME, headers=bearer(_expired())).status_code == 401


def test_refresh_token_is_not_accepted_as_an_access_token(client, make_user):
    uid = make_user()
    assert client.get(ME, headers=bearer(create_refresh_token(uid))).status_code == 401


def test_token_signed_with_another_key_is_401(client, make_user):
    uid = make_user()
    forged = jwt.encode(
        {"sub": str(uid), "exp": datetime.now(UTC) + timedelta(minutes=5)}, "x" * 40, algorithm="HS256"
    )
    assert client.get(ME, headers=bearer(forged)).status_code == 401


def test_unsigned_token_is_401(client, make_user):
    uid = make_user()
    unsigned = jwt.encode({"sub": str(uid), "exp": datetime.now(UTC) + timedelta(minutes=5)}, None, algorithm="none")
    assert client.get(ME, headers=bearer(unsigned)).status_code == 401


def test_token_for_a_deleted_user_is_401(client, make_user, db_session):
    uid = make_user()
    token = create_access_token(uid)
    db_session.delete(db_session.get(User, uid))
    db_session.commit()
    assert client.get(ME, headers=bearer(token)).status_code == 401


def test_public_routes_need_no_token(client):
    assert client.get("/api/v1/products").status_code == 200
    assert client.get("/api/v1/auth/me").status_code == 401
