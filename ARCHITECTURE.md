<!-- title: HabituallyEveryday Architecture -->

# HabituallyEveryday — Architecture

A habit-tracking app: sign up, add habits, mark them done, watch a streak build. This document covers the system design, the data model, the API surface, the decisions worth defending, and how the whole thing is deployed.

## System overview

```mermaid
flowchart LR
    subgraph Browser
        R["React SPA<br/>(Vite build)"]
    end

    subgraph Vercel["Vercel — static hosting"]
        R
    end

    subgraph Railway["Railway — Node runtime"]
        E["Express API"]
    end

    subgraph Atlas["MongoDB Atlas"]
        DB[("users · habits · entries")]
    end

    R -- "fetch + JWT<br/>(api.js, one call site)" --> E
    E -- "mongoose" --> DB
    E -. "CORS_ORIGIN allow-lists<br/>the Vercel origin" .-> R
```

Two independently deployed services, no server-side rendering, no shared process. The frontend never talks to MongoDB directly — every read and write goes through the Express API, and every API call in the frontend goes through one function.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite + React Router 6 | Component reuse fits the habit-card pattern; Vite for a fast dev loop |
| Backend | Express 4 + Mongoose 8 | Minimal, unopinionated REST framework — no more scaffolding than a CRUD API needs |
| Database | MongoDB Atlas | Document shape matches the domain (a habit owning a list of check-ins) without join overhead |
| Auth | bcryptjs + jsonwebtoken | Self-issued JWT, not OAuth — no third-party identity provider involved |
| Testing | `node:test` + Supertest + `mongodb-memory-server` | Node 24 ships a capable built-in test runner; skips an extra framework dependency |
| Hosting | Vercel (frontend) + Railway (backend) | Static hosting for the SPA, a persistent Node process for the API |

## Data model

```mermaid
erDiagram
    USER ||--o{ HABIT : owns
    USER ||--o{ ENTRY : owns
    HABIT ||--o{ ENTRY : "checked in by"

    USER {
        string email UK
        string passwordHash
    }
    HABIT {
        string name
        string frequency "daily / weekly / custom"
        string_array targetDays
        ObjectId userId FK
    }
    ENTRY {
        ObjectId habitId FK
        date date
        boolean completed
        ObjectId userId FK
    }
```

Every `Habit` and `Entry` carries its own `userId`, redundant with going through `habitId` for entries, but deliberate: it means every query filters on `userId` directly, with no join or lookup required to enforce ownership.

**No derived fields are stored.** There's no `currentStreak` on `Habit` — streak length is computed client-side from the fetched entries every time the habit detail page loads (consecutive completed days ending today or yesterday). Storing it would mean keeping it in sync on every entry write; computing it at read time means it's never stale.

## API surface

All routes are prefixed `/api`. Auth routes are public; everything else requires a valid JWT and is scoped to the caller.

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/health` | public | liveness check |
| POST | `/auth/signup` | public | hashes password, returns `{ token, user }` |
| POST | `/auth/login` | public | verifies password, returns `{ token, user }` |
| POST | `/habits` | protected | validates `name` required, `frequency` enum |
| GET | `/habits` | protected | only the caller's habits |
| GET | `/habits/:id` | protected | 404 if missing *or* not owned |
| PUT | `/habits/:id` | protected | partial update, ownership-checked |
| DELETE | `/habits/:id` | protected | ownership-checked |
| GET | `/habits/:id/entries` | protected | entries for one owned habit |
| POST | `/habits/:id/entries` | protected | validates `date` required and well-formed |
| PUT | `/entries/:id` | protected | toggle `completed`, ownership-checked |
| DELETE | `/entries/:id` | protected | ownership-checked |

Every write returns a clean `400` with a message on bad input (missing name, bad frequency, malformed date) instead of a stack trace — a central error-handling middleware translates Mongoose `ValidationError`/`CastError` and duplicate-key errors into that shape.

## Auth flow

1. **Signup** — `bcrypt.hash(password, 10)`, store the hash, issue a JWT signed with `{ id, email }`.
2. **Login** — look up by email, `bcrypt.compare`, issue the same shape of token.
3. **Every protected request** — middleware reads `Authorization: Bearer <token>`, verifies it against `JWT_SECRET`, and attaches `req.user = { id, email }` before the route handler runs.
4. **Frontend** — the token lives in `localStorage`; `api.js` is the single place that calls `fetch`, and it attaches the `Authorization` header automatically. No component fetches on its own.

**Cross-account access returns `404`, not `403`.** If a valid token requests a habit it doesn't own, the API says "not found" — a `403` would confirm the resource exists at all, which is information an attacker with a stolen-but-valid token shouldn't get for free.

## Frontend structure

```
App
├─ Nav                     (active-state links, swaps Login/Signup ↔ Dashboard/Logout)
└─ Routes
   ├─ /login, /signup       (public)
   └─ /dashboard             (protected — bounces to /login if no stored token)
      ├─ HabitForm           (create)
      └─ HabitList
         └─ HabitCard        (mark done today, delete, link to detail)
            └─ /dashboard/habits/:id → HabitDetail
                                        (edit, streak, entry history)
```

`AuthContext` reads the stored token on first render (synchronous, so a page reload doesn't flash a redirect before the check completes), decodes it client-side for the user's email, and exposes `login`/`logout` to the tree. `ProtectedRoute` is the guard that turns "no token" into a redirect instead of a broken page.

## Decisions worth explaining

- **CORS fails loudly, not permissively.** `app.js` throws at startup if `CORS_ORIGIN` isn't set, rather than falling back to a default. The `cors` package's own default for an unset origin is wildcard (`*`) — a "safe-looking" fallback would have silently reopened the app to every origin the moment someone forgot to set the variable in a hosting dashboard.
- **JWT payload carries `email`, not just `id`.** One extra field means the frontend can show "Logged in as ___" by decoding the token itself, no second request needed.
- **`bcryptjs` over `bcrypt`.** Pure JS, no native build step — avoids a node-gyp/Windows compile dependency for one hashing call.
- **Ownership checks are single-query, not fetch-then-check.** `Habit.findOne({ _id, userId })` rather than `findById` followed by a manual owner comparison — one round trip, and no window where a check and an action could observe different state.
- **`node:test` over Jest.** Node 24 already ships a capable runner; skipped a ~300-package dependency for functionality already available.

## Deployment

| | Frontend | Backend |
|---|---|---|
| Host | Vercel | Railway |
| Stable URL | `habituallyeveryday-frontend-esmith1116s-projects.vercel.app` | `habitually-everyday-backend-production.up.railway.app` |
| Deploy method | `vercel deploy --prod` (direct upload) | `railway up` (direct upload) |
| Env vars | `VITE_API_BASE_URL` | `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `PORT` (Railway-injected) |

Notes for anyone touching this later:

- **Neither service auto-deploys on git push yet.** Both platforms' GitHub App integrations were never authorized on this account, so deploys are direct-upload via CLI (`railway up` / `vercel deploy --prod`) rather than triggered by `git push`. Connecting GitHub later (Settings → Source on Railway, Git Providers on Vercel) would restore auto-deploy.
- **Vercel's stable alias, not a per-deploy URL.** Every `vercel deploy --prod` mints a new hashed URL; the alias above always points at the latest one. `CORS_ORIGIN` on the backend is pinned to that stable alias for this reason — pinning it to a hashed URL would break after the next frontend deploy.
- **Atlas Network Access must allow `0.0.0.0/0`.** Railway's outbound IP isn't fixed or knowable in advance, so the usual single-IP allowlist doesn't work for a PaaS deploy. The app's real access boundary is the JWT + per-user ownership scoping, not network-level IP restriction.
- **`PORT` always comes from the environment with a local fallback** (`process.env.PORT || 5000`) — Railway assigns its own port at runtime; hardcoding one would have broken the deploy.
