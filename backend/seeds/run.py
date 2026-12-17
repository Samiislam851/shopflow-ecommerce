from app.core.database import SessionLocal
from seeds.products import seed_products


def main() -> None:
    with SessionLocal() as db:
        print(f"Seeded {seed_products(db)} products")


if __name__ == "__main__":
    main()
