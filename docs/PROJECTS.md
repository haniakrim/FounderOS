# FounderOS project board

## Projects

| project | state | waiting on | updated |
| --- | --- | --- | --- |
| [Replica build for founderos.sh (**Kovanel**)](../replica/deploy.md) | all 10 replica stages complete, tested & verified at `clone/` (`98.7%` feature parity, `18/18` must-haves, `0` S1/S2 bugs, rebrand sweep clean) | operator go-ahead before buying `kovanel.com` / deploying live | 2026-11-19 |

## Checklist

- [x] Recon map + feature matrix for `https://founderos.sh` — public (`S01`–`S04`) + signed-in Chrome (`S05`–`S19`) recorded in `replica/recon.md` & `replica/screens/`
- [x] Pick clone slice: self-host parity (M); `company_id` on every row so multi-tenant hosting works out of the box
- [x] Run /replica-architect on `replica/recon.md` → `replica/architecture.md` + `replica/schema.sql`
- [x] Design pack: tokens (0 AA failures, dark + light) + component specs → `replica/design/`
- [x] Run /replica-backend: SQLite WAL migrations, auth, role/tenant isolation, Stripe webhooks, Resend email, jobs, 6/6 Vitest security tests → `replica/backend.md`
- [x] Run /replica-entrepreneur: 105 verbatim linked reviews across 5 sources → `replica/reviews.csv`, `replica/feedback.md`, `replica/fixes.md` (fixes `F1`–`F6` shipped in `clone/`)
- [x] Run /replica-brand: rebranded to **Kovanel** (`kovanel.com` unregistered), mineral-jade AA/AAA palette, `sweep.py` exit 0 → `replica/brand.md` + `replica/brand.json`
- [x] Run /replica-build & /replica-launch: 18 screens + landing (`/welcome`), flat pricing (`/pricing`), legal (`/privacy`, `/terms`), `listing.py` 0 errors/0 warnings → `replica/launch/`
- [x] Run /replica-test & /replica-diff: 4/4 Playwright + `@axe-core/playwright` specs green, `98.7%` feature parity (`84.9` combined) → `replica/test-plan.md`, `replica/bugs.md`, `replica/parity.md`
- [x] Run /replica-deploy preflight → `replica/deploy.md`
- [ ] ! Operator approval to register `kovanel.com`, set live Stripe/Resend/Google keys, and deploy production host
