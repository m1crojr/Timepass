# Pricing

## The market (prices not read)

| product | pricing page | price | date read |
| --- | --- | --- | --- |
| the original | https://www.splitwise.com/pro | **not read**: blocked in this environment | — |
| Spliit (open source) | https://spliit.app | free, donation-funded, per its creator on HN ([link](https://news.ycombinator.com/item?id=49451331)) | 2026-12-15 (HN comment, not the site) |
| spreadsheets | — | free | — |

Read the original's pricing page yourself and fill in the row, with the date, before you publish any
price comparison. Don't name the original on the site or in ads either way.

## What reviewers said (from feedback.md, 608 reviews)

- Price and paywalls: **125 reviews (21%)**, avg 2.0★, both sources. The repeated reason: they only
  split costs a few times a year, so a monthly subscription doesn't fit.
- Free-plan limits (daily cap, 10-second wait per expense): **46 reviews**, avg 1.5★.
- Ads: **50 reviews**. Billing, cancelling and refunds: **31 reviews**, avg 1.4★.

## The model (recommended)

**Launch completely free.** Everything built today (unlimited groups and expenses, all split types,
multiple currencies, settle-up links, export) is the free product, forever, with no ads. That *is* the
angle, and the cost to run it is small (one database, one web host, transactional email).

Paid extras come later, only for features that cost us money to run, and they must not limit the basics:

| tier | for | price (proposal) | includes |
| --- | --- | --- | --- |
| **Free** | everyone | $0, forever | unlimited groups, expenses and people; all split types; currencies; pay links; CSV export; no ads, no waits |
| **Trip Pass** | one big trip or event | one-time ~$4 per group, no subscription | receipt photos and scanning, currency conversion at the day's rate, spending charts, for that group, for good |
| **Supporter** | people who use it all year | ~$2/month or $20/year (2 months free) | all of Trip Pass on every group; a supporter badge; funds the free tier |

Prices are proposals to test with real users, not decided.

## Billing rules (fixes for the 31 billing complaints)

- Trip Pass is a one-time payment: nothing renews, nothing to cancel.
- Supporter: cancel in one click in Account; access lasts to the end of the period; a reminder email
  7 days before an annual renewal; no per-seat pricing, so no surprise jumps.
- Prices include tax where required; refunds handled by request within 14 days, no questions.

## Stripe (you create these when paid extras exist; test mode first)

- Product "Trip Pass": one-time price, metadata `group_id` set at checkout.
- Product "Supporter": recurring monthly price + recurring yearly price.
- Customer Portal: on, with cancel enabled immediately and plan switching.
- Webhooks: `checkout.session.completed`, `customer.subscription.updated`,
  `customer.subscription.deleted`, `invoice.payment_failed`. Verify signatures; idempotent on event id.
