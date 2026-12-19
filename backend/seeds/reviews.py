import hashlib
import random
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Product, Review, User
from seeds.users import load_demo_emails

# Mostly positive, like a real catalogue: 5 stars 40%, 4 stars 30%, 3 15%, 2 10%, 1 5%.
RATINGS = [5, 4, 3, 2, 1]
WEIGHTS = [40, 30, 15, 10, 5]

COMMENTS = {
    5: [
        "Excellent product, exactly as described.",
        "Great quality for the price. Highly recommended.",
        "Works perfectly and arrived well packed.",
        "Very happy with this purchase.",
    ],
    4: [
        "Good product overall, does what it should.",
        "Solid quality. Delivery was quick.",
        "Happy with it, just a small thing or two I'd improve.",
    ],
    3: [
        "It's okay. Does the job but nothing special.",
        "Average quality, fair for the price.",
    ],
    2: [
        "Not quite what I expected. Quality could be better.",
        "Works, but I had some issues with it.",
    ],
    1: [
        "Disappointed. Did not meet my expectations.",
        "Had problems from the start.",
    ],
}


def _rng_for(product: Product) -> random.Random:
    # hashlib, not hash(): Python randomises hash() per run, which would break repeatability.
    return random.Random(hashlib.sha256(product.name.encode()).digest())


def seed_reviews(db: Session) -> int:
    """Give every product 2 to 5 reviews from the demo users. Returns how many were added.

    The same products always get the same reviews. Safe to re-run: a (user, product) pair that
    already has a review is skipped, so real reviews are never overwritten.
    """
    users = list(db.scalars(select(User).where(User.email.in_(load_demo_emails())).order_by(User.id)))
    if not users:
        return 0

    reviewed = set(db.execute(select(Review.user_id, Review.product_id)))
    now = datetime.now(UTC)
    added = 0
    for product in db.scalars(select(Product).order_by(Product.id)):
        rng = _rng_for(product)
        for user in rng.sample(users, k=rng.randint(2, min(5, len(users)))):
            # Draw before the skip check, so the stream stays the same on a re-run.
            rating = rng.choices(RATINGS, WEIGHTS)[0]
            comment = rng.choice(COMMENTS[rating]) if rng.random() < 0.8 else None  # some rate only
            created_at = now - timedelta(days=rng.randint(1, 150), minutes=rng.randint(0, 1439))
            if (user.id, product.id) in reviewed:
                continue
            db.add(
                Review(
                    user_id=user.id,
                    product_id=product.id,
                    rating=rating,
                    comment=comment,
                    created_at=created_at,
                    updated_at=created_at,
                )
            )
            added += 1
    db.commit()
    return added
