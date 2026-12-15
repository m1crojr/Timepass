"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import * as d from "../data";
import { AppError, type GroupType } from "../data/types";
import { parseCents } from "../money";
import { requireUser } from "./session";
import { endSession, requestLoginLink } from "./auth";

export type ActionState = { error?: string | null; ok?: boolean; devLink?: string };
function fail(e: unknown): ActionState {
  if (e instanceof AppError) return { error: e.message };
  if (e instanceof z.ZodError) return { error: "Some of that didn't look right. Check the form and try again." };
  console.error(e instanceof Error ? e.message : e);
  return { error: "Something went wrong. Try again." };
}
const str = (f: FormData, k: string) => String(f.get(k) ?? "").slice(0, 5000);
const uuid = z.string().uuid();

// ---- auth ----
export async function requestLinkAction(_: ActionState, f: FormData): Promise<ActionState> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  let token: string;
  try { token = await requestLoginLink(str(f, "email"), str(f, "name") || null, str(f, "next") || null, ip); } catch (e) { return fail(e); }
  const devLinks = process.env.NODE_ENV !== "production" || process.env.DEV_LOGIN_LINKS === "1";
  if (!process.env.RESEND_API_KEY && devLinks) return { ok: true, devLink: `/auth/verify?token=${token}` };
  if (!process.env.RESEND_API_KEY) return { error: "Email isn't set up on this server yet." };
  return { ok: true };
}
export async function signOutAction(f: FormData) { await endSession(f.get("everywhere") === "1"); redirect("/login"); }
export async function deleteAccountAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  if (str(f, "confirm").trim().toLowerCase() !== "delete") return { error: 'Type "delete" to confirm.' };
  try { await d.deleteAccount(me.id); await endSession(true); } catch (e) { return fail(e); }
  redirect("/?deleted=1");
}

// ---- groups ----
export async function createGroupAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser(); let gid: string;
  try { gid = (await d.createGroup(me.id, { name: str(f, "name"), type: (str(f, "type") || "other") as GroupType, emails: str(f, "emails").split(/[\s,;]+/).filter(Boolean) })).id; }
  catch (e) { return fail(e); }
  revalidatePath("/", "layout"); redirect(`/groups/${gid}`);
}
export async function updateGroupAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  try { await d.updateGroup(me.id, uuid.parse(str(f, "groupId")), { name: str(f, "name"), type: str(f, "type") as GroupType, simplifyDebts: f.get("simplify") === "on" }); }
  catch (e) { return fail(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
export async function addMemberAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  try { await d.addMember(me.id, uuid.parse(str(f, "groupId")), str(f, "email")); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
export async function removeMemberAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser(); const uid = str(f, "userId");
  try { await d.removeMember(me.id, uuid.parse(str(f, "groupId")), uuid.parse(uid)); } catch (e) { return fail(e); }
  revalidatePath("/", "layout");
  if (uid === me.id) redirect("/groups");
  return { ok: true };
}
export async function deleteGroupAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  if (str(f, "confirm").trim().toLowerCase() !== "delete") return { error: 'Type "delete" to confirm.' };
  try { await d.deleteGroup(me.id, uuid.parse(str(f, "groupId"))); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); redirect("/groups");
}

// ---- friends ----
export async function addFriendAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser(); let fid: string;
  try { fid = (await d.addFriend(me.id, str(f, "email"))).id; } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); redirect(`/friends/${fid}`);
}

// ---- expenses ----
const splitSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("equal"), people: z.array(uuid).max(200) }),
  z.object({ mode: z.literal("exact"), amounts: z.record(uuid, z.number().int().min(0)) }),
  z.object({ mode: z.literal("percent"), percents: z.record(uuid, z.number().min(0).max(100)) }),
  z.object({ mode: z.literal("shares"), shares: z.record(uuid, z.number().min(0).max(1e6)) }),
  z.object({ mode: z.literal("adjust"), people: z.array(uuid).max(200), adjustments: z.record(uuid, z.number().int()) }),
]);
const expenseSchema = z.object({
  id: uuid.optional(), expectedUpdatedAt: z.string().max(40).optional(), groupId: uuid.nullable(),
  description: z.string().max(200), amount: z.string().max(30), currency: z.string().regex(/^[A-Z]{3}$/), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.string().max(30), notes: z.string().max(1000), payers: z.record(uuid, z.string().max(30)), split: splitSchema, back: z.string().max(200),
});
export type ExpensePayload = z.infer<typeof expenseSchema>;
export async function saveExpenseAction(raw: ExpensePayload): Promise<ActionState> {
  const me = await requireUser();
  let p: ExpensePayload; try { p = expenseSchema.parse(raw); } catch (e) { return fail(e); }
  const cost = parseCents(p.amount);
  if (cost === null || cost <= 0) return { error: "Enter an amount above zero, like 12.50." };
  const payers: Record<string, number> = {};
  for (const [u, v] of Object.entries(p.payers)) { const c = v === "" ? 0 : parseCents(v); if (c === null) return { error: "One of the paid amounts isn't a number." }; if (c) payers[u] = c; }
  let eid: string;
  try { eid = (await d.saveExpense(me.id, { id: p.id, expectedUpdatedAt: p.expectedUpdatedAt, groupId: p.groupId, description: p.description, costCents: cost, currency: p.currency, date: p.date, category: p.category, notes: p.notes, payers, split: p.split })).id; }
  catch (e) { return fail(e); }
  revalidatePath("/", "layout");
  redirect(/^\/[\w/-]*$/.test(p.back) && p.back ? p.back : `/expenses/${eid}`);
}
export async function deleteExpenseAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  try { await d.setExpenseDeleted(me.id, uuid.parse(str(f, "id")), str(f, "deleted") === "true"); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
export async function addCommentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser(); const id = str(f, "expenseId");
  try { await d.addComment(me.id, uuid.parse(id), str(f, "body")); } catch (e) { return fail(e); }
  revalidatePath(`/expenses/${id}`); return { ok: true };
}

// ---- settle up ----
export async function recordPaymentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  const cents = parseCents(str(f, "amount"));
  if (cents === null || cents <= 0) return { error: "Enter an amount above zero." };
  const gid = str(f, "groupId") || null;
  try {
    await d.recordPayment(me.id, { from: uuid.parse(str(f, "from")), to: uuid.parse(str(f, "to")), amountCents: cents, currency: str(f, "currency"), groupId: gid ? uuid.parse(gid) : null, date: str(f, "date") });
  } catch (e) { return fail(e); }
  revalidatePath("/", "layout");
  const back = str(f, "back");
  redirect(/^\/[\w/-]*$/.test(back) && back ? back : gid ? `/groups/${gid}` : "/dashboard");
}

// ---- account ----
export async function updateAccountAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  try { await d.updateUser(me.id, { name: str(f, "name"), defaultCurrency: str(f, "currency") }); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); return { ok: true };
}

export async function updatePayLinksAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireUser();
  const raw: Record<string, string> = {};
  for (const p of ["paypal", "venmo", "cashapp", "revolut", "monzo"]) raw[p] = str(f, p).slice(0, 200);
  try { await d.updatePayLinks(me.id, raw); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
