import { getGroup, getInvite, getUser } from "@/lib/data";
import { ButtonLink } from "@/components/ui";
import { currentUserId } from "@/lib/server/session";

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = getInvite(token);
  const expired = inv && new Date(inv.expiresAt) < new Date();
  const inviter = inv ? getUser(inv.invitedBy) : null;
  const group = inv?.groupId && inviter ? (() => { try { return getGroup(inviter.id, inv.groupId!); } catch { return null; } })() : null;
  const signedIn = !!(await currentUserId());
  return (
    <main className="mx-auto flex max-w-sm flex-col gap-4 px-6 py-16">
      {!inv ? <><h1 className="text-xl">This link doesn't work</h1><p className="text-text-muted">Ask whoever invited you to send a new one.</p></> :
        expired ? <><h1 className="text-xl">This invite has expired</h1><p className="text-text-muted">Ask {inviter?.name ?? "them"} for a new link.</p></> : (
          <>
            <h1 className="text-xl">{inviter?.name} invited you{group ? <> to “{group.name}”</> : ""}</h1>
            <p className="text-text-muted">Sign in with <b>{inv.email}</b> and anything already added for you will be waiting.</p>
            <ButtonLink href={signedIn && group ? `/groups/${group.id}` : `/login?next=${encodeURIComponent(group ? `/groups/${group.id}` : "/dashboard")}`} size="lg">{signedIn ? "Open the group" : "Join"}</ButtonLink>
          </>
        )}
    </main>
  );
}
