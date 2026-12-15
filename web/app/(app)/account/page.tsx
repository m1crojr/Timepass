import { requireUser } from "@/lib/server/session";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, PageHeader, inputClass, buttonClass } from "@/components/ui";
import { deleteAccountAction, signOutAction, updateAccountAction, updatePayLinksAction } from "@/lib/server/actions";
import { PROVIDERS, type Provider } from "@/lib/paylinks";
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
      <section aria-labelledby="pay" className="flex flex-col gap-3">
        <h2 id="pay" className="text-lg">How people can pay you</h2>
        <p className="text-sm text-text-muted">Add the apps you already use. When someone owes you, they'll see a button for each. We never touch the money and never ask for bank details.</p>
        <ActionForm action={updatePayLinksAction} success="Saved." className="flex flex-col gap-3">
          {(Object.keys(PROVIDERS) as Provider[]).map((p) => (
            <Field key={p} label={`${PROVIDERS[p].label} username`} htmlFor={`pay-${p}`}>
              <input id={`pay-${p}`} name={p} defaultValue={me.payLinks[p] ?? ""} autoComplete="off" spellCheck={false} className={inputClass} />
            </Field>
          ))}
          <Submit variant="secondary">Save payment apps</Submit>
        </ActionForm>
      </section>
      <section aria-labelledby="export" className="flex flex-col gap-2">
        <h2 id="export" className="text-lg">Your data</h2>
        <p className="text-sm text-text-muted">Download every expense you're part of as a spreadsheet file. Free, any time.</p>
        <a href="/api/export" download className={buttonClass("secondary", "md", "self-start")}>Download all (CSV)</a>
      </section>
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
