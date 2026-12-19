from datetime import UTC, datetime, timedelta

import jwt
import pytest

from app.core.config import settings
from app.core.security import (
    ALGORITHM,
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)


def test_password_is_hashed_and_verifiable():
    hashed = hash_password("correct-horse")
    assert hashed != "correct-horse"
    assert hashed.startswith("$argon2id$")
    assert verify_password("correct-horse", hashed)
    assert not verify_password("wrong-horse", hashed)


def test_same_password_hashes_differently_each_time():
    assert hash_password("correct-horse") != hash_password("correct-horse")


# ---------- access token ----------


def test_access_token_lives_five_minutes():
    payload = jwt.decode(create_access_token(42), settings.access_token_secret_key, algorithms=[ALGORITHM])
    assert payload["sub"] == "42"
    assert payload["exp"] - payload["iat"] == 5 * 60


def test_access_token_carries_the_role():
    key = settings.access_token_secret_key
    assert jwt.decode(create_access_token(1), key, algorithms=[ALGORITHM])["role"] == "user"
    admin = create_access_token(1, role="admin")
    assert jwt.decode(admin, key, algorithms=[ALGORITHM])["role"] == "admin"


def test_access_token_round_trip_returns_user_id():
    assert decode_access_token(create_access_token(42)) == 42


def test_expired_access_token_is_rejected():
    with pytest.raises(jwt.ExpiredSignatureError):
        decode_access_token(create_access_token(1, now=datetime.now(UTC) - timedelta(minutes=6)))


def test_access_token_just_inside_its_lifetime_is_accepted():
    assert decode_access_token(create_access_token(1, now=datetime.now(UTC) - timedelta(minutes=4))) == 1


# ---------- refresh token ----------


def test_refresh_token_is_a_jwt_that_lives_seven_days():
    token = create_refresh_token(42)
    assert token.count(".") == 2  # header.payload.signature
    payload = jwt.decode(token, settings.refresh_token_secret_key, algorithms=[ALGORITHM])
    assert payload["sub"] == "42"
    assert payload["exp"] - payload["iat"] == 7 * 24 * 60 * 60


def test_refresh_token_round_trip_returns_user_id():
    assert decode_refresh_token(create_refresh_token(42)) == 42


def test_expired_refresh_token_is_rejected():
    eight_days_ago = datetime.now(UTC) - timedelta(days=8)
    with pytest.raises(jwt.ExpiredSignatureError):
        decode_refresh_token(create_refresh_token(1, now=eight_days_ago))


def test_refresh_tokens_issued_at_the_same_moment_are_still_different():
    now = datetime.now(UTC)
    tokens = {create_refresh_token(1, now=now) for _ in range(50)}
    assert len(tokens) == 50  # the jti claim makes each one unique


def test_refresh_token_hash_is_stable_and_not_the_token():
    token = create_refresh_token(1)
    assert hash_refresh_token(token) == hash_refresh_token(token)
    assert hash_refresh_token(token) != token
    assert len(hash_refresh_token(token)) == 64
    assert token not in hash_refresh_token(token)


def test_hash_covers_the_whole_token_not_just_a_prefix():
    token = create_refresh_token(1)
    assert hash_refresh_token(token) != hash_refresh_token(token[:-1] + ("A" if token[-1] != "A" else "B"))
    assert hash_refresh_token(token) != hash_refresh_token(token[:72])  # the first 72 bytes are not enough


# ---------- the two tokens use different keys ----------


def test_the_two_secret_keys_are_different():
    assert settings.access_token_secret_key != settings.refresh_token_secret_key


def test_access_token_is_not_accepted_as_a_refresh_token():
    with pytest.raises(jwt.InvalidSignatureError):
        decode_refresh_token(create_access_token(1))


def test_refresh_token_is_not_accepted_as_an_access_token():
    with pytest.raises(jwt.InvalidSignatureError):
        decode_access_token(create_refresh_token(1))


# ---------- tampering ----------


@pytest.mark.parametrize(
    ("create", "decode"),
    [(create_access_token, decode_access_token), (create_refresh_token, decode_refresh_token)],
)
def test_tampered_token_is_rejected(create, decode):
    token = create(1)
    tampered = token[:-2] + ("AA" if not token.endswith("AA") else "BB")
    with pytest.raises(jwt.InvalidTokenError):
        decode(tampered)


@pytest.mark.parametrize("decode", [decode_access_token, decode_refresh_token])
def test_token_signed_with_another_key_is_rejected(decode):
    payload = {"sub": "1", "exp": datetime.now(UTC) + timedelta(minutes=5)}
    forged = jwt.encode(payload, "x" * 40, algorithm=ALGORITHM)
    with pytest.raises(jwt.InvalidTokenError):
        decode(forged)


@pytest.mark.parametrize("decode", [decode_access_token, decode_refresh_token])
def test_unsigned_token_is_rejected(decode):
    unsigned = jwt.encode({"sub": "1", "exp": datetime.now(UTC) + timedelta(minutes=5)}, None, algorithm="none")
    with pytest.raises(jwt.InvalidTokenError):
        decode(unsigned)


@pytest.mark.parametrize(
    ("key_name", "decode"),
    [("access_token_secret_key", decode_access_token), ("refresh_token_secret_key", decode_refresh_token)],
)
def test_token_without_expiry_is_rejected(key_name, decode):
    no_expiry = jwt.encode({"sub": "1"}, getattr(settings, key_name), algorithm=ALGORITHM)
    with pytest.raises(jwt.InvalidTokenError):
        decode(no_expiry)
