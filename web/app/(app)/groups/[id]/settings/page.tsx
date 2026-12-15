import { notFound } from "next/navigation";
import { getGroup, getGroupBalances, getUsers } from "@/lib/data";
import { AppError } from "@/lib/data/types";
import { requireUser } from "@/lib/server/session";
import { ActionForm, Submit } from "@/components/action-form";
import { Avatar, Field, PageHeader, inputClass } from "@/components/ui";
import { addMemberAction, deleteGroupAction, removeMemberAction, updateGroupAction } from "@/lib/server/actions";

export const metadata = { title: "Group settings" };
export default async function GroupSettings({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const me = await requireUser();
  let g; try { g = await getGroup(me.id, id); } catch (e) { if (e instanceof AppError) notFound(); throw e; }
  const users = await getUsers(g.memberIds);
  const net = (await getGroupBalances(me.id, id)).net;
  const hasBalance = (uid: string) => Object.values(net).some((m) => (m[uid] ?? 0) !== 0);
  return (
    <div className="flex max-w-lg flex-col gap-8">
      <PageHeader title="Group settings" subtitle={g.name} />
      <ActionForm action={updateGroupAction} success="Saved." className="flex flex-col gap-4">
        <input type="hidden" name="groupId" value={id} />
        <Field label="Name" htmlFor="name"><input id="name" name="name" defaultValue={g.name} maxLength={100} className={inputClass} /></Field>
        <Field label="Type" htmlFor="type">
          <select id="type" name="type" defaultValue={g.type} className={inputClass}><option value="home">Home</option><option value="trip">Trip</option><option value="couple">Couple</option><option value="other">Other</option></select>
        </Field>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="simplify" defaultChecked={g.simplifyDebts} className="mt-1 h-5 w-5" />
          <span><span className="block font-semibold">Simplify debts</span><span className="block text-sm text-text-muted">Combine debts so the group needs as few payments as possible. Totals don't change.</span></span>
        </label>
        <Submit>Save</Submit>
      </ActionForm>

      <section aria-labelledby="members" className="flex flex-col gap-3">
        <h2 id="members" className="text-lg">People</h2>
        <ul className="flex flex-col gap-2">
          {g.memberIds.map((uid) => (
            <li key={uid} className="flex items-center gap-3">
              <Avatar user={users[uid]} size={32} />
              <span className="min-w-0 flex-1"><span className="block truncate">{users[uid].name}{uid === me.id && " (you)"}</span><span className="block truncate text-xs text-text-muted">{users[uid].email}{users[uid].isPlaceholder && " · invited"}</span></span>
              <ActionForm action={removeMemberAction}>
                <input type="hidden" name="groupId" value={id} /><input type="hidden" name="userId" value={uid} />
                {hasBalance(uid) ? <span className="text-xs text-text-muted">has a balance</span> : <Submit variant="ghost" size="sm">{uid === me.id ? "Leave" : "Remove"}</Submit>}
              </ActionForm>
            </li>
          ))}
        </ul>
        <ActionForm action={addMemberAction} success="Added." className="flex flex-col gap-2">
          <input type="hidden" name="groupId" value={id} />
          <Field label="Add someone by email" htmlFor="email"><input id="email" name="email" type="email" className={inputClass} /></Field>
          <Submit variant="secondary">Add to group</Submit>
        </ActionForm>
      </section>

      <section aria-labelledby="danger" className="flex flex-col gap-2 rounded-lg border border-danger p-4">
        <h2 id="danger" className="text-lg text-danger">Delete group</h2>
        <p className="text-sm text-text-muted">Removes the group and its expenses for everyone.</p>
        <ActionForm action={deleteGroupAction} className="flex flex-col gap-2"><input type="hidden" name="groupId" value={id} />
          <Field label='Type "delete" to confirm' htmlFor="confirm-del"><input id="confirm-del" name="confirm" autoComplete="off" className={inputClass} /></Field>
          <Submit variant="danger">Delete this group</Submit></ActionForm>
      </section>
    </div>
  );
}
