import { NextResponse, type NextRequest } from "next/server";
import { googleEnabled, googleStart } from "@/lib/server/auth";
export async function GET(req: NextRequest) {
  if (!googleEnabled()) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.redirect(await googleStart());
}
