import { NextResponse, type NextRequest } from "next/server";
import { googleCallback } from "@/lib/server/auth";
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  try { await googleCallback(q.get("code") ?? "", q.get("state") ?? ""); return NextResponse.redirect(new URL("/dashboard", req.url)); }
  catch { return NextResponse.redirect(new URL("/login?error=google", req.url)); }
}
