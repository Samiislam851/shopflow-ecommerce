import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Product, ProductImage, ProductVariant

DATA_DIR = Path(__file__).parent / "data"


def seed_products(db: Session) -> int:
    """Insert electronics products that don't exist yet. Returns how many were added.

    Safe to re-run: existing products get their brand filled in if empty, their gallery
    made to match the data file, and variants added if they have none.
    """
    rows = json.loads((DATA_DIR / "products.json").read_text(encoding="utf-8"))
    existing = {p.name: p for p in db.scalars(select(Product))}
    added = 0
    for row in rows:
        fields = {k: v for k, v in row.items() if k not in ("images", "variants")}
        product = existing.get(row["name"])
        if product is None:
            product = Product(**fields)
            db.add(product)
            added += 1
        elif product.brand is None:
            product.brand = fields.get("brand")

        # The cover image is the first gallery image unless the row lists its own.
        urls = row.get("images") or ([row["image_url"]] if row.get("image_url") else [])
        if [image.url for image in product.images] != urls:
            product.images.clear()
            db.flush()  # delete the old rows before inserting: (product_id, position) is unique
            product.images = [ProductImage(url=url, position=i) for i, url in enumerate(urls)]
        if not product.variants and row.get("variants"):
            product.variants = [
                ProductVariant(position=i, **variant) for i, variant in enumerate(row["variants"])
            ]
    db.commit()
    return added
