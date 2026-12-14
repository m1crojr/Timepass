# Components

Icons: Lucide (ISC licence). Font: Inter (OFL). Accent is a neutral placeholder until /replica-brand.
Illustrations for empty states: our own simple line drawings (to be made), never traced.
Base: hand-built on Radix primitives (Dialog, Tabs, Select, Toast) for focus and keyboard behaviour.
Copy: all labels written fresh for this app.

## Button
  variants  primary (bg accent, text on-accent), secondary (bg surface, border), ghost, danger
  sizes     sm 32px, md 40px, lg 48px
  states    default, hover (accent-hover), active, focus-visible (2px ring focus, 2px offset), disabled (50% opacity, no pointer), loading (spinner, label kept for SR, aria-busy)
  tokens    radius md, font sm/600
  a11y      real <button>; icon-only needs aria-label
  used on   all

## Amount (balance display)
  variants  owe (text owe, "you owe"), owed (text owed, "owes you"), settled (text settled, "settled up")
  sizes     sm (rows), xl (dashboard totals)
  rules     sign never conveyed by colour alone: always a word or label alongside; tabular-nums
  used on   S03, S04, S05, S08, S09, S13

## MoneyInput
  parts     currency select (3-letter code) + numeric text input (inputmode="decimal")
  states    default, focus, error (border danger + message below, aria-describedby), disabled
  rules     parses "12", "12.5", "12,50", "1,234.56" to integer cents; max 2 decimals; rejects ≤ 0
  used on   S10, S11, S12, S14

## PersonRow / GroupRow
  parts     Avatar, name, secondary line (text-muted), Amount right-aligned, chevron
  states    default, hover (bg surface), focus-visible ring; whole row is one link
  used on   S03, S04, S08

## Avatar
  variants  user (image or initials on a deterministic tint), placeholder (dashed border, initials), group (type icon: Home, Plane, Heart, Users from Lucide)
  sizes     24, 32, 40, 64
  a11y      alt = person name; decorative when name is next to it (alt="")

## ExpenseRow
  parts     date block (MMM / DD), category icon, description, "X paid $Y", your share as Amount
  variants  expense, payment (icon ArrowRightLeft, "A paid B")
  states    default, hover, deleted (strikethrough, restore button)
  used on   S05, S09, S15

## MonthDivider
  sticky label, xs/500 text-muted uppercase. S05, S09, S15

## SplitSelector
  tabs      Equal | Exact | % | Shares | Adjust (Radix Tabs, arrow-key navigation)
  per row   checkbox (equal) or input (others) + computed amount
  footer    running total vs cost: "€2.00 left" (warning) / "€1.50 over" (danger) / check (success)
  states    balanced (Save enabled), unbalanced (Save disabled + reason announced via aria-live)
  used on   S11

## PayerPicker
  single (select) or "Multiple people" → per-person MoneyInputs with remaining total. S10, S12

## Modal / Sheet
  dialog ≥ md, bottom sheet < md; Radix Dialog: focus trap, Esc closes, returns focus to trigger
  states    open, closing (motion base), dirty-close confirm on the expense form
  used on   S10, S14, confirmations

## Toast
  variants  success, error, undo (with action button, 6s)
  a11y      role=status (success), role=alert (error); never the only place an error appears
  used on   all

## Nav
  desktop   left sidebar 240px: Dashboard, Activity, Groups (list), Friends (list), + buttons
  mobile    bottom tab bar 64px: Groups, Friends, Activity, Account; floating Add button
  states    active (aria-current="page", accent indicator)

## EmptyState
  parts     illustration slot, title (lg), one line (text-muted), primary action
  copy      written per screen in build (e.g. S03 "You're all square.")
  used on   S03, S04, S05, S08, S15

## FormField
  label (always visible, sm/600), control, hint (text-muted), error (danger, role=alert)

## Layout
  max width 1040, header 56, sidebar 240, tab bar 64; breakpoints sm 640, md 768, lg 1024
