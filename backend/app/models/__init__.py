# Import every model so they register on Base.metadata (needed for create_all / Alembic).
from app.models.cart import Cart, CartItem
from app.models.email_job import EmailJob
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.product_variant import ProductVariant
from app.models.review import Review
from app.models.session import Session
from app.models.user import User
from app.models.wishlist import Wishlist

__all__ = [
    "Cart",
    "CartItem",
    "EmailJob",
    "Product",
    "ProductImage",
    "ProductVariant",
    "Review",
    "Session",
    "User",
    "Wishlist",
]
