from datetime import datetime
from typing import Literal

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, model_validator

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
    brand: str | None
    price: int
    # With variants this is the sum of their stock (Product.available_stock).
    stock: int = Field(validation_alias=AliasChoices("available_stock", "stock"))
    image_url: str | None
    created_at: datetime
    # Filled from the reviews; None until the product has one.
    average_rating: float | None = None
    review_count: int = 0


class ProductImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    url: str
    position: int
    variant_id: int | None


class ProductVariantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    color: str | None
    # Resolved price: the variant's own, or the product's when it has none.
    price: int = Field(validation_alias=AliasChoices("effective_price", "price"))
    stock: int


class ProductDetail(ProductOut):
    images: list[ProductImageOut] = []
    variants: list[ProductVariantOut] = []
    # How many users have it on their wishlist.
    wishlist_count: int = 0


class ProductPage(BaseModel):
    items: list[ProductOut]
    total: int
    page: int
    page_size: int
    total_pages: int
