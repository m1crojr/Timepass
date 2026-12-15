import { redirect } from "next/navigation";
import { getUser } from "../data";
import { sessionUserId } from "./auth";

export async function currentUserId(): Promise<string | null> { return sessionUserId(); }
export async function requireUser() {
  const id = await sessionUserId();
  const u = id ? await getUser(id) : undefined;
  if (!u) redirect("/login");
  return u;
}
