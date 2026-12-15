// The data layer. Every exported function takes the acting user first and checks access itself.
import crypto from "node:crypto";
import { db, type Db, type Row } from "../db/client";
import { AppError, type Activity, type ActivityType, type Comment, type Expense, type Group, type GroupType, type Invite, type User } from "./types";
import { computeSplit, type SplitInput, type SplitMode } from "../split";
import { netBalances, pairwiseDebts, simplifyDebts, balancesWith, type Transfer } from "../balances";
import { sendEmail, inviteEmail } from "../server/email";
import { PROVIDERS, cleanHandle } from "../paylinks";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (s: unknown): s is string => typeof s === "string" && UUID.test(s);
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v == null ? null : String(v));
const day = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));

// ---------- row mappers ----------
const toUser = (r: Row): User => ({ id: r.id, email: r.email, name: r.name, defaultCurrency: String(r.default_currency).trim(), isPlaceholder: r.is_placeholder, payLinks: r.pay_links ?? {}, createdAt: iso(r.created_at)! });
const toGroup = (r: Row): Group => ({ id: r.id, name: r.name, type: r.type, simplifyDebts: r.simplify_debts, createdBy: r.created_by, memberIds: r.member_ids ?? [], deletedAt: iso(r.deleted_at), createdAt: iso(r.created_at)! });
const toActivity = (r: Row): Activity => ({ id: r.id, actorId: r.actor_id, groupId: r.group_id, type: r.type, subjectId: r.subject_id, data: r.data, involves: r.involves, createdAt: iso(r.created_at)! });

const GROUP_SQL = `select g.*, array(select user_id from group_members m where m.group_id = g.id order by m.joined_at, m.user_id) as member_ids from groups g`;

async function loadExpenses(d: Db, where: string, params: unknown[]): Promise<Expense[]> {
  const rows = await d.query(`select * from expenses e where ${where} order by e.date desc, e.created_at desc`, params);
  if (!rows.length) return [];
  const shares = await d.query(`select * from expense_shares where expense_id = any($1::uuid[]) order by user_id`, [rows.map((r) => r.id)]);
  const by = new Map<string, Expense["shares"]>();
  for (const s of shares) (by.get(s.expense_id) ?? by.set(s.expense_id, []).get(s.expense_id)!).push({ userId: s.user_id, paidCents: Number(s.paid_cents), owedCents: Number(s.owed_cents), splitInput: s.split_input == null ? null : Number(s.split_input) });
  return rows.map((r) => ({
    id: r.id, groupId: r.group_id, description: r.description, costCents: Number(r.cost_cents), currency: String(r.currency).trim(), date: day(r.date),
    category: r.category, notes: r.notes, isPayment: r.is_payment, splitMode: r.split_mode, shares: by.get(r.id) ?? [],
    createdBy: r.created_by, deletedAt: iso(r.deleted_at), createdAt: iso(r.created_at)!, updatedAt: iso(r.updated_at)!,
  }));
}

// ---------- users ----------
export async function getUser(userId: string): Promise<User | undefined> {
  if (!isId(userId)) return undefined;
  const [r] = await (await db()).query("select * from users where id = $1 and deleted_at is null", [userId]); return r && toUser(r);
}
export async function getUsers(ids: string[]): Promise<Record<string, User>> {
  const clean = [...new Set(ids.filter(isId))]; if (!clean.length) return {};
  const rows = await (await db()).query("select * from users where id = any($1::uuid[])", [clean]);
  return Object.fromEntries(rows.map((r) => [r.id, toUser(r)]));
}
export async function updatePayLinks(me: string, raw: Record<string, string>) {
  const links: Record<string, string> = {};
  for (const p of Object.keys(PROVIDERS)) {
    const h = cleanHandle(raw[p] ?? "");
    if (h === null) throw new AppError("invalid", `That ${PROVIDERS[p as keyof typeof PROVIDERS].label} name doesn't look right. Use just the username.`);
    if (h) links[p] = h;
  }
  await (await db()).query("update users set pay_links = $2, updated_at = now() where id = $1", [me, JSON.stringify(links)]);
}
export async function updateUser(me: string, f: { name?: string; defaultCurrency?: string }) {
  const name = f.name?.trim();
  if (f.name !== undefined && !name) throw new AppError("invalid", "Name can't be empty.");
  if (f.defaultCurrency && !/^[A-Z]{3}$/.test(f.defaultCurrency)) throw new AppError("invalid", "Pick a currency.");
  const [r] = await (await db()).query("update users set name = coalesce($2, name), default_currency = coalesce($3, default_currency), updated_at = now() where id = $1 returning *", [me, name?.slice(0, 80) ?? null, f.defaultCurrency ?? null]);
  return toUser(r);
}
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function normaliseEmail(email: string) {
  const e = email.trim().toLowerCase();
  if (!EMAIL.test(e) || e.length > 254) throw new AppError("invalid", `"${email.trim()}" doesn't look like an email address.`);
  return e;
}
async function userByEmail(d: Db, email: string, name?: string): Promise<User> {
  const e = normaliseEmail(email);
  const [found] = await d.query("select * from users where lower(email) = $1", [e]);
  if (found) return toUser(found);
  const [r] = await d.query("insert into users (email, name, is_placeholder) values ($1, $2, true) on conflict (lower(email)) do update set email = excluded.email returning *", [e, name?.trim() || e.split("@")[0]]);
  return toUser(r);
}
/** Verified sign-in: claim a placeholder with the same email, or create a new user. */
export async function signIn(email: string, name?: string): Promise<User> {
  return (await db()).transaction(async (d) => {
    const u = await userByEmail(d, email, name);
    if (u.isPlaceholder) {
      const [r] = await d.query("update users set is_placeholder = false, deleted_at = null, name = coalesce(nullif($2, ''), name), updated_at = now() where id = $1 returning *", [u.id, name?.trim() ?? ""]);
      return toUser(r);
    }
    return u;
  });
}
/** Account deletion: anonymise so other people's balances stay correct; remove personal data and sessions. */
export async function deleteAccount(me: string) {
  return (await db()).transaction(async (d) => {
    await d.query("update users set email = $2, name = 'Deleted user', is_placeholder = true, pay_links = '{}', deleted_at = now(), updated_at = now() where id = $1", [me, `deleted-${me}@invalid`]);
    await d.query("delete from sessions where user_id = $1", [me]);
    await d.query("delete from friendships where user_low = $1 or user_high = $1", [me]);
  });
}

// ---------- friends ----------
async function addFriendship(d: Db, a: string, b: string) {
  if (a === b) return; const [x, y] = a < b ? [a, b] : [b, a];
  await d.query("insert into friendships (user_low, user_high) values ($1, $2) on conflict do nothing", [x, y]);
}
async function areFriends(d: Db, a: string, b: string) {
  const [x, y] = a < b ? [a, b] : [b, a];
  return (await d.query("select 1 from friendships where user_low = $1 and user_high = $2", [x, y])).length > 0;
}
export async function listFriends(me: string): Promise<User[]> {
  const rows = await (await db()).query(`select u.* from users u join friendships f on (f.user_low = $1 and u.id = f.user_high) or (f.user_high = $1 and u.id = f.user_low) where u.deleted_at is null order by u.name`, [me]);
  return rows.map(toUser);
}
export async function addFriend(me: string, email: string): Promise<User> {
  return (await db()).transaction(async (d) => {
    const u = await userByEmail(d, email); if (u.id === me) throw new AppError("invalid", "That's you.");
    await addFriendship(d, me, u.id);
    if (u.isPlaceholder) await createInvite(d, me, u, null);
    return u;
  });
}

// ---------- groups ----------
async function groupFor(d: Db, me: string, groupId: string): Promise<Group> {
  if (!isId(groupId)) throw new AppError("not_found", "That group doesn't exist or was deleted.");
  const [r] = await d.query(`${GROUP_SQL} where g.id = $1 and g.deleted_at is null`, [groupId]);
  if (!r) throw new AppError("not_found", "That group doesn't exist or was deleted.");
  const g = toGroup(r);
  if (!g.memberIds.includes(me)) throw new AppError("not_found", "That group doesn't exist or was deleted."); // don't leak existence
  return g;
}
export async function listGroups(me: string): Promise<Group[]> {
  const rows = await (await db()).query(`${GROUP_SQL} where g.deleted_at is null and exists (select 1 from group_members m where m.group_id = g.id and m.user_id = $1) order by g.name`, [me]);
  return rows.map(toGroup);
}
export async function getGroup(me: string, groupId: string) { return groupFor(await db(), me, groupId); }

export async function createGroup(me: string, f: { name: string; type: GroupType; emails: string[] }): Promise<Group> {
  const name = f.name.trim(); if (!name) throw new AppError("invalid", "Give the group a name.");
  if (!["home", "trip", "couple", "other"].includes(f.type)) throw new AppError("invalid", "Pick a group type.");
  const emails = f.emails.map((e) => e.trim()).filter(Boolean);
  if (emails.length > 50) throw new AppError("invalid", "That's a lot of people. Add up to 50 at once.");
  emails.forEach(normaliseEmail);
  const id = await (await db()).transaction(async (d) => {
    const [g] = await d.query("insert into groups (name, type, created_by) values ($1, $2, $3) returning id", [name.slice(0, 100), f.type, me]);
    await d.query("insert into group_members (group_id, user_id) values ($1, $2)", [g.id, me]);
    await log(d, me, g.id, "group_created", g.id, { name }, [me]);
    for (const e of emails) await addMemberTx(d, me, g.id, e);
    return g.id as string;
  });
  return getGroup(me, id);
}
async function addMemberTx(d: Db, me: string, groupId: string, email: string) {
  const u = await userByEmail(d, email);
  const added = await d.query("insert into group_members (group_id, user_id) values ($1, $2) on conflict do nothing returning user_id", [groupId, u.id]);
  if (!added.length) return u;
  const members = (await d.query("select user_id from group_members where group_id = $1", [groupId])).map((r) => r.user_id as string);
  for (const m of members) await addFriendship(d, m, u.id);
  if (u.isPlaceholder) await createInvite(d, me, u, groupId);
  await log(d, me, groupId, "member_added", u.id, { name: u.name }, members);
  return u;
}
export async function addMember(me: string, groupId: string, email: string) {
  return (await db()).transaction(async (d) => { await groupFor(d, me, groupId); return addMemberTx(d, me, groupId, email); });
}
export async function updateGroup(me: string, groupId: string, f: { name?: string; type?: GroupType; simplifyDebts?: boolean }) {
  const d = await db(); await groupFor(d, me, groupId);
  const name = f.name?.trim(); if (f.name !== undefined && !name) throw new AppError("invalid", "Give the group a name.");
  if (f.type && !["home", "trip", "couple", "other"].includes(f.type)) throw new AppError("invalid", "Pick a group type.");
  await d.query("update groups set name = coalesce($2, name), type = coalesce($3, type), simplify_debts = coalesce($4, simplify_debts), updated_at = now() where id = $1", [groupId, name?.slice(0, 100) ?? null, f.type ?? null, f.simplifyDebts ?? null]);
  return getGroup(me, groupId);
}
export async function removeMember(me: string, groupId: string, userId: string) {
  return (await db()).transaction(async (d) => {
    const g = await groupFor(d, me, groupId);
    if (!g.memberIds.includes(userId)) throw new AppError("not_found", "That person isn't in the group.");
    const net = netBalances(await loadExpenses(d, "e.group_id = $1 and e.deleted_at is null", [groupId]));
    if (Object.values(net).some((c) => (c[userId] ?? 0) !== 0)) throw new AppError("conflict", "Settle up first: this person still has a balance in the group.");
    await d.query("delete from group_members where group_id = $1 and user_id = $2", [groupId, userId]);
    await log(d, me, groupId, "member_left", userId, {}, g.memberIds);
  });
}
export async function deleteGroup(me: string, groupId: string) {
  const d = await db(); await groupFor(d, me, groupId);
  await d.query("update groups set deleted_at = now() where id = $1", [groupId]);
}

// ---------- expenses ----------
export type SaveExpenseInput = {
  id?: string; groupId: string | null; description: string; costCents: number; currency: string; date: string;
  category: string; notes?: string | null; payers: Record<string, number>; split: SplitInput; expectedUpdatedAt?: string;
};

async function canSeeExpense(d: Db, me: string, e: Expense) {
  if (e.groupId) { try { await groupFor(d, me, e.groupId); return true; } catch { return false; } }
  return e.shares.some((s) => s.userId === me);
}
export async function getExpense(me: string, expenseId: string): Promise<Expense> {
  const d = await db();
  const [e] = isId(expenseId) ? await loadExpenses(d, "e.id = $1", [expenseId]) : [];
  if (!e || !(await canSeeExpense(d, me, e))) throw new AppError("not_found", "That expense doesn't exist or isn't yours to see.");
  return e;
}

export async function saveExpense(me: string, f: SaveExpenseInput): Promise<Expense> {
  const desc = f.description.trim();
  if (!desc) throw new AppError("invalid", "Add a description.");
  if (!Number.isSafeInteger(f.costCents) || f.costCents <= 0 || f.costCents > 1e11) throw new AppError("invalid", "Enter an amount above zero.");
  if (!/^[A-Z]{3}$/.test(f.currency)) throw new AppError("invalid", "Pick a currency.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date) || isNaN(Date.parse(f.date))) throw new AppError("invalid", "Pick a date.");
  if (Object.values(f.payers).some((v) => !Number.isSafeInteger(v) || v < 0)) throw new AppError("invalid", "Payer amounts must be positive.");
  if (Object.values(f.payers).reduce((a, b) => a + b, 0) !== f.costCents) throw new AppError("invalid", "What people paid has to add up to the total.");
  const split = computeSplit(f.costCents, f.split);
  if (!split.ok) throw new AppError("invalid", split.error);
  const involved = [...new Set([...Object.keys(f.payers).filter((k) => f.payers[k] > 0), ...Object.keys(split.owed).filter((k) => split.owed[k] > 0)])].sort();
  if (!involved.every(isId)) throw new AppError("invalid", "Everyone in the split has to be in the group.");

  const id = await (await db()).transaction(async (d) => {
    if (f.groupId) {
      const g = await groupFor(d, me, f.groupId);
      if (!involved.every((u) => g.memberIds.includes(u))) throw new AppError("invalid", "Everyone in the split has to be in the group.");
    } else {
      if (!involved.includes(me)) throw new AppError("invalid", "An expense outside a group has to include you.");
      for (const o of involved) if (o !== me && !(await areFriends(d, me, o))) throw new AppError("forbidden", "You can only split with friends or group members.");
    }
    const inputs = (f.split.mode === "percent" ? f.split.percents : f.split.mode === "shares" ? f.split.shares : f.split.mode === "adjust" ? f.split.adjustments : {}) as Record<string, number>;
    let eid: string; let type: ActivityType;
    if (f.id) {
      const [old] = isId(f.id) ? await loadExpenses(d, "e.id = $1", [f.id]) : [];
      if (!old || !(await canSeeExpense(d, me, old)) || old.isPayment) throw new AppError("not_found", "That expense doesn't exist.");
      if ((old.groupId ?? null) !== (f.groupId ?? null)) throw new AppError("invalid", "An expense can't move between groups.");
      if (f.expectedUpdatedAt && old.updatedAt !== f.expectedUpdatedAt) throw new AppError("conflict", "Someone changed this expense while you were editing. Reload to see their version.");
      await d.query("update expenses set description=$2, cost_cents=$3, currency=$4, date=$5, category=$6, notes=$7, split_mode=$8, updated_at=now() where id=$1", [f.id, desc.slice(0, 200), f.costCents, f.currency, f.date, f.category, f.notes?.trim() || null, f.split.mode]);
      await d.query("delete from expense_shares where expense_id = $1", [f.id]);
      eid = f.id; type = "expense_updated";
    } else {
      const [r] = await d.query("insert into expenses (group_id, description, cost_cents, currency, date, category, notes, split_mode, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id", [f.groupId, desc.slice(0, 200), f.costCents, f.currency, f.date, f.category, f.notes?.trim() || null, f.split.mode, me]);
      eid = r.id; type = "expense_added";
    }
    for (const u of involved) await d.query("insert into expense_shares (expense_id, user_id, paid_cents, owed_cents, split_input) values ($1,$2,$3,$4,$5)", [eid, u, f.payers[u] ?? 0, split.owed[u] ?? 0, inputs[u] ?? null]);
    await log(d, me, f.groupId, type, eid, { description: desc, costCents: f.costCents, currency: f.currency }, involved);
    return eid;
  });
  return getExpense(me, id);
}

export async function setExpenseDeleted(me: string, expenseId: string, deleted: boolean) {
  const e = await getExpense(me, expenseId);
  await (await db()).transaction(async (d) => {
    await d.query("update expenses set deleted_at = $2, updated_at = now() where id = $1", [expenseId, deleted ? new Date() : null]);
    await log(d, me, e.groupId, deleted ? "expense_deleted" : "expense_restored", e.id, { description: e.description, isPayment: e.isPayment }, e.shares.map((s) => s.userId));
  });
}

export async function recordPayment(me: string, f: { from: string; to: string; amountCents: number; currency: string; groupId: string | null; date: string }) {
  if (!isId(f.from) || !isId(f.to) || f.from === f.to) throw new AppError("invalid", "Pick two different people.");
  if (!Number.isSafeInteger(f.amountCents) || f.amountCents <= 0 || f.amountCents > 1e11) throw new AppError("invalid", "Enter an amount above zero.");
  if (!/^[A-Z]{3}$/.test(f.currency)) throw new AppError("invalid", "Pick a currency.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) throw new AppError("invalid", "Pick a date.");
  return (await db()).transaction(async (d) => {
    if (f.groupId) { const g = await groupFor(d, me, f.groupId); if (!g.memberIds.includes(f.from) || !g.memberIds.includes(f.to)) throw new AppError("invalid", "Both people have to be in the group."); }
    else {
      if (me !== f.from && me !== f.to) throw new AppError("forbidden", "You can only record payments you're part of.");
      if (!(await areFriends(d, f.from, f.to))) throw new AppError("forbidden", "You can only settle up with friends.");
    }
    const [r] = await d.query("insert into expenses (group_id, description, cost_cents, currency, date, category, is_payment, split_mode, created_by) values ($1,'Payment',$2,$3,$4,'payment',true,'exact',$5) returning id", [f.groupId, f.amountCents, f.currency, f.date, me]);
    await d.query("insert into expense_shares (expense_id, user_id, paid_cents, owed_cents) values ($1,$2,$3,0), ($1,$4,0,$3)", [r.id, f.from, f.amountCents, f.to]);
    await log(d, me, f.groupId, "payment_added", r.id, { from: f.from, to: f.to, amountCents: f.amountCents, currency: f.currency }, [f.from, f.to]);
    return r.id as string;
  });
}

export async function listGroupExpenses(me: string, groupId: string, opts: { includeDeleted?: boolean } = {}): Promise<Expense[]> {
  const d = await db(); await groupFor(d, me, groupId);
  return loadExpenses(d, `e.group_id = $1 ${opts.includeDeleted ? "" : "and e.deleted_at is null"}`, [groupId]);
}
/** Expenses I share with a friend: ones outside groups, plus shared groups I'm still in. */
export async function listFriendExpenses(me: string, friendId: string): Promise<Expense[]> {
  if (!isId(friendId)) return [];
  const d = await db();
  return loadExpenses(d, `e.deleted_at is null
    and exists (select 1 from expense_shares s where s.expense_id = e.id and s.user_id = $1)
    and exists (select 1 from expense_shares s where s.expense_id = e.id and s.user_id = $2)
    and (e.group_id is null or exists (select 1 from group_members m join groups g on g.id = m.group_id where m.group_id = e.group_id and m.user_id = $1 and g.deleted_at is null))`, [me, friendId]);
}

// ---------- comments ----------
export async function listComments(me: string, expenseId: string): Promise<Comment[]> {
  await getExpense(me, expenseId);
  const rows = await (await db()).query("select * from comments where expense_id = $1 order by created_at", [expenseId]);
  return rows.map((r) => ({ id: r.id, expenseId: r.expense_id, userId: r.user_id, body: r.body, createdAt: iso(r.created_at)! }));
}
export async function addComment(me: string, expenseId: string, body: string) {
  const b = body.trim(); if (!b) throw new AppError("invalid", "Write something first.");
  const e = await getExpense(me, expenseId);
  await (await db()).transaction(async (d) => {
    await d.query("insert into comments (expense_id, user_id, body) values ($1,$2,$3)", [expenseId, me, b.slice(0, 2000)]);
    await log(d, me, e.groupId, "comment_added", expenseId, { description: e.description }, e.shares.map((s) => s.userId));
  });
}

// ---------- balances ----------
export type GroupBalances = { net: Record<string, Record<string, number>>; transfers: Transfer[] };
function groupTransfers(g: Group, ledger: Expense[]) { return g.simplifyDebts ? simplifyDebts(netBalances(ledger)) : pairwiseDebts(ledger); }

export async function getGroupBalances(me: string, groupId: string): Promise<GroupBalances> {
  const d = await db(); const g = await groupFor(d, me, groupId);
  const ledger = await loadExpenses(d, "e.group_id = $1 and e.deleted_at is null", [groupId]);
  return { net: netBalances(ledger), transfers: groupTransfers(g, ledger) };
}
/** Per source (group or outside groups): transfers involving me. */
async function mySources(me: string) {
  const d = await db();
  const groups = await listGroups(me);
  const ledgers = await loadExpenses(d, "e.deleted_at is null and e.group_id = any($1::uuid[])", [groups.map((g) => g.id)]);
  const out: { groupId: string | null; transfers: Transfer[] }[] = groups.map((g) => ({ groupId: g.id, transfers: groupTransfers(g, ledgers.filter((e) => e.groupId === g.id)).filter((t) => t.from === me || t.to === me) }));
  const direct = await loadExpenses(d, "e.deleted_at is null and e.group_id is null and exists (select 1 from expense_shares s where s.expense_id = e.id and s.user_id = $1)", [me]);
  out.push({ groupId: null, transfers: pairwiseDebts(direct).filter((t) => t.from === me || t.to === me) });
  return out;
}
/** { personId: { USD: +500 } } positive = they owe me */
export async function getDashboard(me: string) { return balancesWith(me, (await mySources(me)).flatMap((s) => s.transfers)); }
export async function getFriendBalance(me: string, friendId: string) { return (await getDashboard(me))[friendId] ?? {}; }
export async function getFriendBreakdown(me: string, friendId: string) {
  const rows: { groupId: string | null; currency: string; amountCents: number }[] = [];
  for (const s of await mySources(me)) for (const [cur, v] of Object.entries(balancesWith(me, s.transfers)[friendId] ?? {})) if (v) rows.push({ groupId: s.groupId, currency: cur, amountCents: v });
  return rows;
}

// ---------- activity ----------
async function log(d: Db, actor: string, groupId: string | null, type: ActivityType, subjectId: string | null, data: Record<string, unknown>, involves: string[]) {
  await d.query("insert into activities (actor_id, group_id, type, subject_id, data, involves) values ($1,$2,$3,$4,$5,$6::uuid[])", [actor, groupId, type, subjectId, JSON.stringify(data), [...new Set([actor, ...involves])]]);
}
export async function listActivity(me: string, limit = 50): Promise<Activity[]> {
  const rows = await (await db()).query(`select * from activities a where $1 = any(a.involves)
     or (a.group_id is not null and exists (select 1 from group_members m where m.group_id = a.group_id and m.user_id = $1))
     order by a.created_at desc limit $2`, [me, Math.min(limit, 200)]);
  return rows.map(toActivity);
}

// ---------- invites ----------
async function createInvite(d: Db, me: string, u: User, groupId: string | null) {
  const token = crypto.randomBytes(24).toString("base64url");
  await d.query("insert into invites (token, email, group_id, invited_by) values ($1,$2,$3,$4)", [token, u.email, groupId, me]);
  const [inviter] = await d.query("select name from users where id = $1", [me]);
  const [g] = groupId ? await d.query("select name from groups where id = $1", [groupId]) : [];
  // Email is best-effort and outside the transaction's guarantees: a failed send never blocks adding someone.
  queueMicrotask(() => void sendEmail(inviteEmail({ to: u.email, inviter: inviter?.name ?? "Someone", group: g?.name ?? null, token })).catch((e) => console.error("invite email failed", e?.message)));
}
export async function getInvite(token: string): Promise<Invite | null> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  const [r] = await (await db()).query("select * from invites where token = $1", [token]);
  return r ? { id: r.id, token: r.token, email: r.email, groupId: r.group_id, invitedBy: r.invited_by, acceptedAt: iso(r.accepted_at), expiresAt: iso(r.expires_at)! } : null;
}
export async function getGroupName(groupId: string) {
  const [r] = isId(groupId) ? await (await db()).query("select name from groups where id = $1 and deleted_at is null", [groupId]) : [];
  return (r?.name as string) ?? null;
}
/** Expenses outside groups that include me. */
export async function listMyDirectExpenses(me: string): Promise<Expense[]> {
  return loadExpenses(await db(), "e.deleted_at is null and e.group_id is null and exists (select 1 from expense_shares s where s.expense_id = e.id and s.user_id = $1)", [me]);
}
