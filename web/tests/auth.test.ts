import { describe, it, expect, beforeEach, vi } from "vitest";
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => jar.set(k, v), delete: (k: string) => jar.delete(k) }) }));
import { resetDb, db } from "../lib/db/client";
import { requestLoginLink, verifyLoginToken, sessionUserId, endSession, rateLimit } from "../lib/server/auth";
import { sentInDev } from "../lib/server/email";

beforeEach(async () => { await resetDb(); jar.clear(); sentInDev.length = 0; });

describe("magic link auth", () => {
  it("emails a link, signs in once, token stored only as a hash", async () => {
    const token = await requestLoginLink("New@Example.com", "Nia", "/groups", "1.1.1.1");
    expect(sentInDev[0].to).toBe("new@example.com");
    expect(sentInDev[0].text).toContain(token);
    const stored = await (await db()).query("select token_hash from login_tokens");
    expect(stored[0].token_hash).not.toContain(token);
    const { user, next } = await verifyLoginToken(token);
    expect(next).toBe("/groups"); expect(user.name).toBe("Nia");
    expect(await sessionUserId()).toBe(user.id);
    await expect(verifyLoginToken(token)).rejects.toThrow(/expired|used/);
  });
  it("rejects off-site next paths", async () => {
    const token = await requestLoginLink("a@example.com", null, "//evil.example", "1.1.1.1");
    expect((await verifyLoginToken(token)).next).toBe("/dashboard");
  });
  it("sign out ends the session", async () => {
    await verifyLoginToken(await requestLoginLink("a@example.com", null, null, "1.1.1.1"));
    await endSession(); expect(await sessionUserId()).toBeNull();
  });
  it("rate limits per email", async () => {
    for (let i = 0; i < 5; i++) await requestLoginLink("b@example.com", null, null, `ip${i}`);
    await expect(requestLoginLink("b@example.com", null, null, "ip9")).rejects.toThrow(/Too many/);
  });
  it("rate limit window counts", async () => {
    await rateLimit("x", 1, 60); await expect(rateLimit("x", 1, 60)).rejects.toThrow();
  });
});
