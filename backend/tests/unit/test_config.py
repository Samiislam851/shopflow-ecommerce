from app.core.config import Settings


def make_settings(**values) -> Settings:
    # _env_file=None: ignore the developer's local .env
    return Settings(_env_file=None, database_url="sqlite://", **values)


def test_cors_is_disabled_by_default():
    assert make_settings().cors_origins == []


def test_cors_origins_are_split_on_commas():
    settings = make_settings(cors_origins="https://shop.example.com, https://admin.example.com,")
    assert settings.cors_origins == ["https://shop.example.com", "https://admin.example.com"]


def test_empty_cors_origins_string_means_disabled():
    assert make_settings(cors_origins="").cors_origins == []
