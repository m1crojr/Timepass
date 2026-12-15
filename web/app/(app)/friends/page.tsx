import { UserRound } from "lucide-react";
import { getDashboard, listFriends } from "@/lib/data";
import { requireUser } from "@/lib/server/session";
import { ActionForm, Submit } from "@/components/action-form";
import { AmountList, Avatar, EmptyState, PageHeader, Row, inputClass } from "@/components/ui";
import { addFriendAction } from "@/lib/server/actions";

export const metadata = { title: "Friends" };
export default async function Friends() {
  const me = await requireUser();
  const friends = await listFriends(me.id); const dash = await getDashboard(me.id);
  return (
    <>
      <PageHeader title="Friends" />
      <ActionForm action={addFriendAction} className="mb-6 flex flex-wrap items-end gap-2">
        <label htmlFor="email" className="sr-only">Friend's email</label>
        <input id="email" name="email" type="email" placeholder="Add a friend by email" className={`${inputClass} max-w-xs`} />
        <Submit variant="secondary">Add friend</Submit>
      </ActionForm>
      {friends.length === 0 ? <EmptyState icon={<UserRound className="h-10 w-10" />} title="No friends yet" body="Add someone by email to split costs outside a group." /> : (
        <ul>{friends.map((f) => <Row key={f.id} href={`/friends/${f.id}`} left={<Avatar user={f} />} title={f.name} subtitle={f.isPlaceholder ? "Invited, hasn't joined yet" : f.email} right={<AmountList byCurrency={dash[f.id] ?? {}} />} />)}</ul>
      )}
    </>
  );
}
