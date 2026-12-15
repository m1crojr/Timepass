// Sessions and magic-link sign-in. Tokens are random, stored only as SHA-256 hashes.
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "../db/client";
import { AppError } from "../data/types";
import { normaliseEmail, signIn } from "../data";
import { sendEmail, loginEmail } from "./email";

export const SESSION_COOKIE = "sid";
const SESSION_DAYS = 30;
const hash = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const secure = () => process.env.NODE_ENV === "production" && !process.env.APP_URL?.startsWith("http://");

/** Fixed-window rate limit stored in the database, so it works across serverless instances. */
export async function rateLimit(key: string, max: number, windowSec: number) {
  const d = await db();
  const start = new Date(Math.floor(Date.now() / (windowSec * 1000)) * windowSec * 1000);
  const [r] = await d.query("insert into rate_limits (key, window_start, count) values ($1,$2,1) on conflict (key, window_start) do update set count = rate_limits.count + 1 returning count", [key, start]);
  if (r.count > max) throw new AppError("rate_limited", "Too many tries. Wait a few minutes and try again.");
}

export async function requestLoginLink(email: string, name: string | null, nextPath: string | null, ip: string) {
  const e = normaliseEmail(email);
  await rateLimit(`login:ip:${ip}`, Number(process.env.LOGIN_IP_LIMIT ?? 30), 3600);
  await rateLimit(`login:email:${hash(e)}`, 5, 900);
  const token = crypto.randomBytes(32).toString("base64url");
  const next = nextPath && /^\/(?!\/)[\w\-/?=&%.]*$/.test(nextPath) ? nextPath : null; // same-site paths only
  await (await db()).query("insert into login_tokens (token_hash, email, name, next_path, expires_at) values ($1,$2,$3,$4, now() + interval '15 minutes')", [hash(token), e, name?.trim().slice(0, 80) || null, next]);
  await sendEmail(loginEmail(e, token));
  return token; // returned only so dev mode can show it; never sent to the client in production
}

export async function verifyLoginToken(token: string) {
  const d = await db();
  const [t] = await d.query("update login_tokens set used_at = now() where token_hash = $1 and used_at is null and expires_at > now() returning email, name, next_path", [hash(token)]);
  if (!t) throw new AppError("invalid", "That sign-in link has expired or was already used. Ask for a new one.");
  const user = await signIn(t.email, t.name ?? undefined);
  await startSession(user.id);
  return { user, next: (t.next_path as string) ?? "/dashboard" };
}

export async function startSession(userId: string) {
  const sid = crypto.randomBytes(32).toString("base64url");
  await (await db()).query("insert into sessions (id_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))", [hash(sid), userId, SESSION_DAYS]);
  (await cookies()).set(SESSION_COOKIE, sid, { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400 });
}
export async function sessionUserId(): Promise<string | null> {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!sid || sid.length > 100) return null;
  const [r] = await (await db()).query("select s.user_id from sessions s join users u on u.id = s.user_id where s.id_hash = $1 and s.expires_at > now() and u.deleted_at is null", [hash(sid)]);
  return r?.user_id ?? null;
}
export async function endSession(everywhere = false) {
  const jar = await cookies(); const sid = jar.get(SESSION_COOKIE)?.value;
  if (sid) {
    const d = await db();
    if (everywhere) { const uid = await sessionUserId(); if (uid) await d.query("delete from sessions where user_id = $1", [uid]); }
    else await d.query("delete from sessions where id_hash = $1", [hash(sid)]);
  }
  jar.delete(SESSION_COOKIE);
}

// ---- Google OAuth (authorization code flow, the user's own Google Cloud client) ----
export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const redirectUri = () => `${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}/auth/google/callback`;
export async function googleStart() {
  const state = crypto.randomBytes(16).toString("base64url");
  (await cookies()).set("g_state", state, { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: 600 });
  const q = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(), response_type: "code", scope: "openid email profile", state, prompt: "select_account" });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}
export async function googleCallback(code: string, state: string) {
  const jar = await cookies(); const expected = jar.get("g_state")?.value; jar.delete("g_state");
  if (!expected || !state || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(state.padEnd(expected.length).slice(0, expected.length)))) throw new AppError("invalid", "Sign-in expired. Try again.");
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri(), grant_type: "authorization_code" }), signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new AppError("invalid", "Google sign-in failed. Try again.");
  const { id_token } = (await res.json()) as { id_token: string };
  // The token came straight from Google over TLS in exchange for our secret, so its payload can be read without re-verifying the signature.
  const claims = JSON.parse(Buffer.from(id_token.split(".")[1], "base64url").toString());
  if (claims.aud !== process.env.GOOGLE_CLIENT_ID || !claims.email_verified) throw new AppError("invalid", "Google didn't confirm that email address.");
  const user = await signIn(claims.email, claims.name);
  await startSession(user.id);
}
