import Link from "next/link";
import { Bell } from "lucide-react";
import { getUsers, listActivity, listGroups } from "@/lib/data";
import { requireUser } from "@/lib/server/session";
import { Avatar, EmptyState, PageHeader } from "@/components/ui";
import { formatCents } from "@/lib/money";
import type { Activity } from "@/lib/data/types";

export const metadata = { title: "Activity" };
export default async function ActivityPage() {
  const me = await requireUser();
  const items = await listActivity(me.id);
  const users = await getUsers(Array.from(new Set(items.flatMap((a) => [a.actorId, ...(a.type === "member_added" || a.type === "member_left" ? [a.subjectId!] : []), ...["from", "to"].map((k) => a.data[k] as string).filter(Boolean)]))));
  const groups = Object.fromEntries((await listGroups(me.id)).map((g) => [g.id, g.name]));
  const n = (uid?: string) => (!uid ? "someone" : uid === me.id ? "you" : users[uid]?.name.split(" ")[0] ?? "someone");
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const text = (a: Activity) => {
    const d = a.data as Record<string, string & number>;
    const where = a.groupId && groups[a.groupId] ? ` in “${groups[a.groupId]}”` : "";
    switch (a.type) {
      case "expense_added": return `${cap(n(a.actorId))} added “${d.description}” (${formatCents(d.costCents, d.currency)})${where}`;
      case "expense_updated": return `${cap(n(a.actorId))} changed “${d.description}”${where}`;
      case "expense_deleted": return `${cap(n(a.actorId))} deleted “${d.description}”${where}`;
      case "expense_restored": return `${cap(n(a.actorId))} restored “${d.description}”${where}`;
      case "payment_added": return `${cap(n(d.from))} paid ${n(d.to)} ${formatCents(d.amountCents, d.currency)}${where}`;
      case "group_created": return `${cap(n(a.actorId))} created “${d.name}”`;
      case "member_added": return `${cap(n(a.actorId))} added ${d.name}${where}`;
      case "member_left": return `${cap(n(a.subjectId ?? undefined))} left${where}`;
      case "comment_added": return `${cap(n(a.actorId))} commented on “${d.description}”`;
    }
  };
  const href = (a: Activity) => (a.type.startsWith("expense") || a.type === "payment_added" || a.type === "comment_added" ? `/expenses/${a.subjectId}` : a.groupId ? `/groups/${a.groupId}` : "#");
  return (
    <>
      <PageHeader title="Activity" />
      {items.length === 0 ? <EmptyState icon={<Bell className="h-10 w-10" />} title="Quiet so far" body="Whenever anyone adds, changes or settles something you're part of, it shows up here." /> : (
        <ul className="flex flex-col">
          {items.map((a) => (
            <li key={a.id}><Link href={href(a)} className="flex items-start gap-3 rounded-md px-4 py-3 hover:bg-surface">
              <Avatar user={users[a.actorId]} size={32} />
              <span className="flex-1"><span className="block text-sm">{text(a)}</span><span className="block text-xs text-text-muted">{new Date(a.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</span></span>
            </Link></li>
          ))}
        </ul>
      )}
    </>
  );
}
