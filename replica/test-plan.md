# Test plan

Automated: `cd web && npm test` (50 unit/integration tests on real Postgres) and `npm run e2e`
(25 Playwright specs against a production build with a fresh database). Every e2e test fails on any
console error, page error or 5xx response; screens get an axe WCAG 2.1 AA scan.

Result on 2026-12-15: **75 cases automated, 75 passing** (two consecutive full runs, no flakes).

| ID | case | how | result |
| --- | --- | --- | --- |
| F07-H1 | new user signs in by link, sees empty dashboard (+axe) | e2e | pass |
| F07-N1 | a used sign-in link fails the second time | e2e + unit | pass |
| F07-E1 | invalid email shows an error | e2e | pass |
| F07-E2 | signed-out user is sent to login (+axe) | e2e | pass |
| F07-E3 | sign-in link only redirects to same-site paths | unit | pass |
| F07-E4 | rate limit on sign-in links | unit | pass |
| F04-H1 | create group with invites; invitees listed (+axe on group and settings) | e2e | pass |
| F04-E1 | empty group name rejected | e2e | pass |
| F04-E2 | 60-char name with emoji and accents, no horizontal overflow | e2e | pass |
| F04-E3 | one bad invite email → nothing created (transaction) | e2e | pass |
| F04-N1 | can't remove a member who has a balance | unit | pass |
| F01-H1 | $100 / 3: shares total exactly, extra cent assigned once (+axe) | e2e + unit | pass |
| F01-E1 | exact split: running total, Save disabled until it adds up (+axe) | e2e | pass |
| F01-E2 | percent split, then shares split | e2e + unit | pass |
| F01-E3 | double-click Save creates one expense | e2e | pass |
| F01-E4 | ambiguous amount "12.345" is refused (was B1) | e2e + unit | pass |
| F01-E5 | default date is the user's local date (was B4) | e2e (LA evening, frozen clock) | pass |
| F01-K1 | add an expense with the keyboard only | e2e | pass |
| F01-N1 | payers not matching total / non-member in split / zero / blank | unit | pass |
| F01-N2 | database rejects an unbalanced expense even if app code is wrong | unit | pass |
| F02-H1 | dashboard totals (+axe) | e2e | pass |
| F02-E1 | friend balance combines a group and outside-group expenses | unit | pass |
| F03-H1 | record the suggested payment → everyone settled (+axe) | e2e | pass |
| F05-H1 | add a friend, add an expense outside groups (+axe) | e2e | pass |
| F05-N1 | can't split outside a group with a non-friend | unit | pass |
| F06-H1 | edit, delete, restore (+axe on detail) | e2e | pass |
| F06-E1 | comment with emoji | e2e | pass |
| F06-E2 | two tabs: stale edit rejected, fresh edit works | unit | pass |
| SEC-1 | second user: group, settings, expense, edit all "Can't find that" | e2e | pass |
| SEC-2 | second user: every data function refuses or returns nothing | unit | pass |
| SEC-3 | log out on every device ends the session | e2e + unit | pass |
| SEC-4 | account deletion anonymises and keeps others' balances | unit | pass |
| A11Y-1 | axe on landing, activity, friends, groups, account, settings, add expense, settle | e2e | pass |
| M-1 | core loop at phone width, no overflow (+axe) | e2e (Pixel 7) | pass |

## Manual checks (can't be automated here; need your accounts)

- [ ] A real sign-in email arrives through Resend, isn't in spam, link works on a phone
- [ ] Invite email arrives; link opens the invite page
- [ ] Google sign-in end to end with your OAuth client
- [ ] Screen reader pass (VoiceOver / NVDA) on add expense: tab names, running total announced
- [ ] Real phone (iOS Safari, Android Chrome): number keypad on amount fields, bottom bar not covering Save

## To check (not reproduced, so not in bugs.md)

- Slow network / offline: no offline mode; a failed save shows the generic error. Probably fine for v1.
- Very large groups (50+ people): balances are computed in app code per request; fine for normal sizes, untested at scale.
- Payments are not a feature (no paid tier yet), so no Stripe card cases.
