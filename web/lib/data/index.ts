// The data layer. Every function takes the acting user first and checks access itself.
import crypto from "node:crypto";
import { load, tx } from "./store";
import { AppError, type Activity, type ActivityType, type DB, type Expense, type Group, type GroupType, type User } from "./types";
import { computeSplit, type SplitInput, type SplitMode } from "../split";
import { netBalances, pairwiseDebts, simplifyDebts, balancesWith, type Transfer } from "../balances";

const id = (p: string) => `${p}_${crypto.randomBytes(8).toString("hex")}`;
const now = () => new Date().toISOString();
const live = <T extends { deletedAt: string | null }>(x: T) => !x.deletedAt;

// ---------- users ----------
export function getUser(userId: string): User | undefined { return load().users.find((u) => u.id === userId); }
export function getUsers(ids: string[]): Record<string, User> { const db = load(); return Object.fromEntries(ids.map((i) => [i, db.users.find((u) => u.id === i)!]).filter(([, u]) => u)); }
export function listAllUsers(): User[] { return load().users.filter((u) => !u.isPlaceholder); }
export function updateUser(me: string, f: { name?: string; defaultCurrency?: string }) {
  return tx((db) => { const u = db.users.find((x) => x.id === me); if (!u) throw new AppError("not_found", "No such user.");
    if (f.name !== undefined) { if (!f.name.trim()) throw new AppError("invalid", "Name can't be empty."); u.name = f.name.trim().slice(0, 80); }
    if (f.defaultCurrency) u.defaultCurrency = f.defaultCurrency; return u; });
}
/** Find or create (as placeholder) a user by email. Used by invites and sign-in. */
function userByEmail(db: DB, email: string, name?: string): User {
  const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new AppError("invalid", `"${email}" doesn't look like an email address.`);
  let u = db.users.find((x) => x.email.toLowerCase() === e);
  if (!u) { u = { id: id("u"), email: e, name: name?.trim() || e.split("@")[0], defaultCurrency: "USD", isPlaceholder: true, createdAt: now() }; db.users.push(u); }
  return u;
}
/** Sign-in: claim a placeholder with the same email, or create a new user. */
export function signIn(email: string, name?: string): User {
  return tx((db) => { const u = userByEmail(db, email, name); if (u.isPlaceholder) { u.isPlaceholder = false; if (name?.trim()) u.name = name.trim(); } return u; });
}

// ---------- friends ----------
function addFriendship(db: DB, a: string, b: string) {
  if (a === b) return; const [x, y] = a < b ? [a, b] : [b, a];
  if (!db.friendships.some(([p, q]) => p === x && q === y)) db.friendships.push([x, y]);
}
function areFriends(db: DB, a: string, b: string) { return db.friendships.some(([p, q]) => (p === a && q === b) || (p === b && q === a)); }
export function listFriends(me: string): User[] {
  const db = load(); const ids = db.friendships.flatMap(([a, b]) => (a === me ? [b] : b === me ? [a] : []));
  return ids.map((i) => db.users.find((u) => u.id === i)!).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
}
export function addFriend(me: string, email: string): User {
  return tx((db) => { const u = userByEmail(db, email); if (u.id === me) throw new AppError("invalid", "That's you."); addFriendship(db, me, u.id); return u; });
}

// ---------- groups ----------
function groupFor(db: DB, me: string, groupId: string): Group {
  const g = db.groups.find((x) => x.id === groupId && live(x));
  if (!g) throw new AppError("not_found", "That group doesn't exist or was deleted.");
  if (!g.memberIds.includes(me)) throw new AppError("forbidden", "You're not in this group.");
  return g;
}
export function listGroups(me: string): Group[] { return load().groups.filter((g) => live(g) && g.memberIds.includes(me)).sort((a, b) => a.name.localeCompare(b.name)); }
export function getGroup(me: string, groupId: string): Group { return groupFor(load(), me, groupId); }

export function createGroup(me: string, f: { name: string; type: GroupType; emails: string[] }): Group {
  if (!f.name.trim()) throw new AppError("invalid", "Give the group a name.");
  return tx((db) => {
    const g: Group = { id: id("g"), name: f.name.trim().slice(0, 100), type: f.type, simplifyDebts: true, createdBy: me, memberIds: [me], deletedAt: null, createdAt: now() };
    db.groups.push(g);
    log(db, me, g.id, "group_created", g.id, { name: g.name }, [me]);
    for (const e of f.emails.filter((x) => x.trim())) addMemberTx(db, me, g, e);
    return g;
  });
}
function addMemberTx(db: DB, me: string, g: Group, email: string) {
  const u = userByEmail(db, email);
  if (g.memberIds.includes(u.id)) return u;
  g.memberIds.push(u.id);
  for (const m of g.memberIds) addFriendship(db, m, u.id);
  if (u.isPlaceholder) db.invites.push({ id: id("i"), token: crypto.randomBytes(16).toString("hex"), email: u.email, groupId: g.id, invitedBy: me, acceptedAt: null, expiresAt: new Date(Date.now() + 30 * 864e5).toISOString() });
  log(db, me, g.id, "member_added", u.id, { name: u.name }, g.memberIds);
  return u;
}
export function addMember(me: string, groupId: string, email: string) { return tx((db) => addMemberTx(db, me, groupFor(db, me, groupId), email)); }
export function updateGroup(me: string, groupId: string, f: { name?: string; type?: GroupType; simplifyDebts?: boolean }) {
  return tx((db) => { const g = groupFor(db, me, groupId);
    if (f.name !== undefined) { if (!f.name.trim()) throw new AppError("invalid", "Give the group a name."); g.name = f.name.trim().slice(0, 100); }
    if (f.type) g.type = f.type; if (f.simplifyDebts !== undefined) g.simplifyDebts = f.simplifyDebts; return g; });
}
export function removeMember(me: string, groupId: string, userId: string) {
  return tx((db) => { const g = groupFor(db, me, groupId);
    const net = netBalances(groupLedger(db, g.id));
    if (Object.values(net).some((c) => (c[userId] ?? 0) !== 0)) throw new AppError("conflict", "Settle up first: this person still has a balance in the group.");
    g.memberIds = g.memberIds.filter((m) => m !== userId);
    log(db, me, g.id, "member_left", userId, {}, [...g.memberIds, userId]);
  });
}
export function deleteGroup(me: string, groupId: string) { return tx((db) => { groupFor(db, me, groupId).deletedAt = now(); }); }

// ---------- expenses ----------
export type SaveExpenseInput = {
  id?: string; groupId: string | null; friendId?: string; description: string; costCents: number; currency: string; date: string;
  category: string; notes?: string | null; payers: Record<string, number>; split: SplitInput; expectedUpdatedAt?: string;
};

function canSeeExpense(db: DB, me: string, e: Expense) {
  if (e.groupId) { const g = db.groups.find((x) => x.id === e.groupId); return !!g && live(g) && g.memberIds.includes(me); }
  return e.shares.some((s) => s.userId === me);
}
export function getExpense(me: string, expenseId: string): Expense {
  const db = load(); const e = db.expenses.find((x) => x.id === expenseId);
  if (!e || !canSeeExpense(db, me, e)) throw new AppError("not_found", "That expense doesn't exist or isn't yours to see.");
  return e;
}

export function saveExpense(me: string, f: SaveExpenseInput): Expense {
  const desc = f.description.trim();
  if (!desc) throw new AppError("invalid", "Add a description.");
  if (!Number.isSafeInteger(f.costCents) || f.costCents <= 0) throw new AppError("invalid", "Enter an amount above zero.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) throw new AppError("invalid", "Pick a date.");
  const paidSum = Object.values(f.payers).reduce((a, b) => a + b, 0);
  if (Object.values(f.payers).some((v) => !Number.isInteger(v) || v < 0)) throw new AppError("invalid", "Payer amounts must be positive.");
  if (paidSum !== f.costCents) throw new AppError("invalid", "What people paid has to add up to the total.");
  const split = computeSplit(f.costCents, f.split);
  if (!split.ok) throw new AppError("invalid", split.error);

  return tx((db) => {
    let allowed: string[];
    if (f.groupId) allowed = groupFor(db, me, f.groupId).memberIds;
    else {
      const others = new Set([...Object.keys(f.payers), ...Object.keys(split.owed)]); others.delete(me);
      for (const o of others) if (!areFriends(db, me, o)) throw new AppError("forbidden", "You can only split with friends or group members.");
      allowed = [me, ...others];
    }
    const involved = new Set([...Object.keys(f.payers), ...Object.keys(split.owed)]);
    for (const u of involved) if (!allowed.includes(u)) throw new AppError("invalid", "Everyone in the split has to be in the group.");
    if (!involved.has(me) && !f.groupId) throw new AppError("invalid", "A non-group expense has to include you.");

    const inputs = f.split.mode === "percent" ? f.split.percents : f.split.mode === "shares" ? f.split.shares : f.split.mode === "adjust" ? f.split.adjustments : {};
    const shares = [...involved].map((u) => ({ userId: u, paidCents: f.payers[u] ?? 0, owedCents: split.owed[u] ?? 0, splitInput: (inputs as Record<string, number>)[u] ?? null }));
    const ts = now();
    let e: Expense;
    if (f.id) {
      const found = db.expenses.find((x) => x.id === f.id);
      if (!found || !canSeeExpense(db, me, found)) throw new AppError("not_found", "That expense doesn't exist.");
      if (f.expectedUpdatedAt && found.updatedAt !== f.expectedUpdatedAt) throw new AppError("conflict", "Someone changed this expense while you were editing. Reload to see their version.");
      Object.assign(found, { groupId: f.groupId, description: desc.slice(0, 200), costCents: f.costCents, currency: f.currency, date: f.date, category: f.category, notes: f.notes?.trim() || null, splitMode: f.split.mode as SplitMode, shares, updatedAt: ts });
      e = found;
      log(db, me, e.groupId, "expense_updated", e.id, { description: e.description, costCents: e.costCents, currency: e.currency }, shares.map((s) => s.userId));
    } else {
      e = { id: id("e"), groupId: f.groupId, description: desc.slice(0, 200), costCents: f.costCents, currency: f.currency, date: f.date, category: f.category, notes: f.notes?.trim() || null, isPayment: false, splitMode: f.split.mode, shares, createdBy: me, deletedAt: null, createdAt: ts, updatedAt: ts };
      db.expenses.push(e);
      log(db, me, e.groupId, "expense_added", e.id, { description: e.description, costCents: e.costCents, currency: e.currency }, shares.map((s) => s.userId));
    }
    return e;
  });
}

export function setExpenseDeleted(me: string, expenseId: string, deleted: boolean) {
  return tx((db) => { const e = db.expenses.find((x) => x.id === expenseId);
    if (!e || !canSeeExpense(db, me, e)) throw new AppError("not_found", "That expense doesn't exist.");
    e.deletedAt = deleted ? now() : null; e.updatedAt = now();
    log(db, me, e.groupId, deleted ? "expense_deleted" : "expense_restored", e.id, { description: e.description, isPayment: e.isPayment }, e.shares.map((s) => s.userId));
    return e; });
}

export function recordPayment(me: string, f: { from: string; to: string; amountCents: number; currency: string; groupId: string | null; date: string }) {
  if (f.from === f.to) throw new AppError("invalid", "Pick two different people.");
  if (!Number.isSafeInteger(f.amountCents) || f.amountCents <= 0) throw new AppError("invalid", "Enter an amount above zero.");
  if (me !== f.from && me !== f.to && !f.groupId) throw new AppError("forbidden", "You can only record payments you're part of.");
  return tx((db) => {
    if (f.groupId) { const g = groupFor(db, me, f.groupId); if (!g.memberIds.includes(f.from) || !g.memberIds.includes(f.to)) throw new AppError("invalid", "Both people have to be in the group."); }
    else if (!areFriends(db, f.from, f.to)) throw new AppError("forbidden", "You can only settle up with friends.");
    const ts = now();
    const e: Expense = { id: id("e"), groupId: f.groupId, description: "Payment", costCents: f.amountCents, currency: f.currency, date: f.date, category: "payment", notes: null, isPayment: true, splitMode: "exact",
      shares: [{ userId: f.from, paidCents: f.amountCents, owedCents: 0, splitInput: null }, { userId: f.to, paidCents: 0, owedCents: f.amountCents, splitInput: null }], createdBy: me, deletedAt: null, createdAt: ts, updatedAt: ts };
    db.expenses.push(e);
    log(db, me, f.groupId, "payment_added", e.id, { from: f.from, to: f.to, amountCents: f.amountCents, currency: f.currency }, [f.from, f.to]);
    return e;
  });
}

export function listGroupExpenses(me: string, groupId: string, opts: { includeDeleted?: boolean } = {}): Expense[] {
  const db = load(); groupFor(db, me, groupId);
  return db.expenses.filter((e) => e.groupId === groupId && (opts.includeDeleted || live(e))).sort(byDateDesc);
}
/** Expenses I share with a friend: their non-group ones plus shared groups. */
export function listFriendExpenses(me: string, friendId: string): Expense[] {
  const db = load();
  return db.expenses.filter((e) => live(e) && canSeeExpense(db, me, e) && e.shares.some((s) => s.userId === me) && e.shares.some((s) => s.userId === friendId)).sort(byDateDesc);
}
const byDateDesc = (a: Expense, b: Expense) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

// ---------- comments ----------
export function listComments(me: string, expenseId: string) { getExpense(me, expenseId); return load().comments.filter((c) => c.expenseId === expenseId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)); }
export function addComment(me: string, expenseId: string, body: string) {
  const b = body.trim(); if (!b) throw new AppError("invalid", "Write something first."); getExpense(me, expenseId);
  return tx((db) => { const c = { id: id("c"), expenseId, userId: me, body: b.slice(0, 2000), createdAt: now() }; db.comments.push(c);
    const e = db.expenses.find((x) => x.id === expenseId)!; log(db, me, e.groupId, "comment_added", expenseId, { description: e.description }, e.shares.map((s) => s.userId)); return c; });
}

// ---------- balances ----------
function groupLedger(db: DB, groupId: string) { return db.expenses.filter((e) => e.groupId === groupId && live(e)); }

export type GroupBalances = { net: Record<string, Record<string, number>>; transfers: Transfer[] };
export function getGroupBalances(me: string, groupId: string): GroupBalances {
  const db = load(); const g = groupFor(db, me, groupId); const ledger = groupLedger(db, g.id);
  const net = netBalances(ledger);
  return { net, transfers: g.simplifyDebts ? simplifyDebts(net) : pairwiseDebts(ledger) };
}

/** All transfers involving me across every group and non-group expense. */
function myTransfers(db: DB, me: string): Transfer[] {
  const out: Transfer[] = [];
  for (const g of db.groups.filter((x) => live(x) && x.memberIds.includes(me))) {
    const ledger = groupLedger(db, g.id); out.push(...(g.simplifyDebts ? simplifyDebts(netBalances(ledger)) : pairwiseDebts(ledger)));
  }
  out.push(...pairwiseDebts(db.expenses.filter((e) => !e.groupId && live(e) && e.shares.some((s) => s.userId === me))));
  return out.filter((t) => t.from === me || t.to === me);
}
/** { personId: { USD: +500 } } positive = they owe me */
export function getDashboard(me: string) { return balancesWith(me, myTransfers(load(), me)); }
export function getFriendBalance(me: string, friendId: string) { return getDashboard(me)[friendId] ?? {}; }
export function getFriendBreakdown(me: string, friendId: string) {
  const db = load(); const rows: { groupId: string | null; currency: string; amountCents: number }[] = [];
  for (const g of db.groups.filter((x) => live(x) && x.memberIds.includes(me) && x.memberIds.includes(friendId))) {
    const ledger = groupLedger(db, g.id); const tr = g.simplifyDebts ? simplifyDebts(netBalances(ledger)) : pairwiseDebts(ledger);
    for (const [cur, v] of Object.entries(balancesWith(me, tr)[friendId] ?? {})) if (v) rows.push({ groupId: g.id, currency: cur, amountCents: v });
  }
  const ng = pairwiseDebts(db.expenses.filter((e) => !e.groupId && live(e) && e.shares.some((s) => s.userId === me) && e.shares.some((s) => s.userId === friendId)));
  for (const [cur, v] of Object.entries(balancesWith(me, ng)[friendId] ?? {})) if (v) rows.push({ groupId: null, currency: cur, amountCents: v });
  return rows;
}

// ---------- activity ----------
function log(db: DB, actor: string, groupId: string | null, type: ActivityType, subjectId: string | null, data: Record<string, unknown>, involves: string[]) {
  db.activities.push({ id: id("a"), actorId: actor, groupId, type, subjectId, data, involves: Array.from(new Set([actor, ...involves])), createdAt: now() });
}
export function listActivity(me: string, limit = 50): Activity[] {
  const db = load(); const myGroups = new Set(db.groups.filter((g) => g.memberIds.includes(me)).map((g) => g.id));
  return db.activities.filter((a) => a.involves.includes(me) || (a.groupId && myGroups.has(a.groupId))).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

// ---------- invites ----------
export function acceptInvite(token: string) {
  return tx((db) => { const i = db.invites.find((x) => x.token === token);
    if (!i) throw new AppError("not_found", "This invite link isn't valid.");
    if (new Date(i.expiresAt) < new Date()) throw new AppError("invalid", "This invite has expired. Ask for a new one.");
    i.acceptedAt ??= now(); return i; });
}
export function getInvite(token: string) { return load().invites.find((x) => x.token === token) ?? null; }
