from __future__ import annotations

from datetime import UTC, datetime
from enum import StrEnum
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.cart import Cart
    from app.models.email_job import EmailJob
    from app.models.session import Session
    from app.models.review import Review
    from app.models.wishlist import Wishlist


class Role(StrEnum):
    USER = "user"
    ADMIN = "admin"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    # Registration always creates "user"; there is no API to change a role.
    role: Mapped[Role] = mapped_column(
        # Stored as the values ("user", "admin"), not the member names, in a plain
        # VARCHAR with a CHECK built from the enum: SQLite has no native enum type.
        Enum(
            Role,
            native_enum=False,
            create_constraint=True,
            name="ck_users_role",
            length=20,
            values_callable=lambda roles: [role.value for role in roles],
        ),
        default=Role.USER,
        server_default=Role.USER.value,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )

    sessions: Mapped[list[Session]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    reviews: Mapped[list[Review]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    wishlist_items: Mapped[list[Wishlist]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    cart: Mapped[Cart | None] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
        uselist=False,
    )
    email_jobs: Mapped[list[EmailJob]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
