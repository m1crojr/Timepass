import { requireUser } from "@/lib/server/session";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, PageHeader, inputClass, buttonClass } from "@/components/ui";
import { deleteAccountAction, signOutAction, updateAccountAction } from "@/lib/server/actions";
import { CURRENCIES } from "@/lib/money";

export const metadata = { title: "Account" };
export default async function Account() {
  const me = await requireUser();
  return (
    <div className="flex max-w-lg flex-col gap-8">
      <PageHeader title="Your account" subtitle={me.email} />
      <ActionForm action={updateAccountAction} success="Saved." className="flex flex-col gap-4">
        <Field label="Name" htmlFor="name"><input id="name" name="name" defaultValue={me.name} maxLength={80} className={inputClass} /></Field>
        <Field label="Default currency" htmlFor="currency" hint="Used for new expenses. You can change it per expense.">
          <select id="currency" name="currency" defaultValue={me.defaultCurrency} className={inputClass}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Submit>Save</Submit>
      </ActionForm>
      <div className="flex flex-wrap gap-2">
        <form action={signOutAction}><button className={buttonClass("secondary")}>Log out</button></form>
        <form action={signOutAction}><input type="hidden" name="everywhere" value="1" /><button className={buttonClass("ghost")}>Log out on every device</button></form>
      </div>
      <section aria-labelledby="del" className="flex flex-col gap-3 rounded-lg border border-danger p-4">
        <h2 id="del" className="text-lg text-danger">Delete your account</h2>
        <p className="text-sm text-text-muted">Your name and email are removed and you're signed out everywhere. Expenses you shared stay for the other people, shown as "Deleted user", so their balances stay right.</p>
        <ActionForm action={deleteAccountAction} className="flex flex-col gap-2">
          <Field label='Type "delete" to confirm' htmlFor="confirm"><input id="confirm" name="confirm" autoComplete="off" className={inputClass} /></Field>
          <Submit variant="danger">Delete my account</Submit>
        </ActionForm>
      </section>
    </div>
  );
}
