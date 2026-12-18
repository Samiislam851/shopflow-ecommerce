import pytest
from pydantic import ValidationError

from app.core.config import Settings


def make_settings(**values) -> Settings:
    # _env_file=None: ignore the developer's local .env
    values.setdefault("access_token_secret_key", "a" * 32)
    values.setdefault("refresh_token_secret_key", "r" * 32)
    return Settings(_env_file=None, database_url="sqlite://", **values)


def test_cors_is_disabled_by_default():
    assert make_settings().cors_origins == []


def test_cors_origins_are_split_on_commas():
    settings = make_settings(cors_origins="https://shop.example.com, https://admin.example.com,")
    assert settings.cors_origins == ["https://shop.example.com", "https://admin.example.com"]


def test_empty_cors_origins_string_means_disabled():
    assert make_settings(cors_origins="").cors_origins == []


def test_token_lifetimes_default_to_5_minutes_and_7_days(monkeypatch):
    # conftest pins these in the environment; remove them to see the code's own defaults
    monkeypatch.delenv("ACCESS_TOKEN_EXPIRE_MINUTES")
    monkeypatch.delenv("REFRESH_TOKEN_EXPIRE_DAYS")
    settings = make_settings()
    assert settings.access_token_expire_minutes == 5
    assert settings.refresh_token_expire_days == 7


@pytest.mark.parametrize("name", ["ACCESS_TOKEN_SECRET_KEY", "REFRESH_TOKEN_SECRET_KEY"])
def test_each_secret_key_is_required(monkeypatch, name):
    monkeypatch.delenv(name)  # conftest sets both for the app
    keys = {"access_token_secret_key": "a" * 32, "refresh_token_secret_key": "r" * 32}
    del keys[name.lower()]  # leave exactly this one out
    with pytest.raises(ValidationError):
        Settings(_env_file=None, database_url="sqlite://", **keys)


@pytest.mark.parametrize("field", ["access_token_secret_key", "refresh_token_secret_key"])
def test_each_secret_key_must_be_at_least_32_characters(field):
    with pytest.raises(ValidationError):
        make_settings(**{field: "short"})


def test_access_and_refresh_secret_keys_must_differ():
    with pytest.raises(ValidationError, match="must be different"):
        make_settings(access_token_secret_key="s" * 32, refresh_token_secret_key="s" * 32)


def test_cookie_secure_only_in_production():
    assert make_settings(app_env="production").cookie_secure is True
    assert make_settings(app_env="development").cookie_secure is False
