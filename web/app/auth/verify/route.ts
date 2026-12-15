import { NextResponse, type NextRequest } from "next/server";
import { verifyLoginToken } from "@/lib/server/auth";

// GET shows a confirm page (so email scanners that prefetch links don't burn the token); POST signs in.
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const html = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sign in</title></head>
<body style="font-family:system-ui,sans-serif;max-width:360px;margin:64px auto;padding:0 24px">
<h1 style="font-size:22px">Finish signing in</h1>
<form method="post"><input type="hidden" name="token" value="${token.replace(/[^A-Za-z0-9_-]/g, "")}">
<button style="height:48px;padding:0 20px;border-radius:10px;border:0;background:#3a4a5e;color:#fff;font-weight:600;font-size:16px">Sign in</button></form></body></html>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}
export async function POST(req: NextRequest) {
  const token = String((await req.formData()).get("token") ?? "");
  try {
    const { next } = await verifyLoginToken(token);
    return NextResponse.redirect(new URL(next, req.url), 303);
  } catch {
    return NextResponse.redirect(new URL("/login?error=expired", req.url), 303);
  }
}
