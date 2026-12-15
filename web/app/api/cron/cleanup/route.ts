// Daily cleanup (Vercel Cron, 03:17 UTC). Idempotent: safe to run twice.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db/client";

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("Unauthorized", { status: 401 });
  const d = await db();
  const r = await Promise.all([
    d.query("delete from login_tokens where expires_at < now() - interval '1 day' returning 1"),
    d.query("delete from sessions where expires_at < now() returning 1"),
    d.query("delete from rate_limits where window_start < now() - interval '1 day' returning 1"),
    d.query("delete from invites where accepted_at is null and expires_at < now() - interval '30 days' returning 1"),
  ]);
  return NextResponse.json({ loginTokens: r[0].length, sessions: r[1].length, rateLimits: r[2].length, invites: r[3].length });
}
