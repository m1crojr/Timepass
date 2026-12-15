import { getUsers, listFriends, listGroups } from "@/lib/data";
import { requireUser } from "@/lib/server/session";
import { ExpenseForm } from "@/components/expense-form";
import { EmptyState, ButtonLink, PageHeader } from "@/components/ui";

export const metadata = { title: "Add expense" };
export default async function NewExpense({ searchParams }: { searchParams: Promise<{ group?: string; friend?: string }> }) {
  const { group, friend } = await searchParams;
  const me = await requireUser();
  const groups = await listGroups(me.id); const friends = await listFriends(me.id);
  const contexts = [
    ...groups.map((g) => ({ id: g.id, label: g.name, memberIds: g.memberIds })),
    ...friends.map((f) => ({ id: `f:${f.id}`, label: `${f.name} (no group)`, memberIds: [me.id, f.id] })),
  ];
  if (!contexts.length) return <EmptyState title="Who are you splitting with?" body="Create a group or add a friend first." action={<ButtonLink href="/groups/new">Create a group</ButtonLink>} />;
  const users = await getUsers(Array.from(new Set(contexts.flatMap((c) => c.memberIds))));
  const initial = group && contexts.some((c) => c.id === group) ? group : friend ? `f:${friend}` : contexts[0].id;
  const back = group ? `/groups/${group}` : friend ? `/friends/${friend}` : "/dashboard";
  return (
    <div className="max-w-xl">
      <PageHeader title="Add an expense" />
      <ExpenseForm me={me} contexts={contexts} users={users} initialContext={initial} back={back} />
    </div>
  );
}
