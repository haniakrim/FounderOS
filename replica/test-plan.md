# Test plan: **Kovanel** (`clone/`)

Build: `kovanel@0.1.0`  Date: `2026-11-19`  Env: local (`http://127.0.0.1:4110`), SQLite WAL + seed data

| Case | Flow | Type | Steps | Expected | Auto | Result |
| --- | --- | --- | --- | --- | --- | --- |
| `F01-H1` | Sign in with email & password | happy | Open `/login`, enter `demo@workspace.test` + password, click `Sign in` | Session cookie set (`HttpOnly`), redirected to `/dashboard` (or `?next=`), 0 console errors, 0 axe violations | e2e | PASS |
| `F01-N1` | Sign in with wrong password | negative | Open `/login`, enter wrong password, submit | `401`, inline `role="alert"` message, no session cookie created | e2e | PASS |
| `F01-E1` | Password reset revokes active sessions | edge | Issue `forgot` token, call `resetPasswordWithToken`, test prior session token | Prior session invalidated immediately; new password authenticates | unit (`vitest`) | PASS |
| `F01-E2` | Auth rate limit | edge | Exceed sliding-window request limit on login/magic-link | `429` with `Retry-After` header | unit (`vitest`) | PASS |
| `F02-H1` | Magic-link signup -> name company -> workspace | happy | Open `/signup`, submit email, follow single-use verification link, enter company name, submit | Company + starter lanes + starter agents created, redirected to `/dashboard`, 0 axe violations | e2e | PASS |
| `F02-E1` | Single-use & 15-min TTL on magic link | edge | Replay consumed magic link or use after `901s` | Rejected (`null` / redirect to `/login?error=expired_link`) | unit (`vitest`) | PASS |
| `F02-E2` | Mobile viewport (`390×844`) | edge | Resize `/dashboard` to `390×844` | Responsive nav & cards readable without overflow | e2e | PASS |
| `F03-H1` | Open gated route while signed out | happy | Visit `/deals` without session cookie, then sign in | Redirected automatically to `/login?next=%2Fdeals`, returned to `/deals` post-login | e2e | PASS |
| `F04-H1` | Approval-gated agent run + execution | happy | Click `Start run` on review-gated agent, verify `awaiting_approval` banner, click `Approve & execute` | Run pauses until approved, then executes within step cap and records timeline events | e2e + unit | PASS |
| `F04-E1` | Double-start guard (`one_active_run_per_agent`) | edge | Trigger `startCompanyAgentRun` twice while run is `awaiting_approval` | Partial unique index prevents duplicate active run; existing active run returned | unit (`vitest`) | PASS |
| `F05-H1` | `Cmd+K` quick capture + JSON/CSV export | happy | Open Quick Capture, add client deal, fetch `/api/export` and `/api/export?format=csv&table=deals` | Deal saved in SQLite and present in both JSON archive and relational CSV | e2e | PASS |
| `F05-N1` | Second-user tenant isolation | negative | Operator B queries/mutates Operator A's deal, task, and export bundle | Empty lists on `GET`; `404` on foreign ID `PATCH` (no `403` enumeration leak); zero A rows in B export | unit (`vitest`) | PASS |
| `F05-H2` | Stripe webhook signature & replay idempotency | happy/edge | Send signed `checkout.session.completed` twice, plus tampered signature | Tampered rejected (`400`); first updates plan to `pro`; replay returns `{ duplicate: true }` with zero double write | unit (`vitest`) | PASS |
| `F05-H3` | GDPR permanent account deletion | happy | Click `Permanently delete account` on `/settings` | Operator, company, deals, tasks, and sessions cascade-deleted; redirected to `/signup?deleted=1` | e2e + unit | PASS |
| `F06-A1` | Full workspace screen & WCAG axe sweep | a11y | Visit all 15 authenticated screens + `/welcome`, `/pricing`, `/privacy` | `0` console errors, `0` `5xx` responses, `0` `@axe-core/playwright` violations across all 18 screens | e2e | PASS |
