import { notFound } from "next/navigation";
import { getGroup, getUsers, listGroupExpenses } from "@/lib/data";
import { AppError } from "@/lib/data/types";
import { requireUser } from "@/lib/server/session";
import { EmptyState, PageHeader } from "@/components/ui";
import { ExpenseRow } from "@/components/expense-row";

export default async function Deleted({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const me = await requireUser();
  let g; try { g = await getGroup(me.id, id); } catch (e) { if (e instanceof AppError) notFound(); throw e; }
  const items = (await listGroupExpenses(me.id, id, { includeDeleted: true })).filter((e) => e.deletedAt);
  const users = await getUsers(g.memberIds.concat(items.flatMap((e) => e.shares.map((s) => s.userId))));
  return (
    <>
      <PageHeader title="Deleted expenses" subtitle={g.name} />
      {items.length === 0 ? <EmptyState title="Nothing deleted" body="Deleted expenses show up here so you can bring them back." /> :
        <ul>{items.map((e) => <ExpenseRow key={e.id} e={e} me={me.id} users={users} />)}</ul>}
    </>
  );
}
