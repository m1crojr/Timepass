import { ActionForm, Submit } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { signInAction } from "@/lib/server/actions";
import { listAllUsers } from "@/lib/data";

export const metadata = { title: "Log in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const demo = listAllUsers().slice(0, 3);
  return (
    <main className="mx-auto flex max-w-sm flex-col gap-6 px-6 py-16">
      <h1 className="text-xl">Log in or sign up</h1>
      <ActionForm action={signInAction} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Email" htmlFor="email"><input id="email" name="email" type="email" autoComplete="email" required className={inputClass} /></Field>
        <Field label="Your name" htmlFor="name" hint="Only needed the first time."><input id="name" name="name" autoComplete="name" className={inputClass} /></Field>
        <Submit size="lg">Continue</Submit>
      </ActionForm>
      <p className="rounded-md bg-surface p-3 text-xs text-text-muted">
        Development sign-in: no email is sent yet. Demo accounts: {demo.map((u) => u.email).join(", ")}.
      </p>
    </main>
  );
}
