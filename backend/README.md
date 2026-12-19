# ShopFlow Backend

A minimal REST API built with [FastAPI](https://fastapi.tiangolo.com/) and SQLite (via SQLAlchemy).

## Requirements

- Python 3.11 or newer
- pip

## Setup

From the `backend` directory:

```bash
# 1. Create a virtual environment
python3 -m venv .venv

# 2. Activate it
source .venv/bin/activate          # macOS / Linux
# .venv\Scripts\activate           # Windows (cmd / PowerShell)

# 3. Install dependencies
pip install -r requirements.txt
```

## First-time setup

After installing dependencies (above), from `backend/`:

```bash
cp .env.example .env        # then set both token secret keys, see "Environment variables"
alembic upgrade head        # create the tables
python -m seeds.run         # optional: load sample products
```

## Run

```bash
uvicorn app.main:app --reload
```

The server starts at <http://127.0.0.1:8000>. `--reload` restarts it when you edit code; drop it outside development. Run it from `backend/` so the relative SQLite path in `DATABASE_URL` resolves there.

Interactive API docs: <http://127.0.0.1:8000/docs> (Swagger UI) and <http://127.0.0.1:8000/redoc>.

## Database schema

The SQLAlchemy models live in `app/models/`. The diagram below renders on GitHub and in most Markdown viewers.

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--o{ wishlists : saves
    users ||--o| carts : owns
    users ||--o{ email_jobs : triggers
    carts ||--o{ cart_items : contains
    products ||--o{ wishlists : "appears in"
    products ||--o{ cart_items : "appears in"
    products ||--o{ product_images : "has gallery"
    products ||--o{ product_variants : "comes in"
    products ||--o{ reviews : "receives"
    users ||--o{ reviews : writes
    product_variants |o--o{ product_images : "optional image of"

    users {
        int id PK
        string name "1 to 100 characters"
        string email UK
        string password_hash
        string role "user or admin, default user"
        datetime created_at
    }
    sessions {
        int id PK
        int user_id FK
        string token_hash UK
        datetime expires_at
        datetime revoked_at "nullable"
    }
    products {
        int id PK
        string name
        text description "nullable"
        string category "nullable"
        string brand "nullable"
        int price "whole taka, >= 0"
        int stock ">= 0"
        string image_url "nullable"
        datetime created_at
    }
    product_images {
        int id PK
        int product_id FK "unique with position"
        int variant_id FK "nullable, set null on delete"
        string url
        int position "0 = main image"
    }
    product_variants {
        int id PK
        int product_id FK "unique with name, color"
        string name "e.g. 128GB"
        string color "nullable"
        int price "nullable = product price, >= 0"
        int stock ">= 0"
        int position
    }
    reviews {
        int id PK
        int product_id FK
        int user_id FK "unique with product_id"
        int rating "1 to 5"
        text comment "nullable, max 1000 chars"
        datetime created_at
        datetime updated_at
    }
    wishlists {
        int id PK
        int user_id FK "unique with product_id"
        int product_id FK "unique with user_id"
        datetime created_at
    }
    carts {
        int id PK
        int user_id FK, UK
        datetime updated_at
    }
    cart_items {
        int id PK
        int cart_id FK "unique with product_id"
        int product_id FK "unique with cart_id"
        int quantity "> 0"
    }
    email_jobs {
        int id PK
        int user_id FK
        string recipient
        string status "pending, sent, failed"
        int attempts
        text error "nullable"
        datetime next_attempt_at "nullable"
        datetime created_at
    }
```

### Migrations (Alembic)

Schema changes are managed with [Alembic](https://alembic.sqlalchemy.org/). `migrations/env.py` reads `DATABASE_URL` from the environment / `.env` and compares the database against the models in `app/models/`. Run these from `backend/`:

```bash
# Apply all migrations (creates the tables)
alembic upgrade head

# After changing a model: generate a migration, then review the file in migrations/versions/
alembic revision --autogenerate -m "describe the change"

# Check that models and migrations agree (exits non-zero if a migration is missing)
alembic check

# Roll back the last migration / show the current revision / print the SQL without running it
alembic downgrade -1
alembic current
alembic upgrade head --sql
```

New models must be imported in `app/models/__init__.py`, or autogenerate will not see them. Always read the generated migration before applying it. Autogenerate can miss renames, which show up as a drop plus an add.

A `shopflow.db` created by the old single-file app (since removed) has an incompatible `products` table, so `alembic upgrade head` fails on it. Delete it first (`rm shopflow.db`) or point `DATABASE_URL` at a new file.

### Constraints

| Table        | Constraint                                          |
| ------------ | --------------------------------------------------- |
| `users`      | `email` is unique; `role` is `user` or `admin`      |
| `sessions`   | `token_hash` is unique (store a hash, never the raw token) |
| `wishlists`  | `(user_id, product_id)` is unique                   |
| `carts`      | `user_id` is unique, so each user has one cart      |
| `cart_items` | `(cart_id, product_id)` is unique; `quantity > 0`   |
| `products`   | `price >= 0` and `stock >= 0`                       |
| `product_images` | `(product_id, position)` is unique              |
| `product_variants` | `(product_id, name, color)` is unique; `stock >= 0`; `price` is null or `>= 0` |
| `reviews`    | `(user_id, product_id)` is unique (one review per user per product); `rating` is 1 to 5 |

### Delete behavior

- Deleting a **user** removes their sessions, wishlist entries, cart (and its items) and email jobs.
- Deleting a **cart** removes its items.
- Deleting a **product** removes it from wishlists and carts, and removes its images, variants and reviews.
- Deleting a **variant** keeps its images and detaches them from the variant (`variant_id` becomes null).
- Deleting a **user** also removes their reviews.

SQLite only enforces foreign keys when `PRAGMA foreign_keys=ON` is set on each connection. `app/core/database.py` does this.

Cart totals are not stored. Compute them from current product prices.

## Products API

Read-only. All routes are under `/api/v1` and need no authentication.

| Method | Path                          | Description                                  |
| ------ | ----------------------------- | -------------------------------------------- |
| GET    | `/api/v1/products`            | Search, filter, sort and paginate products   |
| GET    | `/api/v1/products/categories` | Distinct category names, sorted A to Z       |
| GET    | `/api/v1/products/{id}`       | One product, or 404 if it does not exist     |

### List products

`GET /api/v1/products`. Every parameter is optional. Each item includes `average_rating` (average of its review ratings to one decimal, `null` with no reviews) and `review_count`; the wishlist items carry them too.

| Param       | Default  | Rules                                                                              |
| ----------- | -------- | ---------------------------------------------------------------------------------- |
| `q`         | none     | Max 100 characters. Case-insensitive match on name or description. Leading and trailing spaces are ignored; `%` and `_` match literally |
| `category`  | none     | Exact match, as returned by `/categories`                                          |
| `min_price` | none     | Whole taka, 0 to 2147483647, inclusive                                             |
| `max_price` | none     | Whole taka, 0 to 2147483647, inclusive. Must not be less than `min_price`          |
| `in_stock`  | `false`  | `true` returns products that are in stock: any variant has stock, or, with no variants, `stock > 0`. `false` applies no filter |
| `sort`      | `newest` | `newest`, `price_asc`, `price_desc` or `name_asc`                                  |
| `page`      | `1`      | 1 to 2147483647. A page past the end returns an empty `items` list, not an error   |
| `page_size` | `12`     | 1 to 50                                                                            |

Filters combine with AND. Ties in the chosen sort are broken by `id`, so pages never repeat or skip a product.

**Price filter.** Send `min_price` and/or `max_price`, in whole taka. Each is optional on its own. The API has no price-bounds endpoint, so the UI should use two plain number inputs ("Min" and "Max") instead of a slider. The seeded catalog ranges from 44 to 17900.

**Response**

```json
{
  "items": [
    {
      "id": 56,
      "name": "Mini Portable Fan Y09",
      "description": "Mini Portable Fan Y09 by Non-Brand.",
      "category": "Fan & Ventilator",
      "brand": null,
      "price": 399,
      "stock": 25,
      "image_url": "https://rokbucket.rokomari.io/...",
      "created_at": "2026-12-17T19:03:02.602945"
    }
  ],
  "total": 4,
  "page": 1,
  "page_size": 2,
  "total_pages": 2
}
```

`total` counts all matches across pages. `total_pages` is `0` when nothing matches. `description`, `category`, `brand` and `image_url` can be `null` for incomplete products, so the UI should handle that. `price` is whole taka.

### Categories

`GET /api/v1/products/categories` returns a JSON array of strings. Products with no category are not included.

```json
["Camera and Accessories", "Computer Accessories", "Fan & Ventilator", "Security Essentials"]
```

### Get one product

`GET /api/v1/products/{id}` returns the fields of a list item (including `average_rating` and `review_count`) plus:

| Field | Meaning |
| --- | --- |
| `images` | Gallery, ordered by `position` (0 = main). Each has `url`, `position` and `variant_id` (null = shared by the whole product) |
| `variants` | `{id, name, color, price, stock}`, ordered by `position`. `price` is already resolved: the variant's own, or the product's when it has none |
| `wishlist_count` | How many users have the product on their wishlist (0 when nobody) |

**Stock.** With variants, `stock` (here and in the list) is the **sum of the variants' stock** and the product's own `stock` is ignored. Without variants it is the product's own `stock`. The price filter and sort use the product's `price` (treat it as the base price).

## Reviews API

| Method | Path | Auth | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/products/{id}/reviews?page=&page_size=` | none | 200, newest first, `page_size` 1 to 50 (default 10) | 404 unknown product |
| POST | `/api/v1/products/{id}/reviews` | role `user` | 201 | 404 unknown product; 409 already reviewed; 422 |
| GET | `/api/v1/products/{id}/reviews/mine` | role `user` | 200, your own review (to pre-fill an edit form) | 404 no review of yours |
| PUT | `/api/v1/products/{id}/reviews/mine` | role `user` | 200 | 404 no review of yours; 422 |
| DELETE | `/api/v1/products/{id}/reviews/mine` | role `user` | 204, also when there is nothing to delete | none |

Body for POST and PUT: `{"rating": 1-5, "comment": "optional, max 1000 chars"}`. Each review shows a masked `author` (for example `al***`), never the email. The one-review rule is enforced by the database.

The write endpoints need `Authorization: Bearer <access token>` from an account with role `user`. A signed-in `admin` gets **403** on them, but can read reviews and ratings like everyone else. Not signed in is **401** (see Protecting routes). The reviewer is always the token's user, never an id sent by the client.

Known limitation: a variant with no colour is not covered by the unique rule, because SQL treats NULLs as distinct. Variants are only created by the seed, so this cannot happen from the API.

### Errors

| Status | When                                                      | Body                                        |
| ------ | --------------------------------------------------------- | ------------------------------------------- |
| 404    | `/products/{id}` for an id that does not exist            | `{"detail": "Product not found"}`           |
| 422    | Any invalid query parameter, or an `{id}` that is not an integer from 1 to 2147483647 | `{"detail": [{"loc": [...], "msg": "..."}]}` |

For example `?sort=bad&page_size=99` returns 422 with one entry per bad parameter, and `?min_price=900&max_price=100` returns 422 with "min_price must not be greater than max_price".

### How search works

`q` is a plain substring search, run in the database:

```sql
WHERE (lower(name) LIKE '%' || lower(:q) || '%' ESCAPE '/')
   OR (lower(description) LIKE '%' || lower(:q) || '%' ESCAPE '/')
```

1. **Validate.** `ProductQuery` trims spaces and rejects text longer than 100 characters (422). A blank `q` means no search.
2. **Match.** A product matches when `q` appears anywhere in its name or its description, ignoring case. `%`, `_` and `/` in the user's text are escaped, so `q=50%` looks for the literal text `50%` and never acts as a wildcard.
3. **Combine.** The other filters (`category`, `min_price`, `max_price`, `in_stock`) are added with AND. `total` is counted on this filtered set, before pagination.
4. **Order and page.** The sort is applied (ties broken by `id`), then `LIMIT page_size OFFSET (page - 1) * page_size`.

Limits to know about:
- It matches the whole text as one phrase, not word by word. `q=mini fan` finds "Mini Fan X" but not "Mini Portable Fan". There is no ranking, typo tolerance or stemming.
- A search with a leading `%` cannot use an index, so every search scans the table. That is fine for a catalog of this size.
- SQLite's `lower()` only folds ASCII letters, so case-insensitivity does not extend to accented capitals.

### Example requests

```bash
# First page, default sort
curl "http://127.0.0.1:8000/api/v1/products"

# Search "fan" between 300 and 700 taka, in stock only, cheapest first, 2 per page
curl "http://127.0.0.1:8000/api/v1/products?q=fan&min_price=300&max_price=700&in_stock=true&sort=price_asc&page_size=2"

# One category, second page
curl "http://127.0.0.1:8000/api/v1/products?category=Fan%20%26%20Ventilator&page=2"

# Categories, then one product
curl "http://127.0.0.1:8000/api/v1/products/categories"
curl "http://127.0.0.1:8000/api/v1/products/1"
```

### How it is built

`api/v1/products.py` (routes) calls `services/product_service.py`, which calls `repositories/product_repository.py`. Each layer receives the next one through `Depends` in `api/dependencies.py`. Query parameters are validated by `ProductQuery` in `schemas/product.py`, so invalid input never reaches the service. Only the repository writes SQL.

## Wishlist API

| Method | Path | Auth | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/wishlist` | role `user` | 200, a list, newest first | 401, 403 |
| GET | `/api/v1/wishlist/summary` | role `user` | 200, `{"count": 2, "product_ids": [9, 7]}` (newest first, ids only) | 401, 403 |
| PUT | `/api/v1/wishlist/{product_id}` | role `user` | 204, also when already saved | 404 unknown product; 422 bad id |
| DELETE | `/api/v1/wishlist/{product_id}` | role `user` | 204, also when not saved | 422 bad id |

Each item is `{"product": {...}, "added_at": "...", "wishlist_count": 2}`. `wishlist_count` is how many users (you included) have that product saved. The product is read live, so `price` and `stock` (the variant total when the product has variants) are current on every request.

The list is private. The owner is always the access token's user, never an id sent by the client, and every query is filtered by that user. The no-duplicates rule is enforced by the database (`(user_id, product_id)` is unique), so saving twice, even in two overlapping requests, leaves one row. Admins have no wishlist and get **403**; not signed in is **401**.

## Auth API

Accounts use two JWTs: a short-lived **access token** and a long-lived, rotating **refresh token**. Each is signed with its own secret key, so a token of one kind is rejected where the other is expected.

| Token | Lifetime | Signed with | Where it travels |
| --- | --- | --- | --- |
| Access | 5 minutes | `ACCESS_TOKEN_SECRET_KEY` (HS256) | JSON response body. The client sends it as `Authorization: Bearer <token>` |
| Refresh | 7 days | `REFRESH_TOKEN_SECRET_KEY` (HS256) | `HttpOnly` cookie named `refresh_token`, never in the response body |

Both carry `sub` (the user id), `iat` and `exp`. The refresh token also carries a random `jti`, so every refresh token is unique even when two are issued in the same second.

| Method | Path | Body | Success | Errors |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | `{ "name", "email", "password" }` (`name` 1 to 100 characters, trimmed) | 201 + tokens | 409 email already registered; 422 invalid input |
| POST | `/api/v1/auth/login` | `{ "email", "password" }` | 200 + tokens | 401 `Invalid email or password`; 422 invalid input |
| POST | `/api/v1/auth/refresh` | none (uses the cookie) | 200 + tokens | 401 missing, invalid, expired or already used token |
| POST | `/api/v1/auth/logout` | none (uses the cookie) | 204, cookie cleared | none: always succeeds |
| GET | `/api/v1/auth/me` | none (`Authorization: Bearer <access token>`) | 200 `{id, name, email, role, created_at}`: the profile of the signed-in user | 401 missing, malformed, expired or invalid token, or the account no longer exists |

### Protecting routes

`get_current_user` (and the `CurrentUser` alias) in `app/api/dependencies.py` is a FastAPI dependency, not global middleware, so it guards only the routes that declare it. It verifies the access token's signature and expiry, loads the user, and returns it. Every failure is `401` with `WWW-Authenticate: Bearer`; a refresh token is rejected here because it is signed with the other key. Add it to a route with `user: CurrentUser`. To also restrict by role, use `require_role(Role.USER)` (see `CustomerUser`): not signed in is 401, wrong role is 403.

`/refresh` and `/logout` do not use it: they authenticate with the refresh cookie, so they still work after the access token has expired.

Limitation: access tokens are stateless, so after sign-out an already issued access token works until it expires (5 minutes at most). Only the refresh token is revoked.

Response body: `{ "access_token": "...", "token_type": "bearer", "expires_in": 300 }`, plus the `Set-Cookie` header.

### Login flow

```mermaid
sequenceDiagram
    participant C as Client
    participant R as api/v1/auth.py
    participant S as AuthService
    participant DB as users / sessions

    C->>R: POST /auth/login { email, password }
    R->>R: LoginRequest validates and lowercases the email (422 if invalid)
    R->>S: login(email, password)
    S->>DB: get_by_email(email)
    alt unknown email or wrong password
        S-->>C: 401 "Invalid email or password"
    else credentials match
        S->>DB: insert sessions row (SHA-256 of the new refresh token)
        S-->>R: access token + refresh token
        R-->>C: 200 { access_token, expires_in } + Set-Cookie refresh_token (HttpOnly)
    end
```

Example (the `-c` flag saves the cookie so a later call can use it):

```bash
curl -i -c cookies.txt -X POST http://127.0.0.1:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "ann@example.com", "password": "correct-horse"}'

# Wrong password or unknown email: 401 {"detail": "Invalid email or password"}
# Malformed email or body: 422
```

How it is built: `api/v1/auth.py` (routes, cookie handling) calls `services/auth_service.py`, which uses `repositories/user_repository.py` (find the user) and `repositories/session_repository.py` (store the session). Password hashing and token signing live in `core/security.py`; `AuthService` is wired through `Depends` in `api/dependencies.py`. For an unknown email, `login` still verifies the password against a dummy hash, so both failure cases take about the same time.

- **Email and password.** Emails are lowercased, so `Ann@x.com` and `ann@x.com` are one account. Passwords must be 8 to 128 characters and are stored as Argon2id hashes (`pwdlib`). Login gives the same 401 for an unknown email and a wrong password.
- **Storage.** Each login or registration creates a row in `sessions` (one per browser). The row holds the SHA-256 hash of the refresh token (`token_hash`), never the token itself. SHA-256 is used instead of bcrypt because the token is a signed JWT rather than a guessable password, and bcrypt ignores everything after 72 bytes.
- **Refresh checks.** `POST /auth/refresh` first verifies the JWT signature and expiry, then looks up the hash among sessions that are not revoked and not expired. A validly signed token that was never issued, or was already used, is rejected.
- **Rotation.** A successful refresh revokes the session behind the presented token and creates a new one, with a new token and a new 7-day expiry. A refresh token works once. The revoke is a single atomic `UPDATE ... WHERE revoked_at IS NULL`, so two simultaneous requests with the same token cannot both succeed.
- **Sign-out.** `POST /auth/logout` revokes the session behind the refresh token and clears the cookie. It always returns 204, so signing out twice or without a cookie is harmless. It ends only the current browser's session. Access tokens already issued stay valid until they expire (5 minutes).
- **Browsers.** Logging in from another browser creates a separate session, so refreshing in one browser does not affect the other.
- **Cookie.** `HttpOnly` (scripts cannot read it), `SameSite=Lax` (not sent on cross-site POSTs, which protects `/refresh` from CSRF), `Path=/api/v1/auth` (not sent with product requests) and `Secure` when `APP_ENV=production`. Responses carry `Cache-Control: no-store`.
- **Frontend.** Keep the access token in memory. Call `/auth/refresh` with `credentials: "include"` shortly before it expires, or after a 401. Cross-origin calls also need the frontend origin in `CORS_ORIGINS`. Share one refresh request across tabs: two tabs refreshing with the same token at once will see one succeed and one get 401.

- **Whitespace.** Emails and passwords are trimmed of surrounding whitespace on both register and login.
- **Sessions.** Revoked and expired `sessions` rows are kept; nothing deletes them.

Not built yet: refresh-token reuse detection, rate limiting, and the welcome email.

## Requirements coverage

How the backend covers `requirements.md`. "Frontend" means the API supports it but the work is in the UI, which is not built yet.

| Requirement | Covered by | Status |
| --- | --- | --- |
| Browse products | `GET /api/v1/products` | Covered |
| Search by name or description | `q` on the list endpoint | Covered |
| Filter by category | `category`; the options come from `GET /api/v1/products/categories` | Covered |
| Filter by price | `min_price`, `max_price` (whole taka) | Covered |
| Filter by availability | `in_stock=true` | Covered, but see the seed note below |
| Sort | `sort` = `newest`, `price_asc`, `price_desc`, `name_asc` | Covered |
| Navigate results | `page`, `page_size`, and `total`, `total_pages` in the response | Covered |
| View product details | `GET /api/v1/products/{id}` | Covered |
| Missing or incomplete product data | `description`, `category`, `image_url` are nullable in the response; the UI must show a fallback | Covered (API), frontend |
| Constrain queries, validate input | `ProductQuery`: max lengths, numeric bounds, sort whitelist, `page_size` max 50; invalid input returns 422 | Covered |
| Loading, empty, error and retry states | An empty result is `items: []` with `total: 0`; errors return 404 or 422 with a JSON body | Frontend |
| Overlapping search requests | Product endpoints are read-only and stateless, so repeating or overlapping them is safe; the UI must ignore stale responses | Frontend |
| Seed a varied catalog that demonstrates filters and several pages | 131 products, 7 categories, prices 44 to 17900, 11 pages at the default size. The 60 newest products have varied stock (5 sold out), so `in_stock` makes a visible difference | Covered |
| Cart: add, remove, quantities, costs | No cart API. The cart lives in the browser and the UI computes costs from each product's `price` | Frontend |
| Accounts: register, sign in, duplicate registration, password hashing, tokens | `POST /api/v1/auth/register`, `/login`, `/refresh`, `/logout` (see Auth API) | Covered (`GET /auth/me` and the `get_current_user` dependency protect routes) |
| Wishlist (private, no duplicates) | `GET /wishlist`, `PUT` and `DELETE /wishlist/{product_id}`, owner-only; unique `(user_id, product_id)` (see Wishlist API) | Covered |
| Welcome email, Gmail provider, fake provider | Not built | Not built |
| One Docker Compose command | Not built | Not built |
| Tests for products | `tests/api/test_products.py` and `tests/unit/test_product_service.py` | Covered |
| Tests for accounts, wishlist, email, frontend | `tests/api/test_auth.py`, `test_me.py`, `test_wishlist.py` | Accounts and wishlist covered; email and frontend not built |

## Tests

```bash
python -m pytest
```

Tests use an in-memory SQLite database and need no `.env` or external services.

Login, registration, refresh and logout are covered in `tests/api/test_auth.py`. The login tests check that a successful login starts a new session, that a wrong password and an unknown email get the same 401, that email case is ignored, and that malformed input returns 422. Password hashing and token signing are tested in `tests/unit/test_security.py`, and session lookup and revocation in `tests/integration/test_session_repository.py`.

## Seed data

Demo data lives in `seeds/data/`: electronics products (151, in 7 categories) in `products.json` and 5 demo users in `users.json`. Run the migrations first, then, from `backend/`:

```bash
python -m seeds.run
```

It seeds products, then users, then reviews, and prints how many of each it added. Every step is safe to run again: products are matched by name, users by email, and reviews by (user, product), so nothing is duplicated or overwritten. Prices are whole taka (BDT), floored, with no poisha. The first 71 products have a placeholder stock of 25; the other 60 have varied stock (5 of them 0, so `in_stock=true` hides them). `image_url` links to images hosted on rokomari.com.

### Demo users

| Name | Email |
| --- | --- |
| Ayesha Rahman | `ayesha@example.com` |
| Tanvir Hasan | `tanvir@example.com` |
| Nusrat Jahan | `nusrat@example.com` |
| Rafiq Ahmed | `rafiq@example.com` |
| Mitu Akter | `mitu@example.com` |

All five sign in with the password `Password123!` (the constant `DEMO_PASSWORD` in `seeds/users.py`). The password is hashed with Argon2id when seeded; the JSON file holds no password. They are ordinary `user` accounts. This password is for local demos only: do not seed these accounts into a real deployment.

### Demo reviews and ratings

Every product gets 2 to 5 reviews, each from a different demo user (the database allows one review per user per product). Ratings lean positive, as in a real catalogue: about 40% five-star, 30% four, 15% three, 10% two and 5% one. About 1 in 5 reviews is a rating with no comment, and review dates are spread over the last 150 days. The comments are generic phrases, not written about each product. Who reviews, the rating and the comment are all derived from the product name, so the same products always get the same reviews. With the current data this adds 525 reviews, an average of about 3.9 stars.

```
seeds/
├── data/
│   ├── products.json   # seed data, one file per dataset
│   └── users.json      # demo users (name and email)
├── products.py                     # seed_products(db): loads the JSON, inserts new rows
├── users.py                        # seed_users(db) and DEMO_PASSWORD
├── reviews.py                      # seed_reviews(db): generates the demo reviews
└── run.py                          # entry point: python -m seeds.run
```

Tests for the seeders are in `tests/integration/test_seeds.py`.

## Project structure

```
backend/
├── app/
│   ├── main.py                  # FastAPI app: CORS, routers, error handlers
│   ├── api/
│   │   ├── dependencies.py      # Depends wiring for repositories and services
│   │   └── v1/
│   │       ├── products.py      # /products routes
│   │       └── auth.py          # /auth routes: register, login, refresh, logout
│   ├── core/
│   │   ├── config.py            # settings read from the environment / .env
│   │   ├── database.py          # engine, session, Base
│   │   ├── exceptions.py        # NotFoundError, ConflictError, UnauthorizedError
│   │   └── security.py          # Argon2id password hashing, JWT create/decode
│   ├── models/                  # SQLAlchemy models (user, session, product, wishlist, cart, email_job)
│   ├── schemas/
│   │   ├── product.py           # ProductQuery, ProductOut, ProductPage
│   │   └── auth.py              # RegisterRequest, LoginRequest, TokenResponse
│   ├── repositories/            # the only layer that writes SQL
│   │   ├── product_repository.py
│   │   ├── user_repository.py   # find or add a user
│   │   └── session_repository.py  # refresh-token sessions: add, look up, revoke
│   ├── services/
│   │   ├── product_service.py
│   │   └── auth_service.py      # register, login, refresh (rotation), logout
│   └── workers/                 # empty so far
├── migrations/                  # Alembic
├── seeds/                       # seed data and loader
├── tests/
│   ├── api/                     # test_auth.py, test_products.py
│   ├── unit/                    # test_security.py, test_config.py, test_product_service.py
│   ├── integration/             # test_session_repository.py
│   └── conftest.py
├── alembic.ini
├── pytest.ini
├── requirements.txt
└── .env.example
```

Each request passes through the same layers: **route** (`api/v1`) → **schema** (validates input) → **service** (rules) → **repository** (SQL) → **model**. Login follows this path through `auth.py`, `LoginRequest`, `AuthService.login`, `UserRepository`, `SessionRepository`.

## Resetting the database

Stop the server, delete the SQLite file, then recreate it:

```bash
rm shopflow.db
alembic upgrade head
python -m seeds.run
```

## Environment variables

Configuration for the `app/` package is read from environment variables, with `.env` as a local fallback (see `app/core/config.py`). Real environment variables win over `.env`.

```bash
cp .env.example .env
```

| Variable       | Required | Default       | Description                                                       |
| -------------- | -------- | ------------- | ----------------------------------------------------------------- |
| `DATABASE_URL` | yes      | none          | SQLAlchemy URL, e.g. `sqlite:///./shopflow.db` or a PostgreSQL URL |
| `APP_ENV`      | no       | `development` | `development`, `test` or `production`                             |
| `CORS_ORIGINS` | no       | empty         | Comma-separated browser origins allowed by CORS. Empty disables CORS |
| `ACCESS_TOKEN_SECRET_KEY`  | yes | none    | Signs access tokens. At least 32 characters; generate with `openssl rand -hex 32` |
| `REFRESH_TOKEN_SECRET_KEY` | yes | none    | Signs refresh tokens. At least 32 characters, and must differ from the access key |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | no | `5`   | Access token lifetime in minutes                                  |
| `REFRESH_TOKEN_EXPIRE_DAYS`   | no | `7`   | Refresh token lifetime in days                                    |
| `DEBUG`        | no       | `false`       | Log SQL statements when `true`                                    |

The app refuses to start if `DATABASE_URL` or either token secret key is missing or too short, or if the two keys are equal. `.env` is gitignored; commit only `.env.example`.

**CORS:** in development leave `CORS_ORIGINS` empty, so no CORS headers are sent. In production set it to the frontend origin(s), e.g. `CORS_ORIGINS=https://shop.example.com`. Only listed origins are allowed, with credentials. A browser frontend on another origin in development needs either a dev-server proxy to this API or its origin listed here.
