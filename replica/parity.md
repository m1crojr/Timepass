# Parity report (2026-12-15)

| measure | score |
| --- | --- |
| **Feature parity** | **91.6 / 100** (34 features counted; 4 out-of-scope rows excluded) |
| Must-haves | **17 of 17 done** |
| Layout parity | **not measured**: no screenshots of the original (splitwise.com is blocked in this environment). See below. |
| Open bugs | S1 0 · S2 0 · S3 0 · S4 0 |

**Verdict: shippable on features.** All must-haves done, feature score above 80, no open S1/S2.
Not "better than the original" yet: that needs the fixes from /replica-entrepreneur.

## By area, weakest first

| area | score | what's missing |
| --- | --- | --- |
| insights | 0 | charts and spending totals (could) |
| data | 0 | CSV export (could) |
| notifications | 50 | invite emails only; no "someone added an expense" emails (could) |
| currency | 67 | no conversion between currencies (could) |
| auth | 80 | Google sign-in built but untested without your OAuth client (should) |
| expenses | 94 | receipt photos and receipt scanning (could) |
| groups, friends, balances, settle, activity, settings | 100 | — |

## Layout diff

Not run. The tool compares the original's screenshots with the clone's at the same size, and there are
no original screenshots: this session can't reach splitwise.com. The clone's screenshots are in
`replica/clone-screens/`. To run it: save 1440×900 and 390×844 screenshots of the original's group,
dashboard and add-expense screens into `replica/screens/` with the same names, then
`python3 .claude/skills/replica-diff/imgdiff.py replica/screens/S05-group-filled.png replica/clone-screens/S05-group-filled.png`.
The layout follows the common pattern for this kind of app (list + balances sidebar on desktop, tab bar on
mobile). Visual differences are expected and intended: colours, type and copy are our own.

## Behaviour differences

Based on the recon map (public knowledge of the original), not a side-by-side session.

| flow | original (per recon) | clone | fix or keep |
| --- | --- | --- | --- |
| F01 add expense | ~4 interactions, modal | 4 (Add, description, amount, Save), full page on all sizes | keep clicks; modal/sheet is a could-have |
| F01 split modes | equal, exact, %, shares, adjustment | all five, live running total, Save blocked until it balances | keep |
| F01 bad amounts | — | ambiguous amounts like "12.345" refused instead of guessed | keep (safer) |
| F02 balances | per person, simplify toggle | same, per currency; friend balance broken down by group | keep |
| F03 settle up | record a payment, partner payment buttons | record a payment, prefilled from the simplified debts; no payment partners (out of scope) | keep |
| F04 invite | email invites, placeholders | same; invites signed-up-later people keep their debts | keep |
| F07 sign-in | password + Google/Apple | email link (no password) + Google | keep; add Apple if a native app ships |
| Deleting | delete with restore | same; group delete needs typed confirmation | keep |
| Notifications | emails/push on activity | invite emails only | build: optional activity digest |

## Top five to build next

1. **Google sign-in, tested live** (needs your Google OAuth client): the only should-have not fully done.
2. **Activity emails**, a daily or weekly digest with an off switch (notifications 50 → 100).
3. **CSV export** per group: cheap, and data portability is a trust signal.
4. **Receipt photo on an expense** (R2 storage, size/type limits).
5. **Spending totals by category and month**: the original paywalls these, so free totals are a selling point.

Then /replica-entrepreneur decides which of these, or which fixes from real reviews, matter most.
