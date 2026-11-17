# FounderOS project board

## Projects

| project | state | waiting on | updated |
| --- | --- | --- | --- |
| [Replica build for founderos.sh](../replica/build-log.md) | shell + vertical slice built and verified at `clone/` | nothing (next: /replica-backend) | 2026-11-18 |

## Checklist

- [x] Recon map + feature matrix for the hosted FounderOS platform
- [x] Pick clone slice: self-host parity (M); `company_id` on every row so the hosted twin unlocks later
- [x] Run /replica-architect on `replica/recon.md` → `replica/architecture.md` + `replica/schema.sql`
- [x] Design pack: tokens (0 AA failures, dark + light) + component specs → `replica/design/`
- [x] Shell + vertical slice at `clone/` (splash, login, signup, name-company, dashboard; fake data layer) — built + verified in the browser
- [ ] Run /replica-backend: swap the fake data layer for SQLite per `replica/schema.sql`
- [ ] Gated screens need a logged-in session (operator's own account) to record
