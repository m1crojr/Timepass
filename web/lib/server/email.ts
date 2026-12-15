// Transactional email through Resend's public HTTP API, with the user's own key and domain.
// Without RESEND_API_KEY (dev, tests), emails are written to the server log instead of sent.
import { BRAND } from "../brand";

export type Email = { to: string; subject: string; text: string; html: string };

const APP_URL = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const APP_NAME = () => process.env.APP_NAME ?? BRAND.name;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const sentInDev: Email[] = []; // tests read this

export async function sendEmail(e: Email): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    sentInDev.push(e); if (sentInDev.length > 50) sentInDev.shift();
    if (process.env.NODE_ENV !== "test") console.log(`[email:dev] to=<redacted> subject="${e.subject}"\n${e.text}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? `${APP_NAME()} <hello@example.com>`, to: [e.to], subject: e.subject, text: e.text, html: e.html }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Email provider returned ${res.status}`);
}

function layout(title: string, body: string, cta: { label: string; url: string }) {
  return `<!doctype html><html><body style="font-family:Inter,system-ui,sans-serif;color:#16151d;max-width:480px;margin:0 auto;padding:24px">
<h1 style="font-size:20px">${esc(title)}</h1><p style="font-size:16px;line-height:24px">${body}</p>
<p><a href="${esc(cta.url)}" style="display:inline-block;background:#4338ca;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">${esc(cta.label)}</a></p>
<p style="font-size:12px;color:#5c5a6b">If the button doesn't work, paste this link into your browser:<br>${esc(cta.url)}</p></body></html>`;
}

export function loginEmail(to: string, token: string): Email {
  const url = `${APP_URL()}/auth/verify?token=${encodeURIComponent(token)}`;
  return { to, subject: `Your ${APP_NAME()} sign-in link`, text: `Tap this link to sign in. It works once and expires in 15 minutes:\n${url}\n\nIf you didn't ask for it, ignore this email.`,
    html: layout("Sign in", "Tap the button to sign in. The link works once and expires in 15 minutes. If you didn't ask for it, you can ignore this email.", { label: "Sign in", url }) };
}
export function inviteEmail(o: { to: string; inviter: string; group: string | null; token: string }): Email {
  const url = `${APP_URL()}/invite/${o.token}`;
  const what = o.group ? `to the group “${o.group}”` : "as a friend";
  return { to: o.to, subject: `${o.inviter} added you ${o.group ? `to ${o.group}` : `on ${APP_NAME()}`}`,
    text: `${o.inviter} added you ${what} on ${APP_NAME()}, to keep track of shared costs.\nJoin here: ${url}`,
    html: layout(`${o.inviter} added you ${what}`, `${esc(APP_NAME())} keeps track of who paid for what, so nobody has to do the maths. Join to see what's been added for you.`, { label: "See the group", url }) };
}
