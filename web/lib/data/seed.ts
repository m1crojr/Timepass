import type { DB, Expense } from "./types";

const t = (d: string) => new Date(d + "T12:00:00Z").toISOString();
export function seed(): DB {
  const u = (id: string, name: string, email: string, ph = false) => ({ id, name, email, defaultCurrency: "USD", isPlaceholder: ph, createdAt: t("2026-11-01") });
  const users = [u("u_maya", "Maya Okafor", "maya@example.com"), u("u_leo", "Leo Brandt", "leo@example.com"), u("u_priya", "Priya Nair", "priya@example.com"), u("u_sam", "Sam Ortiz", "sam@example.com", true)];
  const ex = (id: string, groupId: string | null, description: string, cost: number, payer: string, owers: string[], date: string, category = "general"): Expense => {
    const base = Math.floor(cost / owers.length); let left = cost - base * owers.length;
    return {
      id, groupId, description, costCents: cost, currency: "USD", date, category, notes: null, isPayment: false, splitMode: "equal",
      shares: Array.from(new Set([payer, ...owers])).map((uid) => ({ userId: uid, paidCents: uid === payer ? cost : 0, owedCents: owers.includes(uid) ? base + (left-- > 0 ? 1 : 0) : 0, splitInput: null })),
      createdBy: payer, deletedAt: null, createdAt: t(date), updatedAt: t(date),
    };
  };
  return {
    users,
    groups: [
      { id: "g_flat", name: "Elm Street flat", type: "home", simplifyDebts: true, createdBy: "u_maya", memberIds: ["u_maya", "u_leo", "u_priya"], deletedAt: null, createdAt: t("2026-11-01") },
      { id: "g_lisbon", name: "Lisbon weekend", type: "trip", simplifyDebts: true, createdBy: "u_leo", memberIds: ["u_leo", "u_maya", "u_sam"], deletedAt: null, createdAt: t("2026-11-20") },
    ],
    expenses: [
      ex("e1", "g_flat", "November rent", 240000, "u_maya", ["u_maya", "u_leo", "u_priya"], "2026-11-01", "rent"),
      ex("e2", "g_flat", "Internet", 6000, "u_leo", ["u_maya", "u_leo", "u_priya"], "2026-11-05", "utilities"),
      ex("e3", "g_flat", "Groceries", 8743, "u_priya", ["u_maya", "u_leo", "u_priya"], "2026-12-02", "groceries"),
      ex("e4", "g_lisbon", "Apartment", 36000, "u_leo", ["u_leo", "u_maya", "u_sam"], "2026-11-21", "travel"),
      ex("e5", "g_lisbon", "Dinner at the harbour", 11250, "u_maya", ["u_leo", "u_maya", "u_sam"], "2026-11-22", "food"),
      ex("e6", null, "Concert tickets", 9000, "u_priya", ["u_maya", "u_priya"], "2026-12-08", "entertainment"),
    ],
    comments: [], activities: [], invites: [],
    friendships: [["u_leo", "u_maya"], ["u_maya", "u_priya"], ["u_leo", "u_priya"], ["u_maya", "u_sam"], ["u_leo", "u_sam"]],
  };
}
