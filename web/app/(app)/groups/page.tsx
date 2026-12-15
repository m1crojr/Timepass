import { Plus, Users } from "lucide-react";
import { getGroupBalances, listGroups } from "@/lib/data";
import { requireUser } from "@/lib/server/session";
import { AmountList, ButtonLink, EmptyState, GroupAvatar, PageHeader, Row } from "@/components/ui";

export const metadata = { title: "Groups" };
export default async function Groups() {
  const me = await requireUser();
  const groups = await listGroups(me.id);
  const nets = await Promise.all(groups.map((g) => getGroupBalances(me.id, g.id).then((b) => b.net)));
  return (
    <>
      <PageHeader title="Groups" actions={<ButtonLink href="/groups/new"><Plus aria-hidden className="h-4 w-4" />New group</ButtonLink>} />
      {groups.length === 0 ? (
        <EmptyState icon={<Users className="h-10 w-10" />} title="No groups yet" body="Make one for your flat, a trip or anything you share costs on." action={<ButtonLink href="/groups/new">Create a group</ButtonLink>} />
      ) : (
        <ul>
          {groups.map((g, i) => {
            const net = nets[i];
            const mine = Object.fromEntries(Object.entries(net).map(([c, m]) => [c, m[me.id] ?? 0]));
            return <Row key={g.id} href={`/groups/${g.id}`} left={<GroupAvatar type={g.type} />} title={g.name} subtitle={`${g.memberIds.length} people`} right={<AmountList byCurrency={mine} perspective="short" />} />;
          })}
        </ul>
      )}
    </>
  );
}
