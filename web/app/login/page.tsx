import { LoginForm } from "./login-form";
import { googleEnabled } from "@/lib/server/auth";

export const metadata = { title: "Log in" };
const ERRORS: Record<string, string> = { expired: "That sign-in link has expired or was already used. Ask for a new one.", google: "Google sign-in didn't work. Try again, or use your email." };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <main className="mx-auto flex max-w-sm flex-col gap-6 px-6 py-16">
      <h1 className="text-xl">Sign in or create an account</h1>
      <p className="text-sm text-text-muted">No password needed. We'll email you a link.</p>
      {error && ERRORS[error] && <p role="alert" className="rounded-md border border-danger bg-owe-bg px-3 py-2 text-sm text-danger">{ERRORS[error]}</p>}
      {googleEnabled() && <a href="/auth/google" className="inline-flex h-12 items-center justify-center rounded-md border border-border font-semibold hover:bg-surface">Continue with Google</a>}
      <LoginForm next={next ?? ""} />
    </main>
  );
}
