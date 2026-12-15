import { PartyPopper, Plus } from "lucide-react";
import { getDashboard, getUsers } from "@/lib/data";
import { requireUser } from "@/lib/server/session";
import { Amount, AmountList, Avatar, ButtonLink, EmptyState, PageHeader, Row } from "@/components/ui";
import { formatCents } from "@/lib/money";

export const metadata = { title: "Dashboard" };
export default async function Dashboard() {
  const me = await requireUser();
  const dash = await getDashboard(me.id);
  const people = Object.entries(dash).filter(([, c]) => Object.values(c).some((v) => v !== 0));
  const users = await getUsers(people.map(([id]) => id));
  const totals: Record<string, { owe: number; owed: number }> = {};
  for (const [, cur] of people) for (const [c, v] of Object.entries(cur)) { const t = (totals[c] ??= { owe: 0, owed: 0 }); v > 0 ? (t.owed += v) : (t.owe -= v); }
  const owedToMe = people.filter(([, c]) => Object.values(c).some((v) => v > 0));
  const iOwe = people.filter(([, c]) => Object.values(c).some((v) => v < 0));

  return (
    <>
      <PageHeader title="Dashboard" actions={<><ButtonLink href="/expenses/new"><Plus aria-hidden className="h-4 w-4" />Add expense</ButtonLink><ButtonLink href="/settle" variant="secondary">Settle up</ButtonLink></>} />
      {people.length === 0 ? (
        <EmptyState icon={<PartyPopper className="h-10 w-10" />} title="You're all square" body="Nobody owes anybody. When someone pays for something you share, add it here." action={<ButtonLink href="/expenses/new">Add an expense</ButtonLink>} />
      ) : (
        <>
          <section aria-label="Totals" className="mb-6 grid gap-3 sm:grid-cols-3">
            {Object.entries(totals).map(([c, t]) => (
              <div key={c} className="contents">
                <Stat label={`Total balance (${c})`} value={t.owed - t.owe} currency={c} />
                <div className="rounded-lg border border-border p-4"><p className="text-xs text-text-muted">You owe</p><p className="tabular text-lg text-owe">{formatCents(t.owe, c)}</p></div>
                <div className="rounded-lg border border-border p-4"><p className="text-xs text-text-muted">You are owed</p><p className="tabular text-lg text-owed">{formatCents(t.owed, c)}</p></div>
              </div>
            ))}
          </section>
          <div className="grid gap-6 md:grid-cols-2">
            <List title="You owe" items={iOwe} users={users} />
            <List title="Owes you" items={owedToMe} users={users} />
          </div>
        </>
      )}
    </>
  );
}
function Stat({ label, value, currency }: { label: string; value: number; currency: string }) {
  return <div className="flex items-center justify-between rounded-lg border border-border p-4"><p className="text-xs text-text-muted">{label}</p><Amount cents={value} currency={currency} perspective="short" /></div>;
}
function List({ title, items, users }: { title: string; items: [string, Record<string, number>][]; users: Record<string, import("@/lib/data/types").User> }) {
  return (
    <section aria-labelledby={title}>
      <h2 id={title} className="mb-2 text-sm font-semibold uppercase tracking-wide text-text-muted">{title}</h2>
      {items.length === 0 ? <p className="px-4 text-sm text-text-muted">Nobody.</p> : (
        <ul>{items.map(([id, cur]) => <Row key={id} href={`/friends/${id}`} left={<Avatar user={users[id]} />} title={users[id].name} subtitle={users[id].isPlaceholder ? "Invited, hasn't joined yet" : undefined} right={<AmountList byCurrency={cur} />} />)}</ul>
      )}
    </section>
  );
}
