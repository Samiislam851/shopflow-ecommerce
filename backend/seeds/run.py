from app.core.database import SessionLocal
from seeds.products import seed_products
from seeds.reviews import seed_reviews
from seeds.users import seed_users


def main() -> None:
    with SessionLocal() as db:
        print(f"Seeded {seed_products(db)} products")
        print(f"Seeded {seed_users(db)} users")
        print(f"Seeded {seed_reviews(db)} reviews")


if __name__ == "__main__":
    main()
