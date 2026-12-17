from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

ProductSort = Literal["newest", "price_asc", "price_desc", "name_asc"]

# Largest accepted integer input. Keeps values far below SQLite's 64-bit limit,
# which would otherwise raise an error (HTTP 500) at the database.
MAX_INT = 2_147_483_647


class ProductQuery(BaseModel):
    """Validated query parameters for GET /products."""

    model_config = ConfigDict(str_strip_whitespace=True)

    q: str | None = Field(default=None, max_length=100)
    category: str | None = Field(default=None, max_length=100)
    min_price: int | None = Field(default=None, ge=0, le=MAX_INT)
    max_price: int | None = Field(default=None, ge=0, le=MAX_INT)
    in_stock: bool = False
    sort: ProductSort = "newest"
    page: int = Field(default=1, ge=1, le=MAX_INT)
    page_size: int = Field(default=12, ge=1, le=50)

    @model_validator(mode="after")
    def check_price_range(self) -> "ProductQuery":
        if (
            self.min_price is not None
            and self.max_price is not None
            and self.min_price > self.max_price
        ):
            raise ValueError("min_price must not be greater than max_price")
        return self


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None
    category: str | None
    price: int
    stock: int
    image_url: str | None
    created_at: datetime


class ProductPage(BaseModel):
    items: list[ProductOut]
    total: int
    page: int
    page_size: int
    total_pages: int
