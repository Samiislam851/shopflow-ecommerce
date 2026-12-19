# Authentication flow, from sign-in to sign-out

The diagrams render on GitHub and in most Markdown viewers.

## 1. The idea in one minute

After you sign in, the server gives you **two tokens**, like a day pass and a membership card:

| | Access token | Refresh token |
| --- | --- | --- |
| **Job** | Proves who you are on every request | Gets you a new access token when the old one expires |
| **Lifetime** | 5 minutes | 7 days |
| **Where it lives** | A plain browser cookie, `shopflow_at` (the API gets it in the `Authorization: Bearer ...` header) | An `HttpOnly` cookie. JavaScript cannot read it |
| **Stored on the server?** | No. The server just checks its signature | Yes, but only as a SHA-256 **hash** in the `sessions` table |
| **Carries** | `sub` (user id), `role`, `iat`, `exp` | `sub`, `iat`, `exp`, a unique `jti` |
| **Signed with** | `ACCESS_TOKEN_SECRET_KEY` | `REFRESH_TOKEN_SECRET_KEY` (a different key) |

Why two? A stolen access token stops working in 5 minutes. The long-lived refresh token is never exposed to page scripts, and it can be revoked on the server.

The backend sections (2 to 7) describe the API. Section 8 describes how the frontend uses it.

## 2. The whole journey

```mermaid
sequenceDiagram
    actor U as User / Browser
    participant A as FastAPI
    participant D as Database

    Note over U,D: 1. Sign in (register or login)
    U->>A: POST /auth/login (email, password) [register also sends name]
    A->>D: find user, check password hash
    A->>D: save session (hash of refresh token)
    A-->>U: access token in body, refresh token in HttpOnly cookie

    Note over U,D: 2. Use the app (within 5 minutes)
    U->>A: GET /auth/me, POST a review, ... (Bearer access token)
    A->>A: check signature and expiry
    A->>D: load the user
    A-->>U: 200 with the data

    Note over U,D: 3. Access token expires
    U->>A: GET /auth/me (old access token)
    A-->>U: 401
    U->>A: POST /auth/refresh (cookie is sent automatically)
    A->>D: revoke old session, create a new one
    A-->>U: new access token + new refresh cookie
    U->>A: retry the request (new access token)
    A-->>U: 200

    Note over U,D: 4. Sign out
    U->>A: POST /auth/logout (cookie)
    A->>D: revoke the session
    A-->>U: 204, cookie cleared
```

## 3. How a protected request is checked

Routes such as `GET /auth/me` and the review writes use the `get_current_user` dependency. Any failure is a `401`.

```mermaid
flowchart TD
    R[Request arrives] --> H{"Authorization: Bearer header present?"}
    H -- no --> X[401]
    H -- yes --> S{"Signature valid, using the access key?"}
    S -- no --> X
    S -- yes --> E{"Token expired?"}
    E -- yes --> X
    E -- no --> U{"User still exists in the database?"}
    U -- no --> X
    U -- yes --> OK["Run the route with the user"]
```

A refresh token sent here fails at the signature step, because it was signed with the other key.

The `role` inside the token is only a hint for the frontend proxy (8.10). The API never trusts it: `get_current_user` loads the user from the database, so a changed role applies to the API at once, while the token's copy can be up to 5 minutes old.

## 4. Refreshing: the refresh token is used once

Every refresh gives you a **new** refresh token and kills the old one (rotation).

```mermaid
flowchart TD
    A[POST /auth/refresh with cookie] --> C{"Cookie present?"}
    C -- no --> X[401]
    C -- yes --> V{"Valid refresh JWT, not expired?"}
    V -- no --> X
    V -- yes --> L{"Its hash is an active session in the database?"}
    L -- "no: revoked, expired or unknown" --> X
    L -- yes --> R["Revoke that session"]
    R --> N["Create a new session and new tokens"]
    N --> O["200: new access token, new refresh cookie"]
```

Using an old refresh token a second time returns `401`. The revoke step is a single atomic database update, so two requests racing with the same token cannot both succeed.

## 5. Sign-in details

```mermaid
flowchart LR
    subgraph Register
        R1["POST /auth/register (name, email, password)"] --> R2{"Email already used?"}
        R2 -- yes --> R3[409]
        R2 -- no --> R4["Create user with Argon2 password hash"]
        R4 --> T["201 + tokens"]
    end
    subgraph Login
        L1["POST /auth/login"] --> L2{"Email and password match?"}
        L2 -- no --> L3["401 Invalid email or password"]
        L2 -- yes --> T2["200 + tokens"]
    end
```

- The email is trimmed and lowercased on both routes. Registering also needs a `name` (1 to 100 characters, trimmed).
- Every new account gets the role `user`. There is no API to change a role, and the role is not inside the tokens: it is only returned by `GET /auth/me`.
- Login gives the same `401` for an unknown email and a wrong password, so nobody can use it to find out which emails are registered.
- Passwords are 8 to 128 characters and are stored only as an Argon2 hash.

## 6. Sign-out

```mermaid
flowchart LR
    A["POST /auth/logout"] --> B{"Cookie holds an active session?"}
    B -- yes --> C["Revoke the session"]
    B -- no --> D["Nothing to revoke"]
    C --> E["Clear cookie, return 204"]
    D --> E
```

Logout always returns `204`, so signing out twice is harmless. It only affects the browser that sent the cookie. Other devices stay signed in.

## 7. Which route uses which credential

| Route | Needs | Why |
| --- | --- | --- |
| `POST /auth/register`, `/auth/login` | Nothing (email and password in the body) | These are how you get tokens |
| `POST /auth/refresh` | The refresh cookie | It must work after the access token has expired |
| `POST /auth/logout` | The refresh cookie (optional) | It must work even when the access token has expired |
| `GET /auth/me` | Access token | Your profile |
| Review `GET /mine`, `POST`, `PUT`, `DELETE` | Access token of a `user` (admins get 403) | Only customers write reviews |
| Wishlist `GET`, `PUT`, `DELETE` | Access token of a `user` (admins get 403) | Private to its owner |
| Products, review `GET` | Nothing | Public |

## 8. The frontend side

### 8.1 Where the session lives

| Data | Where | Why |
| --- | --- | --- |
| Access token | Cookie `shopflow_at` (`Path=/`, `SameSite=Lax`, `Secure` on https, 7 days). Not `HttpOnly` | Readable by plain code such as the axios interceptors, survives a reload, a new tab keeps the session, and the Next server receives it on page requests so `proxy.ts` can protect routes |
| User (`id`, `name`, `email`, `role`, `created_at`), role and sign-in status | React Context (`AuthProvider`), in memory | Components read them with `useAuth()`. They are always loaded fresh from `GET /auth/me`, so a changed role or a deleted account shows up at once |
| Refresh token | `HttpOnly` cookie set by the backend | JavaScript never sees it |

The cookie outlives the 5-minute token on purpose: an expired token must still be there so the browser can renew it with the refresh token. The expiry time is read from the token's own `exp` claim.

The session is split in two because Context can only be read inside components, while the token must also be read by plain functions (the axios interceptors and the refresh queue):

- **Plain module** (`lib/auth/session.ts`): owns the token cookie and the refresh queue. No React.
- **`AuthProvider`** (one component in the root layout): owns the user, the role and the status (`loading`, `authenticated` or `unauthenticated`). It calls into the module, and the module tells it when the session has expired.

Components read the state with `useAuth()`. While a component hydrates, `useAuth()` returns `loading` (it checks with `useSyncExternalStore`, whose server snapshot is `false`), so the first render always matches the server HTML. Without that, a user that arrived before a late-hydrating part of the page caused a React hydration error (#418).

Next forwards `/api/v1/*` to the backend, so the browser only ever talks to its own origin. That means no CORS setup, and the refresh cookie (`Path=/api/v1/auth`) is first-party.

### 8.2 Signing in and registering

1. The form validates the input (the register form also asks for a name) and disables its submit button while the request runs, so a double submit is ignored.
2. It calls `POST /auth/login` or `/auth/register`.
3. On success the token is saved to the `shopflow_at` cookie (the backend has already set the refresh cookie), then `GET /auth/me` loads the user into the provider, which sets `status = authenticated`.
4. The browser goes to the `?redirect=` page if there is a safe one (same-site paths only), otherwise to the home page.
5. Errors become messages on the form: `401` "Invalid email or password", `409` "email already registered", `422` field errors (for example a missing name).

Opening `/login` or `/register` while signed in sends you away.

### 8.3 Opening the site, or a new tab

The provider starts in the `loading` state on the server and on the first browser render, so the two always match. After mounting it reads the token and loads the user:

```mermaid
flowchart TD
    A[AuthProvider mounts: status = loading] --> B[Read the shopflow_at cookie]
    B --> C{"Token found?"}
    C -- no --> D["status = unauthenticated"]
    C -- yes --> E["GET /auth/me through the api client"]
    E --> G{"Answer"}
    G -- "200" --> H["status = authenticated, user and role set"]
    G -- "401" --> I["Refresh flow (8.4); if that fails, status = unauthenticated"]
```

No refresh call is made on page load unless the stored token is already expired or `/auth/me` returns a `401`. The user is not stored in the browser, so the profile and role are always the server's current answer.

### 8.4 Every request, and the refresh queue

All calls to protected routes go through one axios instance, `api`, with two interceptors. The request interceptor asks `getValidToken()` for a token and adds it as `Authorization: Bearer ...`. The response interceptor handles a `401` (below). Calls that need no token (login, register, refresh, logout) use a second, plain instance, `http`, so a refresh can never trigger another refresh. Both have a 15 second timeout.

```mermaid
flowchart TD
    A["api request"] --> B["request interceptor: getValidToken()"]
    B --> C{"Stored token valid? (10 s margin)"}
    C -- yes --> F["Send with Authorization: Bearer"]
    C -- no --> D{"A refresh already running?"}
    D -- yes --> W["Wait for that same refresh"]
    D -- no --> R["Start one POST /auth/refresh and remember its promise"]
    R --> W
    W --> S{"Refresh succeeded?"}
    S -- yes --> F
    S -- no --> X["Reject every waiting request, clear the session"]
    F --> G{"Response"}
    G -- "401" --> B2["Join the shared refresh once, then retry once"]
    G -- other --> OK["Return the response"]
    X --> L["Go to /login?redirect=current page, with a 'session expired' message (once)"]
```

- **One refresh at a time.** The refresh promise is kept in a variable, so ten requests that find an expired token cause one `POST /auth/refresh`. The others queue behind it and continue with the new token.
- **If the refresh fails,** all queued requests fail together. The session is cleared and the user is sent to the login page once, not once per request.
- **Retry once.** A request that still gets `401` after a successful refresh is not retried again.
- On success the backend sets the new refresh cookie and returns the new access token, which is saved to the cookie.

### 8.5 Several tabs

Refresh tokens are single-use, so two tabs refreshing at the same moment would make the second get `401` and sign the user out. To prevent that, the refresh runs inside the browser's `navigator.locks`:

```mermaid
sequenceDiagram
    participant T1 as Tab 1
    participant T2 as Tab 2
    participant L as navigator.locks
    participant A as FastAPI

    T1->>L: request lock "shopflow-refresh"
    T2->>L: request lock "shopflow-refresh" (waits)
    L-->>T1: granted
    T1->>A: POST /auth/refresh
    A-->>T1: new tokens
    T1->>T1: save to the cookie, release lock
    L-->>T2: granted
    T2->>T2: re-read the cookie: token is fresh, skip the call
```

Cookies have no change event, so the tabs tell each other through a `BroadcastChannel` (`shopflow-auth`); `AuthProvider` listens to it. When the cookie is gone after a message (sign-out in another tab), the tab sets `unauthenticated`. When a token appeared (sign-in), it loads the user from `/auth/me`. A refreshed token changes nothing visible, because every request reads the cookie at the moment it is sent.

### 8.6 Signing out

```mermaid
flowchart LR
    A["Sign out clicked"] --> B["POST /auth/logout (cookie)"]
    B --> C["Delete the cookie, provider sets status = unauthenticated and clears the user"]
    B -- "request fails" --> C
    C --> D["BroadcastChannel message: other tabs sign out too"]
    D --> E["Go to the home page"]
```

Signing out always clears the local session, even if the request fails. Per-account data kept in the browser, such as a saved wishlist, is cleared too, so switching accounts in one browser does not leak anything.

### 8.7 The header

Neither the server nor the first browser render knows who is signed in, so the first HTML is always the `loading` state, and the real state arrives after `/auth/me` answers. To avoid a visible flip on a fresh load or new tab:

- While the status is `loading`, the account button is a same-sized, non-clickable placeholder. Nothing shifts.
- After that it either links to `/login` or opens a menu with the user's name and email, **Account** and **Sign out**.
- The signed-out and signed-in versions use the same person icon, so there is nothing visible to flip.

Because the user is not stored locally, the placeholder lasts until `/auth/me` returns (one short request), not just until storage is read.

### 8.8 The account page

`/account` shows the user's name, email, role and join date (from `GET /auth/me`). Signed out, it never renders: `proxy.ts` redirects to `/login?redirect=/account` first (8.10).

### 8.9 Frontend files

| File | Job |
| --- | --- |
| `next.config.ts` | Forwards `/api/v1/*` to the backend |
| `proxy.ts` | Checks the token cookie before `/account` and `/admin` render (8.10) |
| `lib/auth/session.ts` | The token cookie and its `BroadcastChannel`, the `api` and `http` axios instances with the interceptors, `getValidToken()`, the refresh queue, the cross-tab lock, and a hook the provider uses to hear about an expired session |
| `lib/auth/service.ts` | `login`, `register`, `logout`, `me`; turns errors into form messages |
| `components/auth/AuthProvider.tsx` | The Context: user, role, status, `signIn`, `signOut`; listens for the other tabs' messages; exposes `useAuth()` |
| `app/layout.tsx` | Wraps the app in `AuthProvider` |
| Login and register forms, header menu, `/account` page | The UI |

### 8.10 Protecting pages: `proxy.ts`

`proxy.ts` (called middleware before Next 16) runs on the server before a protected page renders. Because the access token is a cookie, the server receives it with the page request:

```mermaid
flowchart TD
    A["Request for /account or /admin"] --> B{"shopflow_at cookie present, signature valid?"}
    B -- no --> L["Redirect to /login?redirect=this page"]
    B -- yes --> C{"Path under /admin?"}
    C -- no --> OK["Render the page"]
    C -- yes --> D{"role in the token is admin?"}
    D -- yes --> OK
    D -- no --> H["Redirect to /"]
```

- **The signature is checked** with `jose` and the same `ACCESS_TOKEN_SECRET_KEY` the backend uses (a server-only variable, set in `frontend/.env.local`; see `.env.example`). A hand-made cookie, such as one that says `role: admin`, fails the check. This is why the role comes from the signed token and not from a separate cookie.
- **Expiry is not checked.** The cookie lasts 7 days but the token 5 minutes, so an expired token still passes. The page then opens, and the browser refreshes the token on its first API call. If the refresh cookie is dead too, the session-expired flow sends the user to login. Checking expiry in the proxy would sign out everyone who was away for more than 5 minutes.
- **It only decides which pages open.** The role in the token can be up to 5 minutes old, and the proxy cannot refresh a token. The API checks the token and the database role on every request (`require_role`), so a normal user who somehow reaches an admin page still gets `403` from every admin API.

## 9. What is stored where

| Place | Holds |
| --- | --- |
| `users` table | name, email, role (`user` or `admin`), Argon2 password hash |
| `sessions` table | one row per sign-in: SHA-256 hash of the refresh token, expiry, revoked time |
| Browser cookie | the refresh token (`HttpOnly`, `Path=/api/v1/auth`, 7 days) |
| Browser cookie `shopflow_at` | the access token (not `HttpOnly`, `Path=/`, 7 days) |
| React Context (memory only) | the user, role and sign-in status, reloaded from `/auth/me` on every page load |

A leaked database does not leak usable refresh tokens, because only hashes are stored.

## 10. Known limits

- **After sign-out, the access token still works until it expires** (5 minutes at most). Only the refresh token is revoked.
- **The access token is readable by page scripts.** A cookie that JavaScript can read is no safer than `localStorage` against a cross-site scripting (XSS) bug, which could steal it. It is also sent with every page request to our own site. The 5-minute lifetime limits the damage, and the long-lived refresh token stays in the `HttpOnly` cookie. Keeping both tokens in `HttpOnly` cookies would be safer, but it needs backend changes and CSRF protection. CSRF is not a risk for the API today because it only reads the `Authorization` header and ignores the cookie.
- **Two tabs refreshing at the same moment** are handled on the frontend by the `navigator.locks` lock (8.5). A browser without it would fall back to the old behaviour: one tab gets `401` and must sign in again.
- **First paint:** neither the server nor the first browser render knows the user, so the header shows a placeholder until `/auth/me` answers (8.7).
- **A session that is already dead when the page opens** (the refresh cookie expired while the token was still stored) signs you out quietly. Only a session that expires while you are using the site shows the "session expired" message.
- **The role in the browser is a convenience, not security.** The proxy trusts the signed role in the token, which can be 5 minutes old; the role shown in the UI comes from `/auth/me`. Anything admin-only must still check the role on the server.
- **The proxy lets expired tokens through** (8.10), so it enforces "was signed in", and the API enforces "is signed in".
- **Account data is loaded in the browser only.** Server-rendered pages could read the cookie now, but the user is still loaded through `/auth/me` in the browser.
- **No refresh-token reuse detection, no rate limiting and no welcome email yet.**
