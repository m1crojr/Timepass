# Architecture: expense-splitting app (working name "the app" until /replica-brand)

Reads: replica/recon.md, replica/features.csv. SQL: replica/schema.sql.

## Stack

| layer | choice | why |
| --- | --- | --- |
| web app | Next.js (App Router) + TypeScript | server actions keep the API small; one deploy |
| styling | Tailwind with tokens from replica-design | fast, token-driven |
| mobile | responsive web first (PWA); Expo later | the core loop is a form and a list; no native need yet |
| database | Postgres (Neon in prod, PGlite/local Postgres in dev and tests) | relational data, money sums, transactions |
| ORM | Drizzle | typed, thin, SQL-shaped migrations |
| auth | Auth.js: email magic link + Google | no passwords to store; works with placeholder users |
| payments | Stripe Checkout + Billing (only for a paid tier, later) | the app never moves money between users |
| email | Resend | invites, magic links, weekly summaries |
| jobs | Vercel Cron | one daily job (cleanup, digests) |
| files | Cloudflare R2 (receipts, later) | cheap, S3 API |
| hosting | Vercel | zero-config for Next.js |

One database, one app, no microservices.

Access control: **one authorisation check per query in the data layer** (`requireGroupMember(userId, groupId)` etc.). No RLS, since we are not on Supabase.

## Schema (summary; full SQL in schema.sql)

| table | purpose |
| --- | --- |
| users | registered and placeholder (invited) people |
| groups | name, type, simplify_debts |
| group_members | n-n users/groups |
| friendships | pair rows (user_low < user_high) |
| expenses | an expense or a payment (is_payment); group_id null = friends-only |
| expense_shares | per user: paid_cents, owed_cents (sum paid = sum owed = cost) |
| comments | on expenses |
| activities | the feed |
| invites | email + token, for group or friend |

9 tables. Money = `bigint` cents + `char(3)` currency. Balances are **derived**, never stored.

Hard constraints:
- shares sum check: enforced in a single transaction in `saveExpense()` (sum of paid = sum of owed = cost) plus a deferred constraint trigger as a backstop.
- one share row per (expense, user): unique index.
- one membership per (group, user): primary key.
- one account per email: unique index on lower(email).

## API (server actions + a few route handlers)

### F07 auth / onboarding
| method path | does | who | input | output |
| --- | --- | --- | --- | --- |
| Auth.js /api/auth/* | magic link, Google | anyone | email | session |
| on first sign-in | claim placeholder user with same email | system | email | merged user |

### F04 groups
| action | does | who | input | output |
| --- | --- | --- | --- | --- |
| createGroup | group + members + invites | signed in | name, type, emails[] | group |
| updateGroup | rename, type, simplify toggle | member | id, fields | group |
| addMember / inviteByEmail | add user or placeholder + send email | member | groupId, email | member |
| leaveGroup / removeMember | blocked if balance ≠ 0 | member | groupId, userId | ok / error |
| deleteGroup | soft delete | member | id | ok |
| GET /invite/[token] | accept invite | link holder | token | redirect to group |

### F01 / F05 / F06 expenses
| action | does | who | input | output |
| --- | --- | --- | --- | --- |
| saveExpense | create or edit; computes shares from split mode | member of group (or both friends) | desc, cost, currency, date, category, payers[], split{mode, values} | expense |
| deleteExpense / restoreExpense | soft delete | member | id | ok |
| addComment | | member | expenseId, body | comment |

### F02 balances
| query | does |
| --- | --- |
| getDashboard(userId) | net per person across all groups + friends, per currency |
| getGroupBalances(groupId) | net per member; if simplify_debts, minimal transfer list |
| getFriendBalance(userId, friendId) | across groups |

### F03 settle up
| action | does | who | input |
| --- | --- | --- | --- |
| recordPayment | expense with is_payment=true: payer paid cost, payee owes cost | either party | from, to, amount, currency, groupId? |

### F15 activity
| query | getActivity(userId, cursor) | paginated by created_at |

Webhooks in: Stripe (subscription status) later. Out: none.
Jobs: daily Vercel Cron — purge invites expired > 30 days; optional weekly email summary.

## The parts that bite

- **Rounding:** split equally 1000 cents / 3 → 334, 333, 333. Remainder cents go to people in a stable order (by member id), so edits don't reshuffle. Same for percentages and shares (largest remainder method).
- **Money types:** never floats. Parse input strings to cents; format on display only.
- **Debt simplification:** greedy max-creditor/max-debtor matching per currency; gives ≤ n−1 transfers. Computed on read.
- **Multi-currency:** balances kept per currency; no conversion in v1.
- **Placeholder users:** invited emails get a user row with is_placeholder; on sign-up with that email we claim it (no duplicate accounts, no lost debts).
- **Concurrency:** two people editing the same expense — last write wins with `updated_at` check (optimistic; reject if stale).
- **Leaving a group with a balance:** blocked in the data layer, not just the UI.
- **Time zones:** expense `date` is a calendar `date` (no tz); timestamps timestamptz UTC.
- **GDPR deletion:** a deleted user becomes an anonymised placeholder so others' balances stay correct.
- **Email deliverability:** SPF/DKIM on the sending domain (replica-deploy).

## Build order

1. **Vertical slice** — sign in (dev login), create group, add expense split equally, see balances. Screens S02, S03, S05, S06, S10. Tables users, groups, group_members, expenses, expense_shares.
2. **Must-haves** — all split modes + rounding (S11), edit/delete (S13), friends + non-group expenses (S08, S09), settle up (S14), simplify debts, invites/placeholders (S17), dashboard totals.
3. **Should-haves** — Google sign-in, multiple payers (S12), restore, categories, activity feed (S15), currencies, leave group, settings (S16).
4. **Could-haves** — comments, notifications, receipts, charts, CSV export.
5. **Fixes** from replica-entrepreneur.
