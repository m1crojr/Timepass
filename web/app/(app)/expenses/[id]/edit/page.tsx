import { notFound } from "next/navigation";
import { getExpense, getGroup, getUsers } from "@/lib/data";
import { AppError } from "@/lib/data/types";
import { requireUser } from "@/lib/server/session";
import { ExpenseForm } from "@/components/expense-form";
import { PageHeader } from "@/components/ui";

export default async function EditExpense({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const me = await requireUser();
  let e; try { e = getExpense(me.id, id); } catch (x) { if (x instanceof AppError) notFound(); throw x; }
  if (e.isPayment) notFound();
  const ctx = e.groupId ? (() => { const g = getGroup(me.id, e.groupId!); return { id: g.id, label: g.name, memberIds: g.memberIds }; })()
    : (() => { const other = e.shares.find((s) => s.userId !== me.id)?.userId ?? me.id; return { id: `f:${other}`, label: "Outside groups", memberIds: e.shares.map((s) => s.userId) }; })();
  const users = getUsers(Array.from(new Set([...ctx.memberIds, ...e.shares.map((s) => s.userId)])));
  ctx.memberIds = Array.from(new Set([...ctx.memberIds, ...e.shares.map((s) => s.userId)]));
  return (
    <div className="max-w-xl">
      <PageHeader title="Edit expense" />
      <ExpenseForm me={me} contexts={[ctx]} users={users} initialContext={ctx.id} expense={e} back={`/expenses/${id}`} />
    </div>
  );
}
