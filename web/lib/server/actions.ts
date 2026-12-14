"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as d from "../data";
import { AppError, type GroupType } from "../data/types";
import { parseCents } from "../money";
import { requireUser, setSession, clearSession } from "./session";
import type { SplitInput } from "../split";

export type ActionState = { error?: string | null; ok?: boolean };
function fail(e: unknown): ActionState {
  if (e instanceof AppError) return { error: e.message };
  console.error(e);
  return { error: "Something went wrong. Try again." };
}
const str = (f: FormData, k: string) => String(f.get(k) ?? "");

// ---- auth (dev) ----
export async function signInAction(_: ActionState, f: FormData): Promise<ActionState> {
  let uid: string;
  try { uid = d.signIn(str(f, "email"), str(f, "name") || undefined).id; } catch (e) { return fail(e); }
  await setSession(uid);
  redirect(str(f, "next") || "/dashboard");
}
export async function signOutAction() { await clearSession(); redirect("/login"); }

// ---- groups ----
export async function createGroupAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser(); let gid: string;
  try {
    gid = d.createGroup(me.id, { name: str(f, "name"), type: (str(f, "type") || "other") as GroupType, emails: str(f, "emails").split(/[\s,;]+/).filter(Boolean) }).id;
  } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); redirect(`/groups/${gid}`);
}
export async function updateGroupAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser(); const gid = str(f, "groupId");
  try { d.updateGroup(me.id, gid, { name: str(f, "name"), type: str(f, "type") as GroupType, simplifyDebts: f.get("simplify") === "on" }); }
  catch (e) { return fail(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
export async function addMemberAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  try { d.addMember(me.id, str(f, "groupId"), str(f, "email")); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
export async function removeMemberAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser(); const gid = str(f, "groupId"); const uid = str(f, "userId");
  try { d.removeMember(me.id, gid, uid); } catch (e) { return fail(e); }
  revalidatePath("/", "layout");
  if (uid === me.id) redirect("/groups");
  return { ok: true };
}
export async function deleteGroupAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  try { d.deleteGroup(me.id, str(f, "groupId")); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); redirect("/groups");
}

// ---- friends ----
export async function addFriendAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser(); let fid: string;
  try { fid = d.addFriend(me.id, str(f, "email")).id; } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); redirect(`/friends/${fid}`);
}

// ---- expenses ----
export type ExpensePayload = {
  id?: string; expectedUpdatedAt?: string; groupId: string | null; description: string; amount: string; currency: string; date: string;
  category: string; notes: string; payers: Record<string, string>; split: SplitInput; back: string;
};
export async function saveExpenseAction(p: ExpensePayload): Promise<ActionState> {
  const me = await requireUser();
  const cost = parseCents(p.amount);
  if (cost === null || cost <= 0) return { error: "Enter an amount above zero, like 12.50." };
  const payers: Record<string, number> = {};
  for (const [u, v] of Object.entries(p.payers)) { const c = v === "" ? 0 : parseCents(v); if (c === null) return { error: "One of the paid amounts isn't a number." }; if (c) payers[u] = c; }
  let eid: string;
  try {
    eid = d.saveExpense(me.id, { id: p.id, expectedUpdatedAt: p.expectedUpdatedAt, groupId: p.groupId, description: p.description, costCents: cost, currency: p.currency, date: p.date, category: p.category, notes: p.notes, payers, split: p.split }).id;
  } catch (e) { return fail(e); }
  revalidatePath("/", "layout");
  redirect(p.back || `/expenses/${eid}`);
}
export async function deleteExpenseAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser(); const id = str(f, "id"); const del = str(f, "deleted") === "true";
  try { d.setExpenseDeleted(me.id, id, del); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
export async function addCommentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  try { d.addComment(me.id, str(f, "expenseId"), str(f, "body")); } catch (e) { return fail(e); }
  revalidatePath(`/expenses/${str(f, "expenseId")}`); return { ok: true };
}

// ---- settle up ----
export async function recordPaymentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  const cents = parseCents(str(f, "amount"));
  if (cents === null || cents <= 0) return { error: "Enter an amount above zero." };
  const gid = str(f, "groupId") || null;
  try { d.recordPayment(me.id, { from: str(f, "from"), to: str(f, "to"), amountCents: cents, currency: str(f, "currency"), groupId: gid, date: str(f, "date") || new Date().toISOString().slice(0, 10) }); }
  catch (e) { return fail(e); }
  revalidatePath("/", "layout");
  redirect(str(f, "back") || (gid ? `/groups/${gid}` : "/dashboard"));
}

// ---- account ----
export async function updateAccountAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  try { d.updateUser(me.id, { name: str(f, "name"), defaultCurrency: str(f, "currency") }); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
