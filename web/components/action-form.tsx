"use client";
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/server/actions";
import { Button, FormError } from "./ui";

type Action = (s: ActionState, f: FormData) => Promise<ActionState>;
export function ActionForm({ action, children, className, success }: { action: Action; children: ReactNode; className?: string; success?: string }) {
  const [state, run] = useActionState(action, {});
  return (
    <form action={run} className={className} noValidate>
      <FormError error={state.error} />
      {state.ok && success && <p role="status" className="text-sm text-success">{success}</p>}
      {children}
    </form>
  );
}
export function Submit({ children, variant, size, className }: { children: ReactNode; variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" | "lg"; className?: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" loading={pending} variant={variant} size={size} className={className}>{children}</Button>;
}
