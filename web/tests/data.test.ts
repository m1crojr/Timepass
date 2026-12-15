import { describe, it, expect, beforeEach } from "vitest";
import { resetDb } from "../lib/db/client";
import * as d from "../lib/data";
import type { User, Group } from "../lib/data/types";

let maya: User, leo: User, priya: User, outsider: User, g: Group;
const eq = (people: string[]) => ({ mode: "equal" as const, people });
const exp = (by: string, groupId: string | null, cents: number, people: string[], extra: Partial<d.SaveExpenseInput> = {}) =>
  d.saveExpense(by, { groupId, description: "Thing", costCents: cents, currency: "USD", date: "2026-12-10", category: "general", payers: { [by]: cents }, split: eq(people), ...extra });

beforeEach(async () => {
  await resetDb();
  maya = await d.signIn("maya@example.com", "Maya"); leo = await d.signIn("leo@example.com", "Leo");
  priya = await d.signIn("priya@example.com", "Priya"); outsider = await d.signIn("eve@example.com", "Eve");
  g = await d.createGroup(maya.id, { name: "Flat", type: "home", emails: ["leo@example.com", "priya@example.com", "sam@example.com"] });
});

describe("data layer on Postgres", () => {
  it("balances: equal split, cents exact, settle to zero", async () => {
    await exp(maya.id, g.id, 2001, [maya.id, leo.id]);
    expect((await d.getGroupBalances(maya.id, g.id)).transfers).toEqual([{ from: leo.id, to: maya.id, amountCents: 1000, currency: "USD" }]);
    await d.recordPayment(leo.id, { from: leo.id, to: maya.id, amountCents: 1000, currency: "USD", groupId: g.id, date: "2026-12-11" });
    expect((await d.getGroupBalances(maya.id, g.id)).transfers).toEqual([]);
  });
  it("database rejects an unbalanced expense even if app code were wrong", async () => {
    const { db } = await import("../lib/db/client");
    const conn = await db();
    await expect(conn.transaction(async (t) => {
      const [e] = await t.query("insert into expenses (group_id, description, cost_cents, currency, created_by) values ($1,'x',100,'USD',$2) returning id", [g.id, maya.id]);
      await t.query("insert into expense_shares (expense_id, user_id, paid_cents, owed_cents) values ($1,$2,100,50)", [e.id, maya.id]);
    })).rejects.toThrow(/unbalanced/);
  });
  it("a second user gets nothing back", async () => {
    const e = await exp(maya.id, g.id, 500, [maya.id, leo.id]);
    await expect(d.getGroup(outsider.id, g.id)).rejects.toThrow(/doesn't exist/);
    await expect(d.getExpense(outsider.id, e.id)).rejects.toThrow(/doesn't exist/);
    await expect(d.listGroupExpenses(outsider.id, g.id)).rejects.toThrow();
    await expect(d.getGroupBalances(outsider.id, g.id)).rejects.toThrow();
    await expect(d.setExpenseDeleted(outsider.id, e.id, true)).rejects.toThrow();
    await expect(d.addComment(outsider.id, e.id, "hi")).rejects.toThrow();
    await expect(d.addMember(outsider.id, g.id, "eve2@example.com")).rejects.toThrow();
    await expect(d.recordPayment(outsider.id, { from: leo.id, to: maya.id, amountCents: 1, currency: "USD", groupId: g.id, date: "2026-12-11" })).rejects.toThrow();
    await expect(exp(outsider.id, g.id, 100, [outsider.id])).rejects.toThrow();
    expect(await d.listGroups(outsider.id)).toEqual([]);
    expect(await d.listActivity(outsider.id)).toEqual([]);
    expect(await d.getDashboard(outsider.id)).toEqual({});
  });
  it("can't split outside a group with a non-friend", async () => {
    await expect(exp(maya.id, null, 100, [maya.id, outsider.id])).rejects.toThrow(/friends/);
  });
  it("rejects bad input", async () => {
    await expect(exp(maya.id, g.id, 100, [maya.id], { payers: { [maya.id]: 50 } })).rejects.toThrow(/add up/);
    await expect(exp(maya.id, g.id, 100, [outsider.id])).rejects.toThrow(/in the group/);
    await expect(exp(maya.id, g.id, 0, [maya.id])).rejects.toThrow(/above zero/);
    await expect(exp(maya.id, g.id, 100, [maya.id], { description: "  " })).rejects.toThrow(/description/);
  });
  it("can't remove a member with a balance", async () => {
    await exp(maya.id, g.id, 900, [maya.id, leo.id, priya.id]);
    await expect(d.removeMember(maya.id, g.id, leo.id)).rejects.toThrow(/Settle up/);
  });
  it("placeholder is claimed on sign-in, keeping debts", async () => {
    const sam = g.memberIds.find((x) => ![maya.id, leo.id, priya.id].includes(x))!;
    await exp(maya.id, g.id, 1000, [maya.id, sam]);
    const before = await d.getDashboard(sam);
    const u = await d.signIn("SAM@example.com", "Sam");
    expect(u.id).toBe(sam); expect(u.isPlaceholder).toBe(false);
    expect(await d.getDashboard(sam)).toEqual(before);
  });
  it("delete and restore", async () => {
    const e = await exp(maya.id, g.id, 1000, [maya.id, leo.id]);
    await d.setExpenseDeleted(maya.id, e.id, true);
    expect((await d.listGroupExpenses(maya.id, g.id)).some((x) => x.id === e.id)).toBe(false);
    expect((await d.getGroupBalances(maya.id, g.id)).transfers).toEqual([]);
    await d.setExpenseDeleted(maya.id, e.id, false);
    expect((await d.listGroupExpenses(maya.id, g.id)).some((x) => x.id === e.id)).toBe(true);
  });
  it("stale edit is rejected; fresh edit works", async () => {
    const e = await exp(maya.id, g.id, 1000, [maya.id, leo.id]);
    await expect(exp(maya.id, g.id, 100, [maya.id], { id: e.id, expectedUpdatedAt: "1999-01-01T00:00:00.000Z" })).rejects.toThrow(/changed/);
    const e2 = await exp(maya.id, g.id, 3000, [maya.id, leo.id, priya.id], { id: e.id, expectedUpdatedAt: e.updatedAt });
    expect(e2.costCents).toBe(3000); expect(e2.shares.length).toBe(3);
  });
  it("friend balance across group and outside-group", async () => {
    await exp(maya.id, g.id, 1000, [maya.id, priya.id]);
    await exp(priya.id, null, 400, [maya.id, priya.id]);
    expect(await d.getFriendBalance(maya.id, priya.id)).toEqual({ USD: 300 });
    expect(await d.getFriendBreakdown(maya.id, priya.id)).toHaveLength(2);
  });
  it("account deletion anonymises but keeps balances", async () => {
    await exp(maya.id, g.id, 1000, [maya.id, leo.id]);
    await d.deleteAccount(leo.id);
    expect(await d.getUser(leo.id)).toBeUndefined();
    expect((await d.getGroupBalances(maya.id, g.id)).transfers[0].amountCents).toBe(500);
  });
});
