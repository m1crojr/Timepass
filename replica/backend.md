# Backend

## What's built

| area | how | status |
| --- | --- | --- |
| Database | Postgres. `DATABASE_URL` (Neon/Supabase/any PG 15+) in prod; PGlite (real Postgres in WASM) locally and in tests. One query interface: `web/lib/db/client.ts` | done |
| Migrations | `web/db/migrations/*.sql`, run automatically on first connection and by `npm run db:migrate` | done |
| Access rules | No RLS (not on Supabase): every function in `web/lib/data/index.ts` takes the acting user and checks membership/friendship itself. Groups you're not in answer "not found", so existence doesn't leak. Tested with a second user: gets nothing back (`tests/data.test.ts`) | done |
| Integrity | Money in integer cents; a deferred constraint trigger makes Postgres reject any expense whose shares don't sum to its cost | done |
| Seed | `npm run db:seed`: fictional demo data, refuses to run on a non-empty database | done |
| Auth: email | Magic link (no passwords to store or reset). Token: 32 random bytes, stored as SHA-256, single use, 15-minute expiry. Link opens a confirm page and signs in on POST, so email scanners can't burn it | done |
| Auth: Google | OAuth code flow with your own Google Cloud client, scopes `openid email profile` only (no verification review needed for these). Shown only when keys are set | built, untested against Google (needs your keys) |
| Sessions | Random id in an http-only, Secure (prod), SameSite=Lax cookie; stored hashed; 30 days. Log out, and log out on every device | done |
| Account deletion | Removes name, email, sessions and friendships; keeps shared expenses as "Deleted user" so other people's balances stay correct | done |
| Rate limits | In Postgres (works across serverless instances): sign-in links 5 per email per 15 min, 20 per IP per hour | done |
| Email | Resend HTTP API with your key and domain. Sign-in and invite templates written fresh. Without a key: dev shows the link on screen and logs emails | built, untested against Resend (needs your key) |
| Jobs | Vercel Cron daily 03:17 UTC → `/api/cron/cleanup` (expired tokens, sessions, rate-limit rows, invites). Idempotent, requires `CRON_SECRET` | done |
| Payments | **Not built on purpose.** The app never moves money, and there's no paid plan yet. If replica-launch sets a paid tier: Stripe Checkout + Customer Portal + verified, idempotent webhooks, test mode first | deferred |

## What you need to create (Claude doesn't sign up for services or handle your keys)

1. **Postgres**: a Neon (or Supabase) project → `DATABASE_URL`. Turn on daily backups / point-in-time restore.
2. **Resend**: account, verify your sending domain (SPF + DKIM records) → `RESEND_API_KEY`, `EMAIL_FROM`.
3. **Google (optional)**: Google Cloud → OAuth client (Web), redirect `https://YOUR_DOMAIN/auth/google/callback` → `GOOGLE_CLIENT_ID/SECRET`. The basic scopes don't need Google's verification review, but the consent screen needs your app name, logo and privacy policy URL.
4. `CRON_SECRET`: any long random string.

All variables are listed in `web/.env.example`.

## Security checklist

- [x] secrets only in env vars; `.env*` ignored (except `.env.example`); nothing secret in client bundles
- [x] input validated on the server: zod on every server action, plus checks in the data layer
- [x] authorisation on every read and write, tested with a second user
- [x] rate limits on sign-in (the only thing that sends email on request); invites are limited by group size (50 per request)
- [ ] webhooks verify signatures (no inbound webhooks yet; cron is authenticated with a secret)
- [x] uploads: none yet (receipts are a could-have)
- [x] no user data in URLs or logs: ids only in URLs; dev email log redacts the recipient
- [x] dependencies audited: `npm audit --omit=dev` (see below)
- [ ] privacy policy lists every processor: written in /replica-launch (host, database host, Resend, Google if enabled)
