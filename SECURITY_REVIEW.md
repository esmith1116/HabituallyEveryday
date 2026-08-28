<!-- title: HabituallyEveryday Security Review -->

# HabituallyEveryday — Security Review

A full-codebase audit, not a diff review — every backend route, model, and middleware file read fresh against the code as it stands in production today. Findings are ordered by severity; what's already solid is listed too, since a security review that only lists problems undersells the real design work already in place.

## Findings

### 1. NoSQL query injection via unvalidated request body — High

**Where:** `src/routes/auth.routes.js`, both `/signup` and `/login`.

```js
const { email, password } = req.body;
...
const existing = await User.findOne({ email });   // signup
const user = await User.findOne({ email });        // login
```

`email` is taken straight from the JSON body and dropped into a Mongoose query filter with no type check. Express's JSON body parser will happily turn `{"email": {"$ne": null}, "password": "x"}` into a real object, so `email` here isn't guaranteed to be a string — it can be a MongoDB query operator. `User.findOne({ email: { "$ne": null } })` matches *any* user with a non-null email, not a specific one. This doesn't bypass the password check on its own (bcrypt still has to match against whichever document the operator selects), but it's a real injection surface — targeted operators like `$regex` can be used to enumerate emails character-by-character, and any future query that doesn't happen to have a bcrypt check backing it would be directly exploitable. This is CWE-943, and it's the one finding here that a scanner would flag automatically.

**Fix:** validate `typeof email === 'string'` (and `typeof password === 'string'`) before it touches a query — a one-line check ahead of the existing `!email || !password` guard closes it.

### 2. No rate limiting on auth endpoints — Medium

`/api/auth/login` and `/api/auth/signup` have no request throttling, no attempt counter, no lockout. An attacker with a list of emails can brute-force passwords at whatever rate the server allows. There's nothing app-specific making this low-risk — it's a plain gap.

**Fix:** something like `express-rate-limit` scoped to the auth router, or lean on whatever the hosting platform offers at the edge.

### 3. No password strength requirement — Medium

Signup only checks that a password was *provided* (`!password`), not that it's any good — `password: "a"` is accepted and hashed same as anything else.

**Fix:** a minimum length check (8+ is a reasonable floor) before hashing.

### 4. Signup reveals whether an email is already registered — Low

`{ "error": "email already in use" }` on a duplicate signup lets an attacker enumerate which emails have accounts on this app. Login intentionally avoids this exact pattern (`"invalid email or password"`, not `"no account with that email"`), but signup doesn't get the same treatment. Common in the wild and often accepted as a UX tradeoff — flagged for completeness, not urgency.

### 5. JWT verification doesn't pin an algorithm allowlist — Low

```js
const payload = jwt.verify(token, process.env.JWT_SECRET);
```

No `algorithms: ['HS256']` option. Modern `jsonwebtoken` blocks the classic `alg: none` attack by default, and there's no RSA public key anywhere in this app for an HS256/RS256 confusion attack to exploit — so this isn't a demonstrated hole today. It's a defense-in-depth gap: pinning the algorithm explicitly costs one line and removes the question entirely rather than relying on the library's current defaults staying that way.

## Already solid

- **Ownership scoping is a single query, not fetch-then-check.** Every habit/entry route uses `findOne({ _id, userId: req.user.id })` — one round trip, no window between checking ownership and acting on it.
- **Cross-account access returns 404, not 403** — doesn't confirm a resource exists to a caller who doesn't own it.
- **CORS fails loudly.** `app.js` throws at startup if `CORS_ORIGIN` is unset rather than falling back to the `cors` package's own wildcard default — a missing env var can't silently reopen the app to every origin.
- **Passwords are hashed with bcrypt** (10 salt rounds), never stored or logged in plain text.
- **`JWT_SECRET` has real entropy** — generated with `crypto.randomBytes(32)`, not a guessable string, and lives only in `.env`/hosting-dashboard env vars, never in git (`.gitignore` covers `.env*` in both the root and `client/`).
- **The error handler doesn't leak internals.** Mongoose validation/cast/duplicate-key errors get translated into clean messages; anything else logs server-side via `console.error` and returns a generic `"Internal server error"` — no stack traces reach the client.
- **`npm audit` is clean on the backend** — 0 vulnerabilities. The frontend has 2 known moderate/high advisories (a dev-server-only Vite/esbuild CSRF issue, and a React Router redirect/SSR-hydration CVE that doesn't apply here since this is a client-only SPA with no SSR and no user-controlled redirect targets) — already reviewed and consciously left unpatched rather than forcing a 3-major-version Vite bump or an unnecessary router migration.

## Accepted risk, not a gap

**MongoDB Atlas Network Access allows `0.0.0.0/0`.** Railway's outbound IP isn't fixed or knowable in advance, so a PaaS deployment can't use a single-IP allowlist. The database's actual access boundary is the connection credential (a strong, Atlas-generated password) plus TLS — not network-level IP restriction. This is documented in `ARCHITECTURE.md` as a deliberate deployment tradeoff, not an oversight.

**JWTs can't be revoked before they expire (7 days).** Logout clears the token client-side only; a stolen token remains valid until it naturally expires. This is the standard tradeoff of stateless JWT auth — the alternative (a server-side token blacklist or session store) would add real infrastructure for a habit tracker's threat model. Worth knowing, not worth building around here.
