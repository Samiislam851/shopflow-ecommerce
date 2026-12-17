import os

# Must be set before the app is imported: settings require DATABASE_URL.
os.environ.setdefault("DATABASE_URL", "sqlite://")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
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
