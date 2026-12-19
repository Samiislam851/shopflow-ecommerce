from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.product import ProductOut


class WishlistSummary(BaseModel):
    """Just enough for the header badge and the heart on every product card."""

    count: int
    product_ids: list[int]


class WishlistItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    # The product is read live, so price and stock are always current.
    product: ProductOut
    added_at: datetime = Field(validation_alias="created_at")
    # How many users, you included, have this product on their wishlist.
    wishlist_count: int = 0
