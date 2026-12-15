# Bugs

| ID | sev | title | status | fixed in |
| --- | --- | --- | --- | --- |
| B1 | S1 | "12.345" saved as $12,345.00 | fixed | test commit |
| B2 | S3 | Month dividers break list semantics for screen readers | fixed | test commit |
| B3 | S4 | Loading skeleton's label not exposed to assistive tech | fixed | test commit |
| B4 | S2 | Default expense/payment date is tomorrow in the evening west of UTC | fixed | test commit |

Open: S1 0, S2 0, S3 0, S4 0.

## B1 · S1 · Ambiguous amount silently read as thousands
- Steps: Add expense → Amount `12.345` → Save.
- Expected: refused (3 decimals isn't valid money; could also be a European thousands dot).
- Actual: accepted as $12,345.00, a thousand times too much, with no warning.
- Evidence: e2e F01-E4 failed (`aria-invalid` was "false"); unit `parseCents("12.345")` returned 1234500.
- Fix: a lone dot with three digits is ambiguous and refused; thousands separators must form valid groups. Tests added for 9 more inputs.

## B2 · S3 · Month dividers inside lists
- Steps: open any group with expenses; run axe.
- Expected: no violations. Actual: `list` violation, `<li role="presentation">` inside `<ul>`.
- Fix: divider is a normal `<li>` containing an `<h3>`, which also adds month headings to screen reader navigation.

## B3 · S4 · Loading skeleton
- Steps: navigate between screens; axe `aria-prohibited-attr` on `div[aria-label="Loading"]`.
- Fix: `role="status"` with visually hidden "Loading" text; skeleton bars `aria-hidden`.

## B4 · S2 · Wrong default date west of UTC
- Steps: browser in America/Los_Angeles at 20:30 on Dec 15 → Add expense.
- Expected: date Dec 15. Actual: Dec 16 (UTC date). Same on Settle up (server's date).
- Evidence: e2e TZ-1 with a frozen clock failed: received "2026-12-16".
- Fix: date defaults are set in the browser after load from the local clock (also avoids server/browser render mismatch).

## Not bugs (found while testing, working as designed)
- Sign-in rate limit (per IP) tripped during the test run. Made configurable (`LOGIN_IP_LIMIT`, default 30/hour).
- The extra cent in an uneven split goes to the first person in a stable member order, not to the payer.
