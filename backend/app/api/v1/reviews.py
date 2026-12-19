from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query

from app.api.dependencies import CustomerUser, get_review_service
from app.schemas.product import MAX_INT
from app.schemas.review import ReviewIn, ReviewOut, ReviewPage
from app.services.review_service import ReviewService

router = APIRouter(prefix="/products/{product_id}/reviews", tags=["reviews"])

ReviewServiceDep = Annotated[ReviewService, Depends(get_review_service)]
ProductId = Annotated[int, Path(ge=1, le=MAX_INT)]


@router.get("", response_model=ReviewPage)
def list_reviews(
    product_id: ProductId,
    service: ReviewServiceDep,
    page: Annotated[int, Query(ge=1, le=MAX_INT)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50)] = 10,
):
    return service.list_reviews(product_id, page, page_size)


@router.post("", response_model=ReviewOut, status_code=201)
def create_review(
    product_id: ProductId, data: ReviewIn, user: CustomerUser, service: ReviewServiceDep
):
    return service.create(product_id, user.id, data)


@router.get("/mine", response_model=ReviewOut)
def get_my_review(product_id: ProductId, user: CustomerUser, service: ReviewServiceDep):
    return service.get_mine(product_id, user.id)


@router.put("/mine", response_model=ReviewOut)
def update_my_review(
    product_id: ProductId, data: ReviewIn, user: CustomerUser, service: ReviewServiceDep
):
    return service.update(product_id, user.id, data)


@router.delete("/mine", status_code=204)
def delete_my_review(product_id: ProductId, user: CustomerUser, service: ReviewServiceDep):
    service.delete(product_id, user.id)
