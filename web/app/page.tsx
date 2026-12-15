import { redirect } from "next/navigation";
import { Scale, Users, ArrowRightLeft } from "lucide-react";
import { currentUserId } from "@/lib/server/session";
import { ButtonLink } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { Logo } from "@/components/logo";

export default async function Landing() {
  if (await currentUserId()) redirect("/dashboard");
  const points = [
    { icon: Users, title: "One tally per group", body: "A trip, a flat, a dinner club. Everyone sees the same numbers, to the cent." },
    { icon: Scale, title: "Split it any way", body: "Evenly, by exact amounts, by percentage or by shares. The cents always add up." },
    { icon: ArrowRightLeft, title: "Pay back your way", body: "We work out the fewest payments. You send them with the app you already use. We never touch your money." },
  ];
  return (
    <main className="mx-auto flex max-w-content flex-col gap-12 px-6 py-16">
      <section className="flex flex-col items-start gap-4">
        <p className="flex items-center gap-2 text-lg font-bold"><Logo className="h-8 w-8" />{BRAND.name}</p>
        <h1 className="text-display max-w-xl">Split the bill. Skip the awkward maths.</h1>
        <p className="max-w-lg text-text-muted">Add what you paid in seconds, as often as you like. See who owes who at a glance. Pay back however you already pay. Free, with no ads and no daily limits.</p>
        <div className="flex gap-3"><ButtonLink href="/login" size="lg">Start a group, free</ButtonLink><ButtonLink href="/login" size="lg" variant="secondary">Log in</ButtonLink></div>
      </section>
      <ul className="grid gap-6 md:grid-cols-3">
        {points.map(({ icon: I, title, body }) => (
          <li key={title} className="flex flex-col gap-2 rounded-lg border border-border p-6">
            <I aria-hidden className="h-6 w-6 text-accent" /><h2 className="text-lg">{title}</h2><p className="text-sm text-text-muted">{body}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
