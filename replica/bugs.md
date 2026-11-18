# Bug log: **Kovanel** (`clone/`)

All bugs reproduced during build and Playwright e2e testing, with root cause and verification status. **Open S1/S2 bugs: `0`.**

### BUG-001: Concurrent SQLite demo-seed race during `next build` parallel workers

- Severity: **S1**
- Flow / case: Build / prerender (`/inbox`, `/integrations`, `/knowledge`)
- Screen: Server build across workspace routes
- Build: pre-rebrand `0.1.0`  Browser / device: Node `v26.13.0` (`next build`)

Steps
1. Run `npm --prefix ./clone run build` on a fresh checkout where `ensureDemoSeed()` has not run yet.
2. Observe parallel Next.js static-generation workers invoking `requireWorkspaceSession()` simultaneously before `cookies()`.

Expected: Authenticated routes are marked dynamic per-request via `cookies()` and seeding is atomic across concurrent workers.
Actual: `SqliteError: UNIQUE constraint failed: operators.email` crashed static worker threads.
Evidence: `next build` stderr (`SQLITE_CONSTRAINT_UNIQUE` on `/inbox`, `/integrations`, `/knowledge`).
Suspected cause: `ensureDemoSeed()` ran before `readServerSession()` (`cookies()`) and lacked `ON CONFLICT(email) DO NOTHING` + `BEGIN IMMEDIATE` transaction serialization.
Status: **fixed** (`clone/lib/server-session.ts`, `clone/lib/auth.ts`, `clone/scripts/seed.ts` — verified by clean 59/59 `next build`).

---

### BUG-002: Cross-origin cookie loss (`127.0.0.1` -> `localhost`) and `Secure` flag on local `http://` during `next start`

- Severity: **S1**
- Flow / case: `F02` / `F02-H1` (Magic-link company signup -> `/name-company`)
- Screen: `S03` -> `/name-company`
- Build: `kovanel@0.1.0`  Browser / device: Headless Chromium (`1440×900`) on `http://127.0.0.1:4110`

Steps
1. Start production server locally via `next start -H 127.0.0.1 -p 4110` (`NODE_ENV=production` over `http://`).
2. Visit `http://127.0.0.1:4110/signup`, request a magic link, and click the verification link.
3. Submit company name on `/name-company`.

Expected: Session cookie stays on `127.0.0.1:4110`, works over local `http://`, and `/name-company` creates the company and redirects to `/dashboard`.
Actual: `new URL(destination, req.url)` redirected `127.0.0.1:4110` to `http://localhost:4110/name-company` while `Secure` was enabled under `NODE_ENV=production`, dropping the session cookie and returning `401`.
Evidence: Playwright failure in `F02-H1` (`Received string: "http://localhost:4110/name-company"`).
Suspected cause: Using `req.url` instead of the `Host` / `X-Forwarded-Proto` request headers and tying cookie `Secure` to `NODE_ENV` instead of `https:` / `SESSION_COOKIE_SECURE`.
Status: **fixed** (`clone/lib/auth.ts`, `clone/app/api/auth/magic-link/verify/route.ts` — verified by `F02-H1` passing in Playwright).

---

### BUG-003: Local magic-link verification link hidden under local `next start` when `RESEND_API_KEY` is unset

- Severity: **S2**
- Flow / case: `F02` / `F02-H1`
- Screen: `S03` (`/signup`)
- Build: `kovanel@0.1.0`  Browser / device: Chromium (`1440×900`)

Steps
1. Run `next start` locally without `RESEND_API_KEY`.
2. Request a magic link on `/signup`.

Expected: On loopback (`localhost` / `127.0.0.1`) when `delivery === "dev_local"`, surface the local verification link so self-hosted local operators are not locked out.
Actual: Gated on `NODE_ENV !== "production"`, hiding the loopback verification link under `next start`.
Evidence: Playwright `F02-H1` locator timeout on `Continue with local verification link`.
Status: **fixed** (`clone/app/api/auth/magic-link/request/route.ts`, `clone/app/api/auth/password/forgot/route.ts` — verified in Playwright).

---

### BUG-004: Unmapped `text-text-muted` Tailwind class on Milestone-1 UI components

- Severity: **S3**
- Flow / case: Design token audit (`ThemeToggle`, `Button`, `Input`)
- Screen: `S02`, `S03`
- Build: Milestone 1  Browser / device: Code & token review

Steps
1. Inspect `replica/design/tailwind.theme.js` (`colors.muted = "var(--color-text-muted)"`).
2. Inspect `ThemeToggle.tsx`, `Button.tsx`, and `Input.tsx` using `text-text-muted`.

Expected: All secondary text uses the mapped `text-muted` token class.
Actual: `text-text-muted` was not a defined Tailwind utility, falling back to inherited text color.
Status: **fixed** (`clone/components/ui/ThemeToggle.tsx`, `Button.tsx`, `Input.tsx` — verified by 0 `@axe-core/playwright` violations across 18 screens).
