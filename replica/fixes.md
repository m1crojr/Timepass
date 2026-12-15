# What to fix, and the angle

**Sample: 608 real reviews from 2 sources**: 500 App Store reviews (US, most recent, 2026-03-20 to
2026-12-12, via Apple's official review feed) and 108 Hacker News comments mentioning the app (official
Algolia API). Google Play, Reddit, G2, Trustpilot and Capterra were not collected: not reachable from this
environment, or only by scraping. Ratings skew low because recent App Store reviews skew low
(209 one-star, 196 five-star). Full ranking: `feedback.md`. Raw data: `reviews.csv`.

App Store links point to the page of Apple's feed the review came from, with the review id after `#`.
Quotes are verbatim; reviewers' words are research only and never go on our landing page.

## 1. What they hate

| # | problem | reviews | sources | evidence |
| --- | --- | --- | --- | --- |
| 1 | **Paying for basic use**: paywalls and the Pro subscription | 125 (21%) | 2 | "Paying a monthly subscription isn't worthwhile if I only use it in bursts a couple times a year, so its back to spreadsheets." [HN](https://news.ycombinator.com/item?id=41468132) · "A paid version isn’t worth it for the three times a year I need an app to settle up with friends." [App Store](https://itunes.apple.com/us/rss/customerreviews/page=2/id=458023433/sortBy=mostRecent/json#review-14638072534) |
| 2 | **Free plan limits adding expenses**: a few per day, and a forced wait on each one | 46 (8%) | 1 (thin by source, strong by volume, avg 1.5★) | "a 10-second timeout to add an expense without Splitwise Pro means the app is unusable" [App Store](https://itunes.apple.com/us/rss/customerreviews/page=2/id=458023433/sortBy=mostRecent/json#review-14666697835) · "And a 4 expense limit per day??" [App Store](https://itunes.apple.com/us/rss/customerreviews/page=8/id=458023433/sortBy=mostRecent/json#review-14079436108) |
| 3 | **Ads** | 50 (8%) | 2 | "I made Spliit because I was sick of Splitwise, of all the ads on the app" [HN](https://news.ycombinator.com/item?id=31947032) · "Intrusive Ads." [App Store](https://itunes.apple.com/us/rss/customerreviews/page=10/id=458023433/sortBy=mostRecent/json#review-13961777216) |
| 4 | **Pushed into its payments product**: bank linking, a card, identity checks to receive small amounts | 37 (6%) | 2 | "It asks for all of your personal information like ssn and more for 3 dollars you received from your friend" [App Store](https://itunes.apple.com/us/rss/customerreviews/page=2/id=458023433/sortBy=mostRecent/json#review-14646314977) · "And No I do not need a new debit card." [App Store](https://itunes.apple.com/us/rss/customerreviews/page=2/id=458023433/sortBy=mostRecent/json#review-14635709824) |
| 5 | **Confusing to use** | 38 (6%) | 2 | "they constantly make the math WAY harder than it needs to be, and refuses to give an audit trail" [App Store](https://itunes.apple.com/us/rss/customerreviews/page=4/id=458023433/sortBy=mostRecent/json#review-14463131114) |
| 6 | **Updates made it worse** ("used to be good/free") | 29 (5%) | 1 (thin) | "Used to be free." [App Store](https://itunes.apple.com/us/rss/customerreviews/page=2/id=458023433/sortBy=mostRecent/json#review-14717596048) |
| 7 | **Billing and cancelling** | 31 (5%) | 2 | see feedback.md → goes to /replica-launch |
| 8 | **Too many notifications** | 21 (4%) | 2 | "needs to leave me alone otherwise and stop sending notifications when I have no use for it." [App Store](https://itunes.apple.com/us/rss/customerreviews/page=2/id=458023433/sortBy=mostRecent/json#review-14739881141) |

## 2. What is missing (asked for by name)

| # | request | reviews | sources | evidence | our status |
| --- | --- | --- | --- | --- | --- |
| 1 | Export / own your data (people go back to spreadsheets) | 24 | 2 | "We’ve gone back to using a spreadsheet." [App Store](https://itunes.apple.com/us/rss/customerreviews/page=8/id=458023433/sortBy=mostRecent/json#review-14082588300) | **done** |
| 2 | Pay through apps people already use (Venmo etc.) | 28 | 2 | "i wish it was just through venmo automatically" [App Store](https://itunes.apple.com/us/rss/customerreviews/page=3/id=458023433/sortBy=mostRecent/json#review-14576488732) | **done**: payment handles + links |
| 3 | Receipts / itemising | 18 | 2 | "something self-hostable that avoids sending receipts to another server" [HN](https://news.ycombinator.com/item?id=50352679) | later (could) |
| 4 | Currencies and conversion | 17 | 2 | "there’s no way to simply revert or switch it back to yen without ruining the conversion." [App Store](https://itunes.apple.com/us/rss/customerreviews/page=5/id=458023433/sortBy=mostRecent/json#review-14393341726) | per-expense currency done; conversion later |
| 5 | Placeholder people in groups | 1 (thin) | 1 | "they allowed you to add placeholder people to the groups." [App Store](https://itunes.apple.com/us/rss/customerreviews/page=4/id=458023433/sortBy=mostRecent/json#review-14538443845) | **already done** (invite by email) |
| 6 | Refunds / negative amounts | 2 (thin) | 2 | "the app blocks negative numbers and lacks a simple "Refund" check box" [App Store](https://itunes.apple.com/us/rss/customerreviews/page=5/id=458023433/sortBy=mostRecent/json#review-14395830462) | later |

## 3. What is unsolved

- **Occasional users.** People who split costs a few times a year (a trip, a party) are asked to pay a
  monthly subscription. 125 price reviews, with "a couple times a year" / "three times a year" repeated
  across both sources. This is the gap.
- **People who don't want a finance app.** They want a shared tally, not bank linking or a card (37 reviews).

**Honest warning:** Hacker News shows several free, open-source alternatives already exist (e.g.
[HN](https://news.ycombinator.com/item?id=49451331), [HN](https://news.ycombinator.com/item?id=49696872)).
"Free" alone isn't a moat. We win on being free *and* polished, with careful money maths and no account hoops.

## 4. Fix plan

| # | fix | size | skill | evidence | status |
| --- | --- | --- | --- | --- | --- |
| 1 | **No limits, no waits, no ads** on adding expenses, written as a product promise | S | brand/launch | hate #1–3 (≈220 reviews) | true today; make it the promise |
| 2 | **Never handle money**: no bank linking, no card, no ID checks. Settle up shows each person's own pay links (PayPal.me, Venmo, Revolut, etc.) | S | build | hate #4 (37), missing #2 (28) | building now |
| 3 | **Export to CSV**, per group and whole account, any time, free | S | build | missing #1 (24) | **done** |
| 4 | **Quiet by default**: only invites and sign-in emails; no marketing, no nags | S | backend | hate #8 (21) | true today |
| 5 | **Show the maths**: every balance links to the expenses behind it | S | build | hate #5 (38) | partly done (friend breakdown by group) |
| 6 | **Pricing that fits occasional use**: free core forever; optional paid extras, no subscription needed for basics | — | launch | hate #1, #7 | /replica-launch |

## 5. The angle

**A. Occasional splitters (recommended)**
For friends who split costs a few times a year and won't pay a subscription or sit through a countdown to
log a coffee, *[our app]* records unlimited expenses for free, with no ads and no waiting.
Evidence: price 125 reviews + free-plan limits 46 + ads 50, across 2 sources.

**B. Just the tally**
For people who don't want to link a bank account to split a pizza, *[our app]* keeps the tally and lets
everyone pay however they already pay.
Evidence: payment upsells 37 + payment-app requests 28, across 2 sources.

**C. Better than a spreadsheet**
For groups that went back to spreadsheets, *[our app]* is just as simple, does the maths to the cent, and
exports any time.
Evidence: export/spreadsheet 24 reviews, across 2 sources.

**Recommendation: A, with B as the supporting line.** A is the strongest pain by volume and rating; B
explains how a free app stays simple and trustworthy. The original's name never appears in our name,
ads or store listing.
