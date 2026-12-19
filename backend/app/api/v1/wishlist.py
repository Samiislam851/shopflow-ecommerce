from typing import Annotated

from fastapi import APIRouter, Depends, Path

from app.api.dependencies import CustomerUser, get_wishlist_service
from app.schemas.product import MAX_INT
from app.schemas.wishlist import WishlistItem, WishlistSummary
from app.services.wishlist_service import WishlistService

router = APIRouter(prefix="/wishlist", tags=["wishlist"])

WishlistServiceDep = Annotated[WishlistService, Depends(get_wishlist_service)]
ProductId = Annotated[int, Path(ge=1, le=MAX_INT)]


@router.get("", response_model=list[WishlistItem])
def list_wishlist(user: CustomerUser, service: WishlistServiceDep):
    return service.list_items(user.id)


@router.get("/summary", response_model=WishlistSummary)
def wishlist_summary(user: CustomerUser, service: WishlistServiceDep):
    return service.summary(user.id)


@router.put("/{product_id}", status_code=204)
def add_to_wishlist(product_id: ProductId, user: CustomerUser, service: WishlistServiceDep):
    service.add(user.id, product_id)


@router.delete("/{product_id}", status_code=204)
def remove_from_wishlist(product_id: ProductId, user: CustomerUser, service: WishlistServiceDep):
    service.remove(user.id, product_id)
