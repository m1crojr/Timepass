# Deploy: Allsquare

**Status: ready, not live.** Every automated check passes. Going live needs your accounts and your go
(Claude doesn't buy domains, create accounts or handle live keys).

## 1. Preflight (run 2026-12-15)

| check | command | result |
| --- | --- | --- |
| end-to-end tests | `cd web && npm run e2e` | **26 / 26 passed** (desktop + Pixel 7; console errors, 5xx and axe violations fail a test) |
| unit/integration tests | `cd web && npm test` | **61 / 61 passed** on PGlite; data + auth suites **16 / 16 on real Postgres 16** via the production driver |
| must-haves | `parity.py replica/features.csv` | **17 / 17**, feature parity 92.9 |
| rebrand sweep | `sweep.py . --config replica/brand.json` | **clean**, exit 0 |
| store listing | `listing.py replica/launch/listing.json` | 0 errors, 0 warnings |
| contrast | `contrast.py replica/design/tokens.json` | 19 pairs, 0 AA failures |
| production build | `npm run build` | passes |
| dependencies | `npm audit --omit=dev` | 0 vulnerabilities |
| open bugs | replica/bugs.md | S1 0, S2 0, S3 0, S4 0 |
| privacy + terms pages | `/privacy`, `/terms` | live as **drafts**; processors listed (Vercel, Neon, Resend, Google). Need your review/lawyer |
| cookie banner | — | not needed: only the essential sign-in cookie, no analytics cookies yet |
| account deletion | e2e/unit | works; anonymises, keeps others' balances right |
| favicon, titles, OG image | by eye | Allsquare (placeholder art per brand.md brief) |
| security headers | next.config.mjs | HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy |
| prod safety | lib/db/client.ts, db/migrate.ts | on Vercel, refuses to start or deploy without `DATABASE_URL` |

**Not checked (needs your keys):** a real email arriving via Resend; Google sign-in end to end.

## 2. Your steps, in order (about an hour)

1. **Name.** Run the checks in brand.md for "Allsquare" (trademark, domain, stores). If it fails, change
   `web/lib/brand.ts` and `APP_NAME`, re-run the sweep.
2. **Domain.** Buy it at any registrar (e.g. `allsquare.app` if free; not checked).
3. **Database: Neon** (neon.tech) → new project "allsquare-prod", region near your users → copy the
   pooled connection string → this is `DATABASE_URL`. Backups/point-in-time restore are on by default;
   check. Keep it separate from anything you test with.
4. **Email: Resend** → add your domain → it shows SPF/DKIM records (below) → API key → `RESEND_API_KEY`.
5. **Host: Vercel** → New Project → import `m1crojr/Timepass` → **Root Directory: `web`** →
   keep "Include files outside the root directory" **on** (the design tokens live in `replica/design/`).
   Framework: Next.js. Vercel runs `npm run vercel-build` = migrations, then the build.
6. **Environment variables** (Production), from `web/.env.example`:
   `APP_URL=https://yourdomain`, `APP_NAME=Allsquare`, `DATABASE_URL`, `RESEND_API_KEY`,
   `EMAIL_FROM="Allsquare <hello@yourdomain>"`, `CRON_SECRET` (any long random string),
   `SUPPORT_EMAIL`, and optionally `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
   **Never set `DEV_LOGIN_LINKS` in production.**
7. **Google sign-in (optional).** Google Cloud → OAuth consent screen (app name, logo, privacy URL
   `https://yourdomain/privacy`) → Credentials → OAuth client (Web) → authorised redirect URI
   `https://yourdomain/auth/google/callback`. Scopes are basic (openid, email, profile): no verification review.
8. **Deploy**, then add the domain in Vercel → Domains.

## 3. DNS records

| record | name | value |
| --- | --- | --- |
| A | @ | the apex IP Vercel shows in Domains (currently `76.76.21.21`, check Vercel) |
| CNAME | www | `cname.vercel-dns.com` |
| TXT | as Vercel asks | Vercel's verification value, if shown |
| TXT (SPF) | as Resend shows (often `send`) | the `v=spf1 include:…` value Resend gives |
| TXT/CNAME (DKIM) | `resend._domainkey` (as Resend shows) | the DKIM value Resend gives |
| TXT (DMARC) | `_dmarc` | `v=DMARC1; p=none; rua=mailto:you@yourdomain` → change to `p=quarantine` after 2–4 clean weeks |

Canonical host: the **apex** (`yourdomain`); set `www` to redirect to it in Vercel. HTTPS is automatic; check the padlock.

## 4. After it's live: do this once on the real site

1. Sign up with your own email → the email arrives (check spam) → link signs you in.
2. Create a group, invite a second address you own → the invite email arrives.
3. Add an expense split 3 ways, settle up, download the CSV.
4. Do the same on your phone.
5. `curl -H "Authorization: Bearer $CRON_SECRET" https://yourdomain/api/cron/cleanup` returns JSON.

## 5. Watch it (first week)

- **Errors:** Vercel → Logs (or add Sentry). Look daily for 500s.
- **Uptime:** a free monitor (e.g. UptimeRobot or Better Stack) on `https://yourdomain/login`, alerting your email/phone.
- **Analytics:** Vercel Web Analytics or Plausible (cookie-free, so still no banner).
- **Email:** Resend dashboard → bounces/complaints near zero; DMARC reports.
- **Database:** Neon → storage and connection count.
- **People:** who signed up but added nothing in a day; talk to them (launch-plan.md).

## 6. Mobile

No native app yet: the web app works on phones (tested at Pixel 7 size) and can be added to the home
screen. For the stores: wrap with Capacitor or rebuild with Expo; Apple developer account $99/year,
Google $25 once; TestFlight / Play internal testing first, then review with `replica/launch/listing.json`.
