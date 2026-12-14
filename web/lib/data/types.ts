import type { SplitMode } from "../split";

export type GroupType = "home" | "trip" | "couple" | "other";
export type User = { id: string; email: string; name: string; defaultCurrency: string; isPlaceholder: boolean; createdAt: string };
export type Group = { id: string; name: string; type: GroupType; simplifyDebts: boolean; createdBy: string; memberIds: string[]; deletedAt: string | null; createdAt: string };
export type ExpenseShare = { userId: string; paidCents: number; owedCents: number; splitInput: number | null };
export type Expense = {
  id: string; groupId: string | null; description: string; costCents: number; currency: string; date: string;
  category: string; notes: string | null; isPayment: boolean; splitMode: SplitMode; shares: ExpenseShare[];
  createdBy: string; deletedAt: string | null; createdAt: string; updatedAt: string;
};
export type Comment = { id: string; expenseId: string; userId: string; body: string; createdAt: string };
export type ActivityType = "expense_added" | "expense_updated" | "expense_deleted" | "expense_restored" | "payment_added" | "group_created" | "member_added" | "member_left" | "comment_added";
export type Activity = { id: string; actorId: string; groupId: string | null; type: ActivityType; subjectId: string | null; data: Record<string, unknown>; involves: string[]; createdAt: string };
export type Invite = { id: string; token: string; email: string; groupId: string | null; invitedBy: string; acceptedAt: string | null; expiresAt: string };

export type DB = { users: User[]; groups: Group[]; expenses: Expense[]; comments: Comment[]; activities: Activity[]; invites: Invite[]; friendships: [string, string][] };

export const CATEGORIES = ["general", "food", "groceries", "rent", "utilities", "transport", "travel", "entertainment", "shopping", "other"] as const;

export class AppError extends Error {
  constructor(public code: "not_found" | "forbidden" | "invalid" | "conflict", message: string) { super(message); }
}
