// Balances are derived from shares. net = paid - owed. Positive = others owe you.

export type Share = { userId: string; paidCents: number; owedCents: number };
export type LedgerExpense = { currency: string; shares: Share[] };
export type Transfer = { from: string; to: string; amountCents: number; currency: string };

/** Net per currency per user: { USD: { alice: 500, bob: -500 } } */
export function netBalances(expenses: LedgerExpense[]): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const e of expenses) {
    const c = (out[e.currency] ??= {});
    for (const s of e.shares) c[s.userId] = (c[s.userId] ?? 0) + s.paidCents - s.owedCents;
  }
  return out;
}

/** Pairwise debts without simplification: who owes whom, from each expense's payers to its owers. */
export function pairwiseDebts(expenses: LedgerExpense[]): Transfer[] {
  const m = new Map<string, number>(); // "cur|a|b" with a<b, positive = a owes b
  for (const e of expenses) {
    const net = e.shares.map((s) => ({ id: s.userId, n: s.paidCents - s.owedCents }));
    // within one expense, spread each debtor's debt over creditors proportionally
    const creditors = net.filter((x) => x.n > 0);
    const credTotal = creditors.reduce((a, b) => a + b.n, 0);
    for (const d of net.filter((x) => x.n < 0)) {
      let left = -d.n;
      creditors.forEach((c, i) => {
        const amt = i === creditors.length - 1 ? left : Math.round((-d.n * c.n) / credTotal);
        left -= amt;
        addPair(m, e.currency, d.id, c.id, amt);
      });
    }
  }
  return pairsToTransfers(m);
}

function addPair(m: Map<string, number>, cur: string, debtor: string, creditor: string, amt: number) {
  if (!amt || debtor === creditor) return;
  const [a, b] = debtor < creditor ? [debtor, creditor] : [creditor, debtor];
  const k = `${cur}|${a}|${b}`;
  m.set(k, (m.get(k) ?? 0) + (debtor === a ? amt : -amt));
}
function pairsToTransfers(m: Map<string, number>): Transfer[] {
  const out: Transfer[] = [];
  for (const [k, v] of m) {
    if (!v) continue;
    const [currency, a, b] = k.split("|");
    out.push(v > 0 ? { from: a, to: b, amountCents: v, currency } : { from: b, to: a, amountCents: -v, currency });
  }
  return out.sort((x, y) => x.currency.localeCompare(y.currency) || y.amountCents - x.amountCents || x.from.localeCompare(y.from));
}

/** Fewest-ish transfers: greedily match the biggest debtor with the biggest creditor, per currency. At most n-1 transfers. */
export function simplifyDebts(net: Record<string, Record<string, number>>): Transfer[] {
  const out: Transfer[] = [];
  for (const currency of Object.keys(net).sort()) {
    const debtors = Object.entries(net[currency]).filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }));
    const creditors = Object.entries(net[currency]).filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }));
    const byBig = (a: { id: string; v: number }, b: { id: string; v: number }) => b.v - a.v || a.id.localeCompare(b.id);
    while (debtors.length && creditors.length) {
      debtors.sort(byBig); creditors.sort(byBig);
      const d = debtors[0], c = creditors[0];
      const amt = Math.min(d.v, c.v);
      out.push({ from: d.id, to: c.id, amountCents: amt, currency });
      d.v -= amt; c.v -= amt;
      if (!d.v) debtors.shift();
      if (!c.v) creditors.shift();
    }
  }
  return out;
}

/** Balance between me and each other person, per currency, from a list of transfers (positive = they owe me). */
export function balancesWith(me: string, transfers: Transfer[]): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const t of transfers) {
    if (t.to === me) ((out[t.from] ??= {})[t.currency] = (out[t.from]?.[t.currency] ?? 0) + t.amountCents);
    if (t.from === me) ((out[t.to] ??= {})[t.currency] = (out[t.to]?.[t.currency] ?? 0) - t.amountCents);
  }
  return out;
}
