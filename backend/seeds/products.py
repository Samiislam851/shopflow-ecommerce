import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Product

DATA_DIR = Path(__file__).parent / "data"


def seed_products(db: Session) -> int:
    """Insert electronics products that don't exist yet. Returns how many were added."""
    rows = json.loads((DATA_DIR / "products.json").read_text(encoding="utf-8"))
    existing = set(db.scalars(select(Product.name)))
    new = [Product(**row) for row in rows if row["name"] not in existing]
    db.add_all(new)
    db.commit()
    return len(new)
