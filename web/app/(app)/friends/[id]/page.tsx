import { notFound } from "next/navigation";
import { Plus, Receipt } from "lucide-react";
import { getFriendBalance, getFriendBreakdown, getUsers, listFriends, listFriendExpenses, listGroups } from "@/lib/data";
import { requireUser } from "@/lib/server/session";
import { AmountList, Avatar, ButtonLink, EmptyState, MonthDivider, PageHeader, monthLabel } from "@/components/ui";
import { ExpenseRow } from "@/components/expense-row";
import { formatCents } from "@/lib/money";

export default async function Friend({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const me = await requireUser();
  const friend = (await listFriends(me.id)).find((f) => f.id === id);
  if (!friend) notFound();
  const bal = await getFriendBalance(me.id, id);
  const breakdown = await getFriendBreakdown(me.id, id);
  const groups = Object.fromEntries((await listGroups(me.id)).map((g) => [g.id, g.name]));
  const expenses = await listFriendExpenses(me.id, id);
  const users = await getUsers(Array.from(new Set(expenses.flatMap((e) => e.shares.map((s) => s.userId)).concat([me.id, id]))));
  const owes = Object.entries(bal).find(([, v]) => v !== 0);
  let last = "";
  return (
    <>
      <PageHeader left={<Avatar user={friend} size={64} />} title={friend.name} subtitle={<span className="flex"><AmountList byCurrency={bal} /></span>}
        actions={<>
          <ButtonLink href={`/expenses/new?friend=${id}`}><Plus aria-hidden className="h-4 w-4" />Add expense</ButtonLink>
          <ButtonLink href={owes ? `/settle?friend=${id}&from=${owes[1] > 0 ? id : me.id}&to=${owes[1] > 0 ? me.id : id}&amount=${Math.abs(owes[1])}&currency=${owes[0]}` : `/settle?friend=${id}`} variant="secondary">Settle up</ButtonLink>
        </>} />
      {breakdown.length > 0 && (
        <ul aria-label="Where it comes from" className="mb-4 flex flex-col gap-1 text-sm text-text-muted">
          {breakdown.map((b, i) => <li key={i}>{b.groupId ? `In “${groups[b.groupId]}”` : "Outside groups"}: {b.amountCents > 0 ? `${friend.name.split(" ")[0]} owes you` : "you owe"} {formatCents(Math.abs(b.amountCents), b.currency)}</li>)}
        </ul>
      )}
      {expenses.length === 0 ? <EmptyState icon={<Receipt className="h-10 w-10" />} title="Nothing shared yet" body={`Add something you and ${friend.name.split(" ")[0]} split.`} /> : (
        <ul>{expenses.flatMap((e) => { const m = monthLabel(e.date); const out = []; if (m !== last) { last = m; out.push(<MonthDivider key={m} label={m} />); } out.push(<ExpenseRow key={e.id} e={e} me={me.id} users={users} />); return out; })}</ul>
      )}
    </>
  );
}
