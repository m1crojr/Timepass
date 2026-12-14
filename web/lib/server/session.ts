// Dev session: a signed-in user id in a cookie. replica-backend replaces this with Auth.js.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUser } from "../data";

const COOKIE = "uid";
export async function currentUserId(): Promise<string | null> {
  const id = (await cookies()).get(COOKIE)?.value ?? null;
  return id && getUser(id) ? id : null;
}
export async function requireUser() {
  const id = await currentUserId();
  if (!id) redirect("/login");
  return getUser(id)!;
}
export async function setSession(userId: string) {
  (await cookies()).set(COOKIE, userId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}
export async function clearSession() { (await cookies()).delete(COOKIE); }
