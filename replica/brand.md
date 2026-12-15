# Brand: Allsquare

Angle (from fixes.md): free for occasional splitters, no limits, no ads, no money handling.
"All square" is what people say when nobody owes anybody, which is the whole job of the app.

## Name

20 candidates, five styles:
- descriptive: Fairshare, Tabkeep, Groupkitty, Billshare
- compound: Allsquare, Potsum, Evenpot, Sharetab
- invented: Squarri, Tallo, Evvo, Kippa
- metaphor: Potluck, Common Purse, Levelled
- verb/phrase: Quits, Evensies, Square Up, Chip In, Even Out

Cut (with the reason): anything with "split" in it (too close to the original); Chip In, Divvy-style names
and Tabby (existing products in or near the category, from general knowledge, not checked);
Potluck (food connotation); Quits (sounds like quitting); Square Up (close to Square, the payments
company); Fairshare (widely used phrase, weak as a mark).

**Shortlist of 5:** Allsquare (recommended) · Evensies · Tallo · Evenpot · Tabkeep

| check | Allsquare | Evensies | Tallo | Evenpot | Tabkeep |
| --- | --- | --- | --- | --- | --- |
| US trademark (USPTO, classes 9 and 42) | to run | to run | to run | to run | to run |
| EU trademark (EUIPO / TMview) | to run | to run | to run | to run | to run |
| Canada (CIPO) | to run | to run | to run | to run | to run |
| Global (WIPO Brand Database) | to run | to run | to run | to run | to run |
| .com / .app domain | to run | to run | to run | to run | to run |
| App Store and Google Play exact name | to run | to run | to run | to run | to run |
| Handles: X, Instagram, TikTok, GitHub | to run | to run | to run | to run | to run |
| Web search "name + expense app" | to run | to run | to run | to run | to run |

None of these were run: this environment can't reach the search sites. Nothing here means "available".
These are screening checks; before paying for a domain or launching, have a trademark lawyer search properly.
If Allsquare fails a check, the name lives in one place: `web/lib/brand.ts` (and `APP_NAME` for emails).

## Palette

Brand hue: **indigo** `#4338ca` (hover `#3730a3`), a different family from the original's teal-green.
Neutrals are cool greys with a hint of violet. The semantic colours stay as they are: orange-brown for
"you owe" (`#b54708`), green for "owed to you" (`#1b7340`), both always with words, never colour alone.
Contrast: 19 pairs, 0 AA failures (`python3 .claude/skills/replica-design/contrast.py replica/design/tokens.json`).

`brand.json` lists the original's colours for the sweep: `#5bc5a7`, `#1cc29f`, `#ff652f`. These are
from general knowledge of its brand, not measured from its app; check them against its real assets.

## Logo brief

- **Idea:** two equal blocks side by side, two halves evened out. The name says "square", the mark shows it.
- **Mark type:** symbol + wordmark. Symbol: rounded indigo tile with two equal white blocks (the second at
  70% opacity). Wordmark: "Allsquare" in a clean geometric sans, bold, one word, capital A only.
- **Sizes:** must read at 16px (the two blocks are big on purpose) and as a 1024px app icon.
- **Deliverables:** SVG (symbol, wordmark, lockup); iOS app icon 1024×1024, no transparency; favicon set
  (SVG + 32/180/192/512 PNG); social image 1200×630.
- **Must not resemble the original's mark:** no green/teal, no diagonal split, no stacked letter
  shapes. Put the original's logo next to drafts and check.
- **Placeholders in the app now:** `web/components/logo.tsx`, `web/app/icon.svg`, and a generated
  social image at `web/app/opengraph-image.tsx`. A designer should replace them.

## Voice

**Plain, warm, exact.**
- Plain: short everyday words. Not dumbed down.
- Warm: on the user's side, a bit friendly. Not jokey or cute about money.
- Exact: real amounts, real names, to the cent. Not technical.

| do | don't |
| --- | --- |
| "You owe Maya $12.50" | "Outstanding balance: -12.50" |
| "Nobody owes anybody." | "No outstanding debts found." |
| "That sign-in link has expired. Ask for a new one." | "Error 401: token invalid" |
| "Pay back however you already pay." | "Seamless P2P settlement" |
| "Free, with no ads and no daily limits." | "Unlimited*" (with an asterisk) |

## Strings rewritten in this voice (the most-seen ones)

| where | now |
| --- | --- |
| landing headline | Split the bill. Skip the awkward maths. |
| landing body | Add what you paid in seconds, as often as you like. See who owes who at a glance. Pay back however you already pay. Free, with no ads and no daily limits. |
| main call to action | Start a group, free |
| sign in | Sign in or create an account · No password needed. We'll email you a link. |
| sign-in button | Email me a sign-in link |
| empty dashboard | You're all square · Nobody owes anybody. When someone pays for something you share, add it here. |
| add expense placeholder | e.g. Friday takeaway |
| main button | Save expense |
| settle-up helper | Opens their payment app. Come back and record the payment below when it's sent. |
| error page | That page didn't load. Nothing was lost. Try again in a moment. |

## Sweep

`python3 .claude/skills/replica-brand/sweep.py . --config replica/brand.json` → **clean** (2026-12-15).
Checked by eye: favicon, page titles, header, landing, email templates (indigo button), social image.
