// CSV export of every expense the signed-in user can see (one group, or all). Free, any time.
import { NextResponse, type NextRequest } from "next/server";
import { sessionUserId } from "@/lib/server/auth";
import { getUsers, listGroups, listGroupExpenses, listMyDirectExpenses } from "@/lib/data";
import { AppError } from "@/lib/data/types";

/** Quote a CSV field; neutralise spreadsheet formulas (=, +, -, @) so a description can't run in Excel. */
function cell(v: unknown) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  const me = await sessionUserId();
  if (!me) return new NextResponse("Sign in first.", { status: 401 });
  const gid = req.nextUrl.searchParams.get("group");
  try {
    const groups = (await listGroups(me)).filter((g) => !gid || g.id === gid);
    if (gid && !groups.length) throw new AppError("not_found", "Not found");
    const sets = await Promise.all(groups.map(async (g) => (await listGroupExpenses(me, g.id)).map((e) => ({ e, group: g.name }))));
    const rows = sets.flat();
    if (!gid) rows.push(...(await listMyDirectExpenses(me)).map((e) => ({ e, group: "" })));
    rows.sort((a, b) => b.e.date.localeCompare(a.e.date));
    const users = await getUsers(rows.flatMap((r) => r.e.shares.map((s) => s.userId)));
    const n = (id: string) => users[id]?.name ?? "Unknown";
    const lines = [["date", "group", "description", "category", "type", "currency", "total", "paid_by", "split", "your_share", "your_net"].join(",")];
    for (const { e, group } of rows) {
      const mine = e.shares.find((s) => s.userId === me);
      const money = (c: number) => (c / 100).toFixed(2);
      lines.push([e.date, group, e.isPayment ? "Payment" : e.description, e.category, e.isPayment ? "payment" : "expense", e.currency, money(e.costCents),
        e.shares.filter((s) => s.paidCents).map((s) => `${n(s.userId)} ${money(s.paidCents)}`).join("; "),
        e.shares.filter((s) => s.owedCents).map((s) => `${n(s.userId)} ${money(s.owedCents)}`).join("; "),
        money(mine?.owedCents ?? 0), money((mine?.paidCents ?? 0) - (mine?.owedCents ?? 0))].map(cell).join(","));
    }
    const name = gid ? `${groups[0].name.replace(/[^\w-]+/g, "-").slice(0, 40)}-expenses.csv` : "all-expenses.csv";
    return new NextResponse("﻿" + lines.join("\r\n") + "\r\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" } });
  } catch (e) {
    if (e instanceof AppError) return new NextResponse("Not found", { status: 404 });
    throw e;
  }
}
