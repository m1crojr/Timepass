import { describe, it, expect, beforeEach } from "vitest";
process.env.DATA_FILE = ":memory:";
import { resetStore } from "../lib/data/store";
import * as d from "../lib/data";

beforeEach(() => resetStore());

describe("data layer", () => {
  it("group balances net to zero and simplify", () => {
    const b = d.getGroupBalances("u_maya", "g_flat");
    expect(Object.values(b.net.USD).reduce((a, c) => a + c, 0)).toBe(0);
    expect(b.transfers.length).toBeLessThanOrEqual(2);
  });
  it("outsiders can't see a group", () => {
    expect(() => d.getGroup("u_priya", "g_lisbon")).toThrow(/not in this group/);
  });
  it("add expense, settle, balance zero", () => {
    d.createGroup("u_maya", { name: "Test", type: "other", emails: ["leo@example.com"] });
    const g = d.listGroups("u_maya").find((x) => x.name === "Test")!;
    d.saveExpense("u_maya", { groupId: g.id, description: "Pizza", costCents: 2001, currency: "USD", date: "2026-12-10", category: "food", payers: { u_maya: 2001 }, split: { mode: "equal", people: ["u_maya", "u_leo"] } });
    const t = d.getGroupBalances("u_maya", g.id).transfers;
    expect(t).toEqual([{ from: "u_leo", to: "u_maya", amountCents: 1000, currency: "USD" }]);
    d.recordPayment("u_leo", { from: "u_leo", to: "u_maya", amountCents: 1000, currency: "USD", groupId: g.id, date: "2026-12-11" });
    expect(d.getGroupBalances("u_maya", g.id).transfers).toEqual([]);
  });
  it("rejects unbalanced payers and non-members", () => {
    expect(() => d.saveExpense("u_maya", { groupId: "g_flat", description: "x", costCents: 100, currency: "USD", date: "2026-12-10", category: "general", payers: { u_maya: 50 }, split: { mode: "equal", people: ["u_maya"] } })).toThrow(/add up/);
    expect(() => d.saveExpense("u_maya", { groupId: "g_flat", description: "x", costCents: 100, currency: "USD", date: "2026-12-10", category: "general", payers: { u_maya: 100 }, split: { mode: "equal", people: ["u_sam"] } })).toThrow(/in the group/);
  });
  it("can't remove a member with a balance", () => {
    expect(() => d.removeMember("u_maya", "g_flat", "u_leo")).toThrow(/Settle up/);
  });
  it("placeholder is claimed on sign-in, keeping debts", () => {
    const before = d.getDashboard("u_sam");
    const u = d.signIn("SAM@example.com", "Sam");
    expect(u.id).toBe("u_sam"); expect(u.isPlaceholder).toBe(false);
    expect(d.getDashboard("u_sam")).toEqual(before);
  });
  it("delete and restore", () => {
    d.setExpenseDeleted("u_maya", "e3", true);
    expect(d.listGroupExpenses("u_maya", "g_flat").some((e) => e.id === "e3")).toBe(false);
    d.setExpenseDeleted("u_maya", "e3", false);
    expect(d.listGroupExpenses("u_maya", "g_flat").some((e) => e.id === "e3")).toBe(true);
  });
  it("stale edit is rejected", () => {
    const e = d.getExpense("u_maya", "e3");
    expect(() => d.saveExpense("u_maya", { id: "e3", expectedUpdatedAt: "1999-01-01", groupId: "g_flat", description: "x", costCents: 100, currency: "USD", date: "2026-12-10", category: "general", payers: { u_maya: 100 }, split: { mode: "equal", people: ["u_maya"] } })).toThrow(/changed/);
    expect(e.description).toBe("Groceries");
  });
  it("dashboard: friend balance across groups and non-group", () => {
    const priya = d.getFriendBalance("u_maya", "u_priya");
    expect(priya.USD).toBeDefined();
  });
});
