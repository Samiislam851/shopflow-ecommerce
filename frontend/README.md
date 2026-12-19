# ShopFlow Frontend

The storefront for ShopFlow, built with [Next.js](https://nextjs.org) (App Router), React, TypeScript and Tailwind CSS.

## Requirements

- Node.js and [Yarn](https://yarnpkg.com) (the lockfile is `yarn.lock`)

## Setup and run

From the `frontend` directory:

```bash
yarn install
yarn dev        # development server at http://localhost:3000
yarn build      # production build
yarn lint       # ESLint
yarn test       # Jest test
```

The backend API is documented in [`../backend/README.md`](../backend/README.md).

## Environment

Copy `.env.example` to `.env.local` (or `.env`) and set:

- `API_URL`: where the backend runs (default `http://127.0.0.1:8000/api/v1`).
- `ACCESS_TOKEN_SECRET_KEY`: **must equal the backend's** `ACCESS_TOKEN_SECRET_KEY`. `src/proxy.ts` uses it to check the login cookie before `/account`, `/wishlist` and `/admin` open. With a different value every login is rejected: the cookie is dropped and you land on the login page with a "session expired" notice (the server log says why). Restart `yarn dev` after changing it.

## Project structure

```
frontend/
├── src/
│   ├── app/                        # routes (App Router)
│   │   ├── layout.tsx              # root layout
│   │   ├── favicon.ico, icon.png, apple-icon.png   # browser tab and home-screen icons (cart mark)
│   │   ├── (storefront)/           # pages with the header and category navigation
│   │   │   ├── page.tsx            # home
│   │   │   ├── products/           # listing: page, loading, error
│   │   │   ├── cart/page.tsx
│   │   │   └── wishlist/page.tsx
│   │   └── (auth)/                 # pages with the centered auth layout
│   │       ├── layout.tsx
│   │       ├── login/page.tsx
│   │       └── register/page.tsx
│   ├── components/
│   │   ├── auth/                   # LoginForm, RegisterForm, AuthField, AuthShell, AuthPanel, AuthIllustration
│   │   ├── layout/                 # Header, HeaderActions, SearchBar, CategoryNavigation, Logo
│   │   ├── listing/                # ProductListingPage, ListingToolbar
│   │   ├── filters/                # FilterSidebar, FilterSection, PriceFilter, CheckboxFilter
│   │   ├── product/                # ProductCard, ProductGrid, ProductDetails, ProductImage, ProductPrice,
│   │   │                           # AddToCartButton, WishlistButton, WishlistView
│   │   ├── cart/                   # CartView
│   │   ├── home/                   # HeroCarousel, HomeBanner, FeaturedProducts
│   │   ├── common/                 # Pagination, SortDropdown, ViewToggle, Drawer, Breadcrumb, StateMessage, ...
│   │   └── icons/
│   ├── hooks/                      # use-cart, use-wishlist, use-product-query
│   └── lib/
│       ├── auth/                   # service.ts, validation.ts, redirect.ts
│       ├── products/               # service, query, types, categories, options
│       ├── store/create-store.ts   # small store (localStorage-backed when given a key: the cart)
│       └── format.ts
├── public/
│   ├── logo.png                    # full ShopFlow logo (transparent), used by components/layout/Logo.tsx
│   └── banners/
├── next.config.ts
└── package.json
```

Route groups in parentheses, `(storefront)` and `(auth)`, only choose the layout; they are not part of the URL.

## Login

Pages: `/login` and `/register`. Both use the `(auth)` layout.

### Files

| File | Role |
| --- | --- |
| `app/(auth)/login/page.tsx` | Sets the page title and renders `LoginForm` inside `Suspense`, because the form reads the URL. |
| `components/auth/LoginForm.tsx` | The form: reads the entered values, validates them, shows errors, disables the button while submitting, then navigates away. |
| `components/auth/AuthField.tsx` | A labelled input. It shows the error text, sets `aria-invalid` and `aria-describedby`, and gives password fields a show/hide toggle. |
| `lib/auth/validation.ts` | `validateLogin` and `validateRegister`. They return a field-to-message map, and an empty map means valid. |
| `lib/auth/redirect.ts` | `getSafeRedirect` and `withRedirect`: where to go after login. |
| `lib/auth/service.ts` | `login` and `register`: the only place that will talk to the API. |

### What happens on submit

1. `LoginForm` trims the email and runs `validateLogin`: the email must be present and look like an address, and the password must not be empty. There is no password length rule at login, matching the backend. If anything fails, the errors appear next to the fields and nothing is sent.
2. Otherwise the button shows "Logging in…" and `login(credentials)` runs.
3. On success, `router.replace(redirectTo)` sends the customer to the `?redirect=` target, or to `/` if there is none.

### Redirect after login

A protected action can send a visitor to `/login?redirect=/cart`. `getSafeRedirect` only accepts paths on this site. It rejects `//evil.com`, `https://evil.com`, backslashes, control characters, and `/login` or `/register` themselves (which would loop). Anything rejected falls back to `/`. `withRedirect` keeps the `redirect` value when moving between the login and register pages.

### Current status: not connected to the backend

`lib/auth/service.ts` is a stub. `login` and `register` wait half a second and resolve; they send no request, store no token, and the header's account button is disabled ("Sign in is coming soon"), so nothing links to `/login` yet. So today any valid-looking input "logs in". Because of that, `LoginForm` also has no error handling for a failed login yet.

The backend side is built. When the service is connected, it is the file to change:

| Backend behavior | What the frontend needs |
| --- | --- |
| `POST /api/v1/auth/login` with `{ "email", "password" }` returns `{ access_token, expires_in }` and sets an HttpOnly `refresh_token` cookie | Send the request with `credentials: "include"`. Keep the access token in memory, not in `localStorage`. |
| `401` `Invalid email or password` | Show the message on the form. |
| `422` for malformed input | Normally prevented by `validateLogin`. |
| Access token lasts 5 minutes | Call `POST /auth/refresh` before it expires, or after a `401`. Share one refresh request across tabs. |
| `POST /auth/logout` revokes the session | Call it on sign-out. |
| The frontend (`localhost:3000`) is a different origin from the API (`127.0.0.1:8000`) | Either list the frontend origin in the backend's `CORS_ORIGINS`, or proxy the API through the Next.js dev server. |

Full API details are in the backend README under "Auth API".

## Cart and wishlist

The cart is kept in the browser (`localStorage`, key `shopflow.cart`) through `lib/store/create-store.ts`. The wishlist is not: the account on the server is its only source of truth, and nothing is stored in the browser. After sign-in `AuthProvider` calls the small `GET /wishlist/summary` (count and saved product ids) for the header badge and the hearts. The full list (`GET /wishlist`) loads only when the wishlist page opens. Saving or removing updates the screen at once and sends one `PUT` or `DELETE`, with no refetch. A visitor who clicks a heart is sent to sign in; the product waits in `sessionStorage` (this tab only) and is saved right after sign-in, then they return to the same page.
