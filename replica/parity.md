# Parity: Match & Co. clone vs founderos.sh (refreshed 2026-11-26, passkey included)

**Verdict: shippable.** Must-haves 20/20, feature score >= 96, no open S1/S2. Parity means "does the same job", not "looks the same".

## How to read the layout number
The S20 diff (34.8) compares the original's scroll-embedded offer section with the clone's dedicated /pricing page; framings differ, so the score cannot align. Recorded honestly, not tuned.

## Behaviour diff
- Passkey login: original advertises passkey on /login; clone now performs the full WebAuthn ceremony (email-first, 6 routes, single-use 5-minute challenges, counter replay protection, last-way-in delete rule). Keep.
- F07 book-a-build: 3 interactions both sides; clone adds inline zod validation. Keep.
- Emails: clone sends confirmation + operator alert (Resend, dev_local degradation). Unverifiable on the original.

## Parity: 84.2 / 100

features 97.7  (37 counted, must-haves 20 of 20 done)
layout   30.3  (12 screens compared)

## By area, weakest first
- compute                        0.0  (1 features)
- marketing                     90.9  (5 features)
- boot                         100.0  (1 features)
- shell                        100.0  (2 features)
- auth                         100.0  (6 features)
- onboarding                   100.0  (1 features)
- workspace                    100.0  (4 features)
- agents                       100.0  (6 features)
- comms                        100.0  (1 features)
- crm                          100.0  (1 features)
- ai                           100.0  (1 features)
- finance                      100.0  (1 features)
- growth                       100.0  (4 features)
- meta                         100.0  (1 features)
- branding                     100.0  (1 features)
- integrations                 100.0  (1 features)

## Missing, in build order
- [could] compute: DFY4 Compute gated to Business (up to 100 computers, 250 sandboxes, 50 concurrent), no  (Landing claims 57ms median boot (#1 of 28, ComputeSDK burst benchmark run 2026-10-23))
- [could] marketing: DFY5 Verbatim Trustpilot reviews block, no  (Reviewer- and Trustpilot-owned; clone carries only its own reviewer content)

## Left out on purpose (not scored)
- Cloud computers (machines) screen: Cloud VM hosting infrastructure out of scope for self-host parity slice (architecture.md)
- Sandbox compute frames: Remote iframe browser sandboxes out of scope; runs execute in-process
- Machine provisioning pipeline: Cloud VM provisioning out of scope
- AI model gateway with capacity: Managed LLM resale out of scope; operators bring own keys at cost
- Business managed hosting: Proprietary cloud infrastructure; deploy your own Node + SQLite server
- Miosa backend + websocket protocol: Proprietary backend; clean-room REST + Server Actions in clone/
- Skool community + done-for-you service: Community & consulting service rather than software feature
- Third-party connector credentials/data: Operator supplies own API keys in .env.local
- LLM spend (est. $100–200/mo): Operating cost rather than software feature

## Yours, not in the original (not scored)
- F1 Human approval gate + dry-run mode + hard step/dollar cap
- F2 One-click full JSON archive & relational CSV exports
- F3 Global Command+K quick-capture modal from any screen
- F4 Fail-closed per-operator session auth + audit log
- F5 Honest 3-state connector status + idempotent sync
- F6 Flat workspace pricing ($0 Solo / $29 Operator) + 1-click cancel

## Screens
- replica/clone-screens/S18-settings.png    24.3
- replica/clone-screens/S12-approvals.png   25.5
- replica/clone-screens/S15-knowledge-base.png  26.6
- replica/clone-screens/S05-company-now.png  26.8
- replica/clone-screens/S16-workflows.png   27.4
- replica/clone-screens/S08-agents.png      27.6
- replica/clone-screens/S07-people.png      29.5
- replica/clone-screens/S10-spend.png       30.6
- replica/clone-screens/S03-signup.png      31.0
- replica/clone-screens/S11-timeline.png    31.7
- replica/clone-screens/S20-pricing.png     34.8
- replica/clone-screens/S02-login.png       48.4

## Top five things to build next
1. DONE — operator lead desk live at /leads (owner-gated), status controls over GET/PATCH.
2. Real-device passkey E2E once a WebAuthn-capable runner is available (CI cannot emuate platform authenticators).
3. Like-for-like S20/S21 layout capture (operator decision on framing).
4. Reviews block from the clone's own reviewer content once collected.
5. Production cutover (parked on go-ahead: kovanel.com, live keys in host .env.local, AUTO_SEED=false, deploy, docs/PROJECTS.md).
