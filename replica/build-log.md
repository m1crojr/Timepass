# Build log

Stack as planned except: data layer is a JSON-file fake (`web/lib/data/store.ts`) with the final function
signatures; auth is a dev email sign-in cookie. Both are swapped in /replica-backend.

| ID | date | status | missing | harder than expected |
| --- | --- | --- | --- | --- |
| core | 2026-12-14 | done | — | Rounding: largest-remainder allocation so every split sums to the cent (25 unit tests) |
| data | 2026-12-14 | done | real Postgres | Pairwise vs simplified balances; placeholder-user claiming on sign-in (9 tests) |
| S01 | 2026-12-14 | done | own illustration | — |
| S02 | 2026-12-14 | partial | magic link, Google | — |
| S03 | 2026-12-14 | done | — | Totals per currency |
| S04 | 2026-12-14 | done | — | — |
| S05 | 2026-12-14 | done | — | — |
| S06 | 2026-12-14 | done | — | — |
| S07 | 2026-12-14 | partial | confirm dialog on delete | — |
| S08 | 2026-12-14 | done | — | — |
| S09 | 2026-12-14 | done | — | Breakdown of a friend balance by group |
| S10 | 2026-12-14 | partial | is a page, not a modal/sheet as specced | Biggest screen: 5 split modes, running totals, multi-payer |
| S11 | 2026-12-14 | done | — | Save stays disabled until the split balances; reason announced via aria-live |
| S12 | 2026-12-14 | done | — | — |
| S13 | 2026-12-14 | done | — | — |
| S14 | 2026-12-14 | done | — | Suggested payments prefilled from the simplified debts |
| S15 | 2026-12-14 | done | — | — |
| S16 | 2026-12-14 | done | — | — |
| S17 | 2026-12-14 | partial | invite email not sent | — |
| design | 2026-12-14 | done | — | Token spacing scale replaced Tailwind's and broke h-10 etc.; reverted to default 4px scale |

Verified in a real browser (Playwright, 1440px and 390px): sign up, create group with invites, add an equal
split and an exact split paid by someone else, see correct balances, record the suggested payment, balances
update. No console errors. Screens in replica/clone-screens/.
Not yet verified: keyboard-only walkthrough of every flow (replica-test).
