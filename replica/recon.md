# Recon map: Splitwise (web, responsive; mobile-first layout)

Scope: groups, friends, expenses (all split types), balances, debt simplification, settle up, activity feed. Not Pro extras (receipt OCR, currency conversion, charts) except as "could".
For: the user's own expense-splitting app, potentially sold as a product.
Date: 2026-12-14

## Sources

Network access to splitwise.com was blocked in this session, so this map is built
from widely documented public knowledge of the product (help center topics, app
store descriptions, common walkthroughs). Every screen below needs a check against
the live app before /replica-diff scores parity.

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | help center | https://feedback.splitwise.com/knowledgebase | not fetched (blocked) |
| 2 | pricing (Pro) | https://www.splitwise.com/pro | not fetched; Pro gates OCR, currency conversion, charts, search |
| 3 | app store listing | https://apps.apple.com/app/splitwise/id458023433 | not fetched |
| 4 | public API docs | https://dev.splitwise.com | data model reference; not fetched |
| 5 | marketing site | https://www.splitwise.com | not fetched |

## Core loop

Someone pays for something shared, logs it in seconds, and everyone always knows who owes whom and can settle up in as few payments as possible.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Landing | / (logged out) | pitch, sign up | hero, CTA buttons | default |
| S02 | Sign up / Log in | /signup, /login | auth | form, OAuth button | default, error |
| S03 | Dashboard | /dashboard | total balance: you owe / you are owed, per-person list | balance summary, person rows, nav | empty (all settled), filled |
| S04 | Groups list | sidebar / tab | all groups with your balance in each | group rows, avatars | empty, filled |
| S05 | Group detail | /groups/:id | expenses in group, balances, actions | expense list by month, balance chips, Add expense, Settle up | empty, filled |
| S06 | Create / edit group | + New group | name, type (home/trip/couple/other), members | form, member picker, invite by email | default, error |
| S07 | Group settings | group > settings | members, simplify-debts toggle, leave/delete | toggles, member list, danger zone | default, cannot-leave (balance ≠ 0) |
| S08 | Friends list | sidebar / tab | one row per friend with balance | person rows | empty, filled |
| S09 | Friend detail | /friends/:id | shared expenses across groups, balance | expense list, Settle up | empty, filled |
| S10 | Add / edit expense | Add expense button (modal) | description, amount, who paid, how split, date, group, note | amount input, payer picker, split selector | default, validation error, totals mismatch |
| S11 | Split options | inside S10 | equally / exact amounts / percentages / shares / adjustment | tabs, per-person inputs, running total | balanced, unbalanced |
| S12 | Multiple payers | inside S10 | several people paid parts | per-person amount inputs | balanced, unbalanced |
| S13 | Expense detail | tap expense | who paid, each share, comments, history | breakdown, comments | default, deleted (restorable) |
| S14 | Settle up | Settle up button | record payment from A to B | payer/payee pickers, amount (prefilled) | default, nothing to settle |
| S15 | Activity feed | /activity | everything that happened in your groups | event rows | empty, filled |
| S16 | Account settings | avatar menu | name, email, default currency, notifications | form | default |
| S17 | Invite / join | email link | join a group or accept friend | landing card | valid, expired |

## Flows

```
F01 Add a shared expense in a group
    S05 -> S10 -> (S11) -> save -> S05
    happy path clicks: 4 (Add, type desc, type amount, Save; default split = equally, payer = you)
    edge: amounts not summing to total, member left group, decimal rounding (1 cent leftover)

F02 See who owes whom
    S03 (or S05)          clicks: 0-1
    edge: multiple currencies, simplify debts on/off

F03 Settle up
    S05/S09 -> S14 -> save -> balances update
    happy path clicks: 3
    edge: partial payment, overpaying, settling in another currency

F04 Create a group and invite people
    S04 -> S06 -> invite emails -> S05
    edge: invitee not registered yet (placeholder user), duplicate email

F05 Non-group expense with a friend
    S09 -> S10 -> save

F06 Edit / delete / restore an expense
    S13 -> edit (S10) or delete -> appears in S15 -> restore

F07 Sign up and first group (onboarding)
    S01 -> S02 -> S03 (empty) -> F04
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | primary (add), secondary (settle), ghost, danger | default, hover, focus, disabled, loading | all |
| Balance amount | owe (warm colour), owed (green), settled (grey) | — | S03, S04, S05, S08, S09 |
| Person / group row | with avatar, with balance | default, hover | S03, S04, S08 |
| Avatar | user, group (type icon), placeholder initials | — | many |
| Money input | with currency selector | default, error | S10, S12, S14 |
| Split selector | 5 modes | balanced, unbalanced | S11 |
| Modal / sheet | dialog (desktop), bottom sheet (mobile) | open, closing | S10, S14 |
| Expense row | expense, payment | default | S05, S09 |
| Month divider | — | — | S05, S09, S15 |
| Toast | success, error, undo | — | all |
| Nav | sidebar (desktop), tab bar (mobile) | active | all |
| Empty state | per list | — | S03, S04, S05, S08, S15 |

## Inferred data model

```
User         id, email, name, avatar_url, default_currency, is_placeholder (invited, not registered)
             evidence: S02, S16, F04 invite flow   confidence: high

Group        id, name, type (home|trip|couple|other), simplify_debts bool, created_by, created_at
             evidence: S06, S07                     confidence: high

GroupMember  group_id, user_id, joined_at
             confidence: high

Expense      id, group_id (nullable = friends-only), description, cost (integer cents), currency,
             date, category, notes, created_by, created_at, updated_at, deleted_at,
             is_payment bool (settle-ups are expenses with payment=true)
             evidence: S10, S13, S14; public API exposes "payment" flag   confidence: high

ExpenseShare expense_id, user_id, paid_share (cents), owed_share (cents)
             net = paid - owed; split mode is a UI concern that produces owed_share
             evidence: S11, S12; public API uses paid_share/owed_share     confidence: high

Comment      id, expense_id, user_id, body, created_at          confidence: medium
Activity     id, actor_id, group_id, type, subject_id, created_at  confidence: medium
Friendship   user_a, user_b                                       confidence: medium
```

Relationships: Group n-n User (GroupMember); Group 1-n Expense; Expense 1-n ExpenseShare; Expense 1-n Comment.
Balances are derived (sum of net shares), never stored as truth. Simplified debts are computed on read.

## Feature matrix

See `features.csv`. Must: 17, should: 9, could: 7, skip: 4.

## Out of scope (cannot or should not be cloned)

- The name, logo, colours, illustrations and copy: rebranded in /replica-brand.
- Its user network and existing data.
- Integrated payment partners (Venmo/PayPal-style one-tap pay): partner deals; we only *record* payments.
- Built-in money movement ("Splitwise Pay"/card): regulated (money transmission licences).

## Size

Screens 17, flows 7, entities 8. Hard parts: correct money maths (integer cents, rounding remainders, 5 split modes), debt simplification (min-cash-flow), invites for not-yet-registered users. Size: M (a few weeks; core loop in a weekend).
