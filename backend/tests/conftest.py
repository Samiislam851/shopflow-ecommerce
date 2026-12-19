import os

# Must be set before the app is imported: settings require DATABASE_URL and the token keys.
os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("ACCESS_TOKEN_SECRET_KEY", "test-access-secret-key-0123456789-abcdef")
os.environ.setdefault("REFRESH_TOKEN_SECRET_KEY", "test-refresh-secret-key-9876543210-fedcba")
# Pin the settings the tests assume, so a developer's local .env cannot change the results.
os.environ.update(
    APP_ENV="development",
    DEBUG="false",
    CORS_ORIGINS="",
    ACCESS_TOKEN_EXPIRE_MINUTES="5",
    REFRESH_TOKEN_EXPIRE_DAYS="7",
)

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app
from app.models import Product


@pytest.fixture
def db_session():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )

    @event.listens_for(engine, "connect")
    def _foreign_keys_on(dbapi_connection, _record):  # same as the app's engine
        dbapi_connection.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)
    with sessionmaker(bind=engine, autoflush=False)() as session:
        yield session
    engine.dispose()


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def products(db_session):
    """30 generic items (A/B categories, stock 0-2) plus two hand-picked ones."""
    rows = [
        Product(
            name=f"Item {i:02d}",
            description=f"Generic item number {i}",
            category="A" if i % 2 else "B",
            price=i * 10,
            stock=i % 3,
        )
        for i in range(1, 31)
    ]
    rows += [
        Product(name="Action Camera", description="Waterproof 4K camera", category="Camera", price=5000, stock=4),
        # incomplete data: only the required columns
        Product(name="Mystery Box", price=100),
    ]
    db_session.add_all(rows)
    db_session.commit()
    return rows


@pytest.fixture
def make_user(db_session):
    """Create a user row directly; returns a callable giving the user's id."""
    from app.models import User

    def _make(email: str = "a@example.com", name: str = "Test User") -> int:
        user = User(name=name, email=email, password_hash="x")
        db_session.add(user)
        db_session.commit()
        return user.id

    return _make
