import { describe, it, expect } from "vitest";
import { parseCents } from "../lib/money";
import { computeSplit, allocate } from "../lib/split";
import { netBalances, simplifyDebts, pairwiseDebts, balancesWith } from "../lib/balances";

describe("parseCents", () => {
  it.each([["12", 1200], ["12.5", 1250], ["12,50", 1250], ["1,234.56", 123456], ["1.234,56", 123456], ["1,234", 123400], ["0.01", 1], ["$ 7.00", 700], ["5.", 500], ["1.234.567", 123456700], ["1,234,567.89", 123456789], [",5", 50]])("%s", (i, o) => expect(parseCents(i)).toBe(o));
  it.each(["", "abc", "1.2.3a", "-5", "1.2345", "12.345", "0.999", "1,23,456", "01,234", ".", "1.2.34"])("rejects %s", (i) => expect(parseCents(i)).toBeNull());
});

describe("split", () => {
  it("equal 10.00/3 sums exactly, first gets extra cent", () => {
    const r = computeSplit(1000, { mode: "equal", people: ["a", "b", "c"] });
    expect(r).toEqual({ ok: true, owed: { a: 334, b: 333, c: 333 } });
  });
  it("equal 0.02/3", () => {
    const r = computeSplit(2, { mode: "equal", people: ["a", "b", "c"] });
    expect(r.ok && Object.values(r.owed).reduce((x, y) => x + y)).toBe(2);
  });
  it("exact must match total", () => {
    expect(computeSplit(1000, { mode: "exact", amounts: { a: 600, b: 300 } })).toMatchObject({ ok: false, diff: 100 });
    expect(computeSplit(1000, { mode: "exact", amounts: { a: 600, b: 400 } }).ok).toBe(true);
  });
  it("percent", () => {
    expect(computeSplit(1000, { mode: "percent", percents: { a: 33.33, b: 33.33, c: 33.34 } })).toEqual({ ok: true, owed: { a: 333, b: 333, c: 334 } });
    expect(computeSplit(1000, { mode: "percent", percents: { a: 50, b: 40 } }).ok).toBe(false);
  });
  it("shares", () => {
    expect(computeSplit(900, { mode: "shares", shares: { a: 2, b: 1 } })).toEqual({ ok: true, owed: { a: 600, b: 300 } });
  });
  it("adjust", () => {
    expect(computeSplit(1000, { mode: "adjust", people: ["a", "b"], adjustments: { a: 200 } })).toEqual({ ok: true, owed: { a: 600, b: 400 } });
  });
  it("allocate always sums", () => {
    for (let t = 1; t < 500; t += 7) {
      const r = allocate(t, ["a", "b", "c", "d", "e", "f", "g"], [1, 3, 3, 7, 0.5, 2, 9]);
      expect(Object.values(r).reduce((x, y) => x + y)).toBe(t);
    }
  });
});

describe("balances", () => {
  const ex = [
    { currency: "USD", shares: [{ userId: "a", paidCents: 3000, owedCents: 1000 }, { userId: "b", paidCents: 0, owedCents: 1000 }, { userId: "c", paidCents: 0, owedCents: 1000 }] },
    { currency: "USD", shares: [{ userId: "b", paidCents: 1500, owedCents: 500 }, { userId: "c", paidCents: 0, owedCents: 500 }, { userId: "a", paidCents: 0, owedCents: 500 }] },
  ];
  it("net sums to zero", () => {
    const n = netBalances(ex).USD;
    expect(n).toEqual({ a: 1500, b: 0, c: -1500 });
  });
  it("simplify: one transfer c->a", () => {
    expect(simplifyDebts(netBalances(ex))).toEqual([{ from: "c", to: "a", amountCents: 1500, currency: "USD" }]);
  });
  it("pairwise keeps the b<->a relationship", () => {
    const p = pairwiseDebts(ex);
    const total = (f: string, t: string) => p.filter((x) => x.from === f && x.to === t).reduce((s, x) => s + x.amountCents, 0);
    expect(total("b", "a")).toBe(500);
    expect(total("c", "a")).toBe(1000);
    expect(total("c", "b")).toBe(500);
    expect(balancesWith("a", p)).toEqual({ b: { USD: 500 }, c: { USD: 1000 } });
  });
  it("simplify yields at most n-1 transfers and conserves money", () => {
    const net = { EUR: { a: 700, b: -200, c: -300, d: 100, e: -300 } };
    const t = simplifyDebts(net);
    expect(t.length).toBeLessThanOrEqual(4);
    const after: Record<string, number> = { ...net.EUR };
    for (const x of t) { after[x.from] += x.amountCents; after[x.to] -= x.amountCents; }
    expect(Object.values(after).every((v) => v === 0)).toBe(true);
  });
});
