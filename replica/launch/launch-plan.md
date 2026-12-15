# Launch plan

## Before launch
- [ ] Name checks in brand.md run (trademark, domain, stores, handles), and a lawyer's look if you'll spend money on it
- [ ] Privacy and Terms drafts (`/privacy`, `/terms`) reviewed for your country
- [ ] `SUPPORT_EMAIL` set; replies within 2 working days (support complaints: 15 reviews)
- [ ] Error tracking live (Sentry free tier, or Vercel's logs at minimum), uptime check on `/login`
- [ ] Privacy-friendly analytics, no ad trackers (Plausible or Vercel Web Analytics), to keep the "no tracking" promise honest
- [ ] Waitlist / beta: a simple "email me at launch" box on the landing page, or just invite people directly. Aim for 30 beta testers.
- [ ] Replace placeholder logo, icon and social image (brand.md logo brief); crop the hero screenshot closer

## The first 10 users (by hand)
Not strangers: people about to split something. Ask friends with a trip, a flat or a party in the next month.
Sit with 3 of them while they add their first 5 expenses. Watch for: hesitation on the split selector,
anything they look for and can't find, whether they understand "simplified debts". Write each in bugs.md
or features.csv.

## Where unhappy users already talk (from the research)
- App Store reviews of category apps: read, don't post. Reviewer threads are research only.
- Hacker News: "Show HN" threads for expense-splitting tools come up every few months, and people
  reply with what they use instead. Several free/open-source alternatives were already shared there,
  so the bar is high: lead with the polish and the no-catches promise.
- Reddit communities for travel, roommates and personal finance: be a person, not an ad. Answer
  "how do you split costs on a group trip?" threads honestly, and say you made it.
Never name the original in posts or ads. Never post fake reviews or use alt accounts (illegal in many places).

## Launch posts (lead with the fix)
**Show HN:** "Show HN: Allsquare – split shared costs with no limits, no ads and no bank linking."
First comment: why (occasional splitters shouldn't need a subscription), what's different (unlimited
and free, pay links instead of handling money, CSV export, exact cents), what's not done (no native
app yet, no receipt scanning), how it's paid for (cheap to run; optional extras later).

**Product Hunt:** tagline "Shared costs, settled. Free, with no limits." Gallery: group view, the
five-way split panel, settle up with pay links, the CSV. Maker comment same as above.

## After launch: weekly
- Read every support email and every sign-up that didn't add an expense in a day.
- Re-run replica-test on every change; keep axe at zero violations.
- Re-run the review research every quarter (`replica/reviews.csv`) to see if the original fixes things.

## Native apps (later)
The store listing is ready (`listing.json`, passes listing.py). The app is a responsive web app today;
wrap it (Capacitor) or build with Expo when the web version has users. Apple Guideline 4.1 (Copycats):
lead the screenshots and description with the fixes (no limits, no money handling, export), use the
Allsquare brand throughout, and give review a demo account.
