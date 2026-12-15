import { getGroup, getGroupBalances, getUsers, listFriends, getDashboard } from "@/lib/data";
import { requireUser } from "@/lib/server/session";
import { ActionForm, Submit } from "@/components/action-form";
import { EmptyState, Field, PageHeader, inputClass } from "@/components/ui";
import { recordPaymentAction } from "@/lib/server/actions";
import { CURRENCIES, centsToInput, formatCents } from "@/lib/money";
import { payUrls } from "@/lib/paylinks";
import Link from "next/link";
import { LocalDateInput } from "@/components/local-date";

export const metadata = { title: "Settle up" };
export default async function Settle({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams; const me = await requireUser();
  let people: string[]; let groupId = ""; let suggestions: { from: string; to: string; amountCents: number; currency: string }[] = [];
  if (q.group) {
    const g = await getGroup(me.id, q.group); groupId = g.id; people = g.memberIds;
    suggestions = (await getGroupBalances(me.id, g.id)).transfers.filter((t) => t.from === me.id || t.to === me.id);
  } else {
    people = [me.id, ...(await listFriends(me.id)).map((f) => f.id)];
    const dash = await getDashboard(me.id);
    suggestions = Object.entries(dash).flatMap(([uid, cur]) => Object.entries(cur).filter(([, v]) => v).map(([c, v]) => (v > 0 ? { from: uid, to: me.id, amountCents: v, currency: c } : { from: me.id, to: uid, amountCents: -v, currency: c })));
    if (q.friend) suggestions = suggestions.filter((s) => s.from === q.friend || s.to === q.friend);
  }
  const users = await getUsers(Array.from(new Set([...people, ...suggestions.flatMap((s) => [s.from, s.to])])));
  const n = (uid: string) => (uid === me.id ? "You" : users[uid]?.name ?? "?");
  const from = q.from ?? suggestions[0]?.from ?? me.id;
  const to = q.to ?? suggestions[0]?.to ?? people.find((p) => p !== me.id) ?? "";
  const amount = q.amount ? centsToInput(Number(q.amount)) : suggestions[0] ? centsToInput(suggestions[0].amountCents) : "";
  const currency = q.currency ?? suggestions[0]?.currency ?? me.defaultCurrency;
  const back = groupId ? `/groups/${groupId}` : q.friend ? `/friends/${q.friend}` : "/dashboard";

  if (people.length < 2) return <EmptyState title="Nobody to settle with" body="Add a friend or a group first." />;
  return (
    <div className="flex max-w-lg flex-col gap-6">
      <PageHeader title="Record a payment" subtitle="For money that changed hands outside the app: cash, a bank transfer, anything." />
      {suggestions.length > 0 ? (
        <section aria-labelledby="sugg">
          <h2 id="sugg" className="mb-2 text-sm font-semibold text-text-muted">Suggested</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {suggestions.map((s, i) => (
              <li key={i}><Link className="block rounded-md px-3 py-2 hover:bg-surface" href={`/settle?${new URLSearchParams({ ...(groupId ? { group: groupId } : {}), ...(q.friend ? { friend: q.friend } : {}), from: s.from, to: s.to, amount: String(s.amountCents), currency: s.currency })}`}>
                {n(s.from)} → {n(s.to)}: <b className="tabular">{formatCents(s.amountCents, s.currency)}</b></Link></li>
            ))}
          </ul>
        </section>
      ) : <p role="status" className="text-sm text-text-muted">You're settled up here. You can still record a payment.</p>}
      {from === me.id && to && users[to] && (() => {
        const links = payUrls(users[to].payLinks, Number(q.amount) || suggestions.find((s) => s.from === me.id && s.to === to)?.amountCents, currency);
        return (
          <section aria-labelledby="payvia" className="flex flex-col gap-2 rounded-lg border border-border p-4">
            <h2 id="payvia" className="text-sm font-semibold">Pay {users[to].name.split(" ")[0]}</h2>
            {links.length ? (
              <>
                <div className="flex flex-wrap gap-2">{links.map((l) => <a key={l.provider} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:bg-surface">{l.label}<span className="sr-only"> (opens in a new tab)</span></a>)}</div>
                <p className="text-xs text-text-muted">Opens their payment app. Come back and record the payment below when it's sent.</p>
              </>
            ) : <p className="text-xs text-text-muted">{users[to].name.split(" ")[0]} hasn't added a payment app. Pay them however you like, then record it below.</p>}
          </section>
        );
      })()}
      <ActionForm action={recordPaymentAction} className="flex flex-col gap-4">
        <input type="hidden" name="groupId" value={groupId} /><input type="hidden" name="back" value={back} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Paid by" htmlFor="from"><select id="from" name="from" defaultValue={from} className={inputClass}>{people.map((p) => <option key={p} value={p}>{n(p)}</option>)}</select></Field>
          <Field label="Paid to" htmlFor="to"><select id="to" name="to" defaultValue={to} className={inputClass}>{people.map((p) => <option key={p} value={p}>{n(p)}</option>)}</select></Field>
        </div>
        <div className="grid grid-cols-[7rem_1fr] gap-3">
          <Field label="Currency" htmlFor="currency"><select id="currency" name="currency" defaultValue={currency} className={inputClass}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Amount" htmlFor="amount"><input id="amount" name="amount" inputMode="decimal" defaultValue={amount} className={`${inputClass} tabular text-lg`} /></Field>
        </div>
        <Field label="Date" htmlFor="date"><LocalDateInput id="date" name="date" className={inputClass} /></Field>
        <Submit size="lg">Record payment</Submit>
      </ActionForm>
    </div>
  );
}
