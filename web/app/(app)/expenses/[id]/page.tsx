import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { getExpense, getUsers, listComments, getGroup } from "@/lib/data";
import { AppError } from "@/lib/data/types";
import { requireUser } from "@/lib/server/session";
import { formatCents } from "@/lib/money";
import { ActionForm, Submit } from "@/components/action-form";
import { Avatar, ButtonLink, CategoryIcon, PageHeader, inputClass } from "@/components/ui";
import { addCommentAction, deleteExpenseAction } from "@/lib/server/actions";

const MODE_LABEL = { equal: "split equally", exact: "split by exact amounts", percent: "split by percentage", shares: "split by shares", adjust: "split with adjustments" };
export default async function ExpenseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const me = await requireUser();
  let e; try { e = await getExpense(me.id, id); } catch (x) { if (x instanceof AppError) notFound(); throw x; }
  const comments = await listComments(me.id, id);
  const users = await getUsers(Array.from(new Set([...e.shares.map((s) => s.userId), ...comments.map((c) => c.userId), e.createdBy])));
  const group = e.groupId ? await getGroup(me.id, e.groupId) : null;
  const n = (uid: string) => (uid === me.id ? "You" : users[uid]?.name ?? "Someone");
  const d = new Date(e.date + "T00:00:00Z").toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeader left={<CategoryIcon category={e.isPayment ? "payment" : e.category} />}
        title={<span className={e.deletedAt ? "line-through" : ""}>{e.isPayment ? "Payment" : e.description}</span>}
        subtitle={<>{d}{group && <> · <Link className="underline" href={`/groups/${group.id}`}>{group.name}</Link></>}</>}
        actions={!e.deletedAt && !e.isPayment ? <ButtonLink href={`/expenses/${id}/edit`} variant="secondary"><Pencil aria-hidden className="h-4 w-4" />Edit</ButtonLink> : undefined} />
      {e.deletedAt && <p role="status" className="rounded-md bg-owe-bg px-3 py-2 text-sm text-owe">This was deleted. It doesn't count towards anyone's balance.</p>}
      <p className="tabular text-display">{formatCents(e.costCents, e.currency)}</p>
      {!e.isPayment && <p className="text-sm text-text-muted">Added by {n(e.createdBy)}, {MODE_LABEL[e.splitMode]}.</p>}
      <ul className="flex flex-col gap-2">
        {e.shares.map((s) => (
          <li key={s.userId} className="flex items-center gap-3">
            <Avatar user={users[s.userId]} size={32} />
            <span className="flex-1 text-sm">
              {e.isPayment ? (s.paidCents ? <>{n(s.userId)} paid <b className="tabular">{formatCents(s.paidCents, e.currency)}</b></> : <>{n(s.userId)} received it</>) :
                <>{n(s.userId)}{s.paidCents > 0 && <> paid <b className="tabular">{formatCents(s.paidCents, e.currency)}</b> and</>} {s.userId === me.id ? "owe" : "owes"} <b className="tabular">{formatCents(s.owedCents, e.currency)}</b></>}
            </span>
          </li>
        ))}
      </ul>
      {e.notes && <p className="whitespace-pre-wrap rounded-md bg-surface p-3 text-sm">{e.notes}</p>}
      <ActionForm action={deleteExpenseAction}>
        <input type="hidden" name="id" value={id} /><input type="hidden" name="deleted" value={e.deletedAt ? "false" : "true"} />
        <Submit variant={e.deletedAt ? "secondary" : "ghost"} size="sm">{e.deletedAt ? "Restore" : "Delete"}</Submit>
      </ActionForm>
      <section aria-labelledby="comments" className="flex flex-col gap-3 border-t border-border pt-4">
        <h2 id="comments" className="text-lg">Comments</h2>
        {comments.length === 0 ? <p className="text-sm text-text-muted">No comments.</p> : (
          <ul className="flex flex-col gap-3">{comments.map((c) => <li key={c.id} className="flex gap-2"><Avatar user={users[c.userId]} size={24} /><div><p className="text-xs text-text-muted">{n(c.userId)} · {new Date(c.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</p><p className="whitespace-pre-wrap text-sm">{c.body}</p></div></li>)}</ul>
        )}
        <ActionForm action={addCommentAction} className="flex flex-col gap-2">
          <input type="hidden" name="expenseId" value={id} />
          <label htmlFor="body" className="sr-only">Add a comment</label>
          <textarea id="body" name="body" maxLength={2000} placeholder="Add a comment" className={`${inputClass} h-20 py-2`} />
          <Submit variant="secondary" size="sm" className="self-start">Post</Submit>
        </ActionForm>
      </section>
    </div>
  );
}
