import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, Settings, Receipt } from "lucide-react";
import { getGroup, getGroupBalances, getUsers, listGroupExpenses } from "@/lib/data";
import { AppError } from "@/lib/data/types";
import { requireUser } from "@/lib/server/session";
import { Amount, Avatar, ButtonLink, EmptyState, GroupAvatar, MonthDivider, PageHeader, monthLabel } from "@/components/ui";
import { ExpenseRow } from "@/components/expense-row";
import { formatCents } from "@/lib/money";

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireUser();
  let group;
  try { group = await getGroup(me.id, id); } catch (e) { if (e instanceof AppError) notFound(); throw e; }
  const expenses = await listGroupExpenses(me.id, id);
  const { net, transfers } = await getGroupBalances(me.id, id);
  const users = await getUsers(Array.from(new Set([...group.memberIds, ...expenses.flatMap((e) => e.shares.map((s) => s.userId))])));
  const n = (uid: string) => (uid === me.id ? "You" : users[uid]?.name.split(" ")[0]);

  let lastMonth = "";
  return (
    <>
      <PageHeader left={<GroupAvatar type={group.type} size={64} />} title={group.name} subtitle={`${group.memberIds.length} people · ${group.simplifyDebts ? "simplified debts on" : "simplified debts off"}`}
        actions={<>
          <ButtonLink href={`/expenses/new?group=${id}`}><Plus aria-hidden className="h-4 w-4" />Add expense</ButtonLink>
          <ButtonLink href={`/settle?group=${id}`} variant="secondary">Settle up</ButtonLink>
          <ButtonLink href={`/groups/${id}/settings`} variant="ghost" aria-label="Group settings"><Settings aria-hidden className="h-4 w-4" /></ButtonLink>
        </>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <section aria-label="Expenses">
          {expenses.length === 0 ? (
            <EmptyState icon={<Receipt className="h-10 w-10" />} title="Nothing here yet" body="Add the first thing someone paid for, and balances will show up here." action={<ButtonLink href={`/expenses/new?group=${id}`}>Add an expense</ButtonLink>} />
          ) : (
            <ul>
              {expenses.flatMap((e) => {
                const m = monthLabel(e.date); const out = [];
                if (m !== lastMonth) { lastMonth = m; out.push(<MonthDivider key={`m-${m}`} label={m} />); }
                out.push(<ExpenseRow key={e.id} e={e} me={me.id} users={users} />);
                return out;
              })}
            </ul>
          )}
        </section>
        <aside aria-labelledby="bal" className="flex flex-col gap-4">
          <section>
            <h2 id="bal" className="mb-2 text-sm font-semibold uppercase tracking-wide text-text-muted">Balances</h2>
            <ul className="flex flex-col gap-2">
              {group.memberIds.map((uid) => {
                const entries = Object.entries(net).map(([c, m]) => [c, m[uid] ?? 0] as const).filter(([, v]) => v);
                return (
                  <li key={uid} className="flex items-center gap-2">
                    <Avatar user={users[uid]} size={32} />
                    <span className="min-w-0 flex-1 truncate text-sm">{uid === me.id ? "You" : users[uid].name}</span>
                    {entries.length === 0 ? <span className="text-xs text-settled">settled up</span> :
                      entries.map(([c, v]) => <span key={c} className={`text-right text-xs ${v > 0 ? "text-owed" : "text-owe"}`}>{v > 0 ? "gets back" : "owes"} <span className="tabular font-semibold">{formatCents(Math.abs(v), c)}</span></span>)}
                  </li>
                );
              })}
            </ul>
          </section>
          {transfers.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-text-muted">To settle up</h2>
              <ul className="flex flex-col gap-2 text-sm">
                {transfers.map((t, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 rounded-md bg-surface px-3 py-2">
                    <span>{n(t.from)} → {n(t.to)} <span className="tabular font-semibold">{formatCents(t.amountCents, t.currency)}</span></span>
                    {(t.from === me.id || t.to === me.id) && <Link className="text-xs font-semibold text-accent underline" href={`/settle?group=${id}&from=${t.from}&to=${t.to}&amount=${t.amountCents}&currency=${t.currency}`}>Record</Link>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="flex gap-4"><Link href={`/groups/${id}/deleted`} className="text-xs text-text-muted underline">Deleted expenses</Link><a href={`/api/export?group=${id}`} download className="text-xs text-text-muted underline">Download CSV</a></div>
        </aside>
      </div>
    </>
  );
}
