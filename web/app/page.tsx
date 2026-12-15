import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Scale, Users, ArrowRightLeft, Infinity as InfinityIcon, ShieldCheck, Download, BellOff } from "lucide-react";
import { currentUserId } from "@/lib/server/session";
import { ButtonLink } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";

const fixes = [
  { icon: InfinityIcon, title: "No limits, no waiting", body: "Add as many expenses as you like, whenever you like. No daily cap, no countdown, no ads." },
  { icon: ShieldCheck, title: "We never touch your money", body: "No bank linking, no card, no ID checks. Pay each other with the app you already use." },
  { icon: Download, title: "Your data, any time", body: "Download every expense as a spreadsheet file, free. Delete your account in one step." },
  { icon: BellOff, title: "Quiet by default", body: "We email you to sign in and when someone adds you. That's it." },
];
const parity = [
  { icon: Scale, title: "Split it any way", body: "Evenly, exact amounts, percentages, shares or adjustments. More than one person can pay. The cents always add up." },
  { icon: Users, title: "Invite anyone", body: "Add people by email. They can join later, and everything you added for them is waiting." },
  { icon: ArrowRightLeft, title: "Fewest payments", body: "We work out the shortest way to get everyone even, in every currency you used." },
];
const faq = [
  ["Is it really free?", "Yes. Groups, expenses, every way of splitting, currencies, settling up and export are free, with no ads and no limits. If we add paid extras later, they'll be for things that cost us money to run, like receipt scanning. The basics stay free."],
  ["How do you make money?", "Today we don't. Running it is cheap. Later, optional extras for big trips will pay for the free version."],
  ["Do I need to link my bank?", "No. We only keep the tally. You pay each other however you like, and record it in two taps."],
  ["Do my friends need an account?", "Not to be added. Invite them by email and add expenses for them straight away. When they sign up with that email, everything is there."],
  ["Can I get my data out?", "Any time, as a spreadsheet file, from your account or from any group."],
  ["Can I import from another app?", "Not yet. It's on the list."],
];

export default async function Landing() {
  if (await currentUserId()) redirect("/dashboard");
  return (
    <>
      <header className="mx-auto flex max-w-content items-center justify-between px-6 py-6">
        <span className="flex items-center gap-2 text-lg font-bold"><Logo className="h-8 w-8" />{BRAND.name}</span>
        <Link href="/login" className="text-sm font-semibold underline">Log in</Link>
      </header>
      <main className="mx-auto flex max-w-content flex-col gap-20 px-6 pb-20">
        <section className="grid items-center gap-10 pt-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="flex flex-col items-start gap-5">
            <h1 className="text-display">Split the bill. Skip the awkward maths.</h1>
            <p className="max-w-lg text-text-muted">Add what you paid in seconds, as often as you like. See who owes who at a glance. Pay back however you already pay. Free, with no ads and no daily limits.</p>
            <ButtonLink href="/login" size="lg">Start a group, free</ButtonLink>
          </div>
          <Image src="/product-group.png" alt="A trip group in Allsquare: two expenses, each person's balance, and the payments needed to settle up." width={1440} height={900} priority className="rounded-lg border border-border shadow-pop" />
        </section>

        <section aria-labelledby="problem" className="flex max-w-2xl flex-col gap-3">
          <h2 id="problem" className="text-xl">Splitting costs shouldn't cost you</h2>
          <p className="text-text-muted">Most of us split costs a few times a year: a trip, a party, a new flat. Paying a monthly subscription for that makes no sense. Neither does a free plan that rations how many expenses you can add, or makes you wait before each one.</p>
          <p className="text-text-muted">{BRAND.name} does the one job, well, for free: keep a fair tally and tell you who owes who.</p>
        </section>

        <section aria-labelledby="how" className="flex flex-col gap-6">
          <h2 id="how" className="text-xl">How it works</h2>
          <ol className="grid gap-6 md:grid-cols-3">
            {[["Make a group", "Name it and invite people by email. They don't need to sign up first."], ["Add what you paid", "Type the amount and who it was for. Split it evenly or any other way."], ["Settle up", "See the fewest payments to get everyone even. Pay with the app you already use."]].map(([t, b], i) => (
              <li key={t} className="flex flex-col gap-2"><span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-pill bg-accent font-bold text-on-accent">{i + 1}</span><h3 className="text-lg">{t}</h3><p className="text-sm text-text-muted">{b}</p></li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="why" className="flex flex-col gap-6">
          <h2 id="why" className="text-xl">What's different</h2>
          <ul className="grid gap-6 md:grid-cols-2">
            {fixes.map(({ icon: I, title, body }) => (
              <li key={title} className="flex gap-4 rounded-lg border border-border p-6"><I aria-hidden className="h-6 w-6 shrink-0 text-accent" /><div><h3 className="text-lg">{title}</h3><p className="text-sm text-text-muted">{body}</p></div></li>
            ))}
          </ul>
          <ul className="grid gap-6 md:grid-cols-3">
            {parity.map(({ icon: I, title, body }) => (
              <li key={title} className="flex flex-col gap-2 p-2"><I aria-hidden className="h-6 w-6 text-accent" /><h3 className="text-lg">{title}</h3><p className="text-sm text-text-muted">{body}</p></li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="price" className="flex flex-col items-start gap-3 rounded-lg bg-surface p-8">
          <h2 id="price" className="text-xl">Price: free</h2>
          <p className="max-w-2xl text-text-muted">Everything above costs nothing, with no ads and no limits. If we add paid extras one day, they'll be for things that cost us money to run, like receipt scanning, and the basics will stay free.</p>
        </section>

        <section aria-labelledby="faq" className="flex max-w-2xl flex-col gap-4">
          <h2 id="faq" className="text-xl">Questions</h2>
          {faq.map(([q, a]) => (
            <details key={q} className="rounded-md border border-border p-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 text-sm text-text-muted">{a}</p></details>
          ))}
        </section>

        <section className="flex flex-col items-center gap-4 text-center">
          <h2 className="text-xl">Ready when your next trip is</h2>
          <ButtonLink href="/login" size="lg">Start a group, free</ButtonLink>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
