import { redirect } from "next/navigation";
import { Scale, Users, ArrowRightLeft } from "lucide-react";
import { currentUserId } from "@/lib/server/session";
import { ButtonLink } from "@/components/ui";

export default async function Landing() {
  if (await currentUserId()) redirect("/dashboard");
  const points = [
    { icon: Users, title: "One place per group", body: "Flatmates, a trip, a couple. Everyone sees the same numbers." },
    { icon: Scale, title: "Split it any way", body: "Evenly, by exact amounts, by percentage or by shares. The cents always add up." },
    { icon: ArrowRightLeft, title: "Fewest payments", body: "We work out the shortest way to get everyone back to zero." },
  ];
  return (
    <main className="mx-auto flex max-w-content flex-col gap-12 px-6 py-16">
      <section className="flex flex-col items-start gap-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-text-muted">Split</p>
        <h1 className="text-display max-w-xl">Shared costs, without the awkward maths.</h1>
        <p className="max-w-lg text-text-muted">Log what you paid in a few seconds. See who owes whom at a glance. Settle up when it suits you.</p>
        <div className="flex gap-3"><ButtonLink href="/login" size="lg">Get started</ButtonLink><ButtonLink href="/login" size="lg" variant="secondary">Log in</ButtonLink></div>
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
