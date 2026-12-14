import { ActionForm, Submit } from "@/components/action-form";
import { Field, PageHeader, inputClass } from "@/components/ui";
import { createGroupAction } from "@/lib/server/actions";

export const metadata = { title: "New group" };
export default function NewGroup() {
  return (
    <div className="max-w-lg">
      <PageHeader title="New group" />
      <ActionForm action={createGroupAction} className="flex flex-col gap-4">
        <Field label="Group name" htmlFor="name"><input id="name" name="name" required maxLength={100} className={inputClass} placeholder="e.g. Ski trip 2027" /></Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-semibold">What kind of group?</legend>
          <div className="flex flex-wrap gap-2">
            {[["home", "Home"], ["trip", "Trip"], ["couple", "Couple"], ["other", "Other"]].map(([v, l], i) => (
              <label key={v} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 has-[:checked]:border-accent has-[:checked]:bg-surface">
                <input type="radio" name="type" value={v} defaultChecked={i === 3} /> {l}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Invite people" htmlFor="emails" hint="Email addresses, separated by commas or new lines. They can join later; you can add expenses for them now.">
          <textarea id="emails" name="emails" className={`${inputClass} h-24 py-2`} placeholder="alex@example.com, jo@example.com" />
        </Field>
        <Submit size="lg">Create group</Submit>
      </ActionForm>
    </div>
  );
}
