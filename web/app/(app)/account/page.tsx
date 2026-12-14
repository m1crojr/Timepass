import { requireUser } from "@/lib/server/session";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, PageHeader, inputClass, buttonClass } from "@/components/ui";
import { signOutAction, updateAccountAction } from "@/lib/server/actions";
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
      <form action={signOutAction}><button className={buttonClass("secondary")}>Log out</button></form>
    </div>
  );
}
