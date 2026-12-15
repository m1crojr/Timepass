"use client";
import { useActionState } from "react";
import { requestLinkAction } from "@/lib/server/actions";
import { Field, FormError, inputClass } from "@/components/ui";
import { Submit } from "@/components/action-form";

export function LoginForm({ next }: { next: string }) {
  const [state, run] = useActionState(requestLinkAction, {});
  if (state.ok) return (
    <div role="status" className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <h2 className="text-lg">Check your email</h2>
      <p className="text-sm text-text-muted">We sent you a sign-in link. It works once and expires in 15 minutes.</p>
      {state.devLink && <p className="rounded-md bg-surface p-3 text-xs">Development: email isn't connected, so here's the link. <a className="font-semibold text-accent underline" href={state.devLink}>Open sign-in link</a></p>}
    </div>
  );
  return (
    <form action={run} className="flex flex-col gap-4" noValidate>
      <FormError error={state.error} />
      <input type="hidden" name="next" value={next} />
      <Field label="Email" htmlFor="email"><input id="email" name="email" type="email" autoComplete="email" required className={inputClass} /></Field>
      <Field label="Your name" htmlFor="name" hint="Only needed the first time."><input id="name" name="name" autoComplete="name" className={inputClass} /></Field>
      <Submit size="lg">Email me a sign-in link</Submit>
    </form>
  );
}
