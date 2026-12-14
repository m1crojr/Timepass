import Link from "next/link";
import { formatCents } from "@/lib/money";
import type { Expense, User } from "@/lib/data/types";
import { CategoryIcon, cx, dayParts } from "./ui";

export function ExpenseRow({ e, me, users }: { e: Expense; me: string; users: Record<string, User> }) {
  const { mon, day } = dayParts(e.date);
  const mine = e.shares.find((s) => s.userId === me);
  const net = mine ? mine.paidCents - mine.owedCents : 0;
  const payers = e.shares.filter((s) => s.paidCents > 0);
  const name = (id: string) => (id === me ? "You" : users[id]?.name.split(" ")[0] ?? "Someone");
  let line: string;
  if (e.isPayment) {
    const to = e.shares.find((s) => s.owedCents > 0)!;
    line = `${name(payers[0].userId)} paid ${name(to.userId) === "You" ? "you" : name(to.userId)}`;
  } else line = payers.length > 1 ? `${payers.length} people paid ${formatCents(e.costCents, e.currency)}` : `${name(payers[0].userId)} paid ${formatCents(e.costCents, e.currency)}`;

  return (
    <li>
      <Link href={`/expenses/${e.id}`} className={cx("flex items-center gap-3 px-4 py-3 hover:bg-surface rounded-md", e.deletedAt && "opacity-60")}>
        <span className="w-9 text-center leading-tight text-text-muted" aria-hidden>
          <span className="block text-xs uppercase">{mon}</span>
          <span className="block text-lg">{day}</span>
        </span>
        <CategoryIcon category={e.isPayment ? "payment" : e.category} />
        <span className="min-w-0 flex-1">
          <span className={cx("block truncate font-semibold", e.deletedAt && "line-through")}>{e.isPayment ? "Payment" : e.description}</span>
          <span className="block truncate text-sm text-text-muted">{line}</span>
        </span>
        {!e.isPayment && (
          <span className={cx("flex flex-col items-end leading-tight text-right", net > 0 ? "text-owed" : net < 0 ? "text-owe" : "text-settled")}>
            <span className="text-xs">{net > 0 ? "you lent" : net < 0 ? "you borrowed" : "not involved"}</span>
            {net !== 0 && <span className="tabular font-semibold">{formatCents(Math.abs(net), e.currency)}</span>}
          </span>
        )}
        {e.isPayment && <span className="tabular font-semibold text-text-muted">{formatCents(e.costCents, e.currency)}</span>}
      </Link>
    </li>
  );
}
