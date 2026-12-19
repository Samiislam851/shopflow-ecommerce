from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.product import Product


class ProductVariant(Base):
    """One purchasable combination of a product, e.g. name="128GB", color="Black"."""

    __tablename__ = "product_variants"
    __table_args__ = (
        UniqueConstraint("product_id", "name", "color", name="uq_product_variants_product_name_color"),
        CheckConstraint("price IS NULL OR price >= 0", name="ck_product_variants_price_non_negative"),
        CheckConstraint("stock >= 0", name="ck_product_variants_stock_non_negative"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(100))
    color: Mapped[str | None] = mapped_column(String(50), default=None)
    # Whole taka. NULL means "same price as the product".
    price: Mapped[int | None] = mapped_column(default=None)
    stock: Mapped[int] = mapped_column(default=0)
    position: Mapped[int] = mapped_column(default=0)

    product: Mapped[Product] = relationship(back_populates="variants")

    @property
    def effective_price(self) -> int:
        return self.price if self.price is not None else self.product.price
