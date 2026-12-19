from sqlalchemy import func, select

from app.core.security import verify_password
from app.models import Product, Review, User
from seeds.reviews import seed_reviews
from seeds.users import DEMO_PASSWORD, seed_users


def _add_products(db_session, count=12):
    db_session.add_all(Product(name=f"Seed Item {i}", price=100 + i, stock=5) for i in range(count))
    db_session.commit()


def _review_count(db_session):
    return db_session.scalar(select(func.count()).select_from(Review))


def test_seed_users_creates_demo_accounts_that_can_sign_in(db_session):
    assert seed_users(db_session) == 5

    users = list(db_session.scalars(select(User)))
    assert len(users) == 5
    assert all(u.name and u.email.endswith("@example.com") for u in users)
    assert all(verify_password(DEMO_PASSWORD, u.password_hash) for u in users)
    assert all(u.password_hash != DEMO_PASSWORD for u in users)


def test_seed_users_can_be_run_again(db_session):
    seed_users(db_session)
    assert seed_users(db_session) == 0
    assert db_session.scalar(select(func.count()).select_from(User)) == 5


def test_every_product_gets_two_to_five_valid_reviews(db_session):
    _add_products(db_session)
    seed_users(db_session)
    assert seed_reviews(db_session) > 0

    for product in db_session.scalars(select(Product)):
        reviews = list(db_session.scalars(select(Review).where(Review.product_id == product.id)))
        assert 2 <= len(reviews) <= 5
        assert len({r.user_id for r in reviews}) == len(reviews)  # one per user
        assert all(1 <= r.rating <= 5 for r in reviews)
        assert all(r.comment is None or r.comment.strip() for r in reviews)


def test_seed_reviews_can_be_run_again_without_duplicates(db_session):
    _add_products(db_session)
    seed_users(db_session)
    seed_reviews(db_session)
    before = _review_count(db_session)

    assert seed_reviews(db_session) == 0
    assert _review_count(db_session) == before


def test_seed_reviews_are_the_same_every_time(db_session):
    _add_products(db_session)
    seed_users(db_session)
    seed_reviews(db_session)
    first = sorted((r.product_id, r.user_id, r.rating, r.comment) for r in db_session.scalars(select(Review)))

    db_session.query(Review).delete()
    db_session.commit()
    seed_reviews(db_session)
    second = sorted((r.product_id, r.user_id, r.rating, r.comment) for r in db_session.scalars(select(Review)))
    assert first == second


def test_seed_reviews_does_not_touch_an_existing_review(db_session):
    _add_products(db_session, count=3)
    seed_users(db_session)
    user = db_session.scalars(select(User).order_by(User.id)).first()
    product = db_session.scalars(select(Product).order_by(Product.id)).first()
    db_session.add(Review(user_id=user.id, product_id=product.id, rating=1, comment="my own review"))
    db_session.commit()

    seed_reviews(db_session)

    mine = db_session.scalar(select(Review).where(Review.user_id == user.id, Review.product_id == product.id))
    assert (mine.rating, mine.comment) == (1, "my own review")


def test_seed_reviews_without_users_adds_nothing(db_session):
    _add_products(db_session, count=3)
    assert seed_reviews(db_session) == 0
