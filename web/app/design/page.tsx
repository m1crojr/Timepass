import { Amount, Avatar, Button, EmptyState, Field, FormError, GroupAvatar, CategoryIcon, inputClass } from "@/components/ui";
import tokens from "@/lib/tokens.json";

export const metadata = { title: "Design system" };
export default function Design() {
  const u = (id: string, name: string, ph = false) => ({ id, name, isPlaceholder: ph });
  return (
    <main className="mx-auto flex max-w-content flex-col gap-10 px-6 py-10">
      <h1 className="text-xl">Design system</h1>
      <section><h2 className="mb-3 text-lg">Colour roles</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(tokens.color).map(([k, v]) => <li key={k} className="flex items-center gap-2 text-sm"><span className="h-8 w-8 rounded-md border border-border" style={{ background: `var(--color-${k})` }} />{k}<span className="text-xs text-text-muted">{v}</span></li>)}</ul>
      </section>
      <section><h2 className="mb-3 text-lg">Type</h2>{Object.keys(tokens.type).map((k) => <p key={k} className={`text-${k}`}>{k}: Shared costs, without the maths.</p>)}</section>
      <section className="flex flex-col gap-3"><h2 className="text-lg">Buttons</h2>
        <div className="flex flex-wrap gap-2"><Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Ghost</Button><Button variant="danger">Danger</Button><Button disabled>Disabled</Button><Button loading>Saving</Button></div>
        <div className="flex flex-wrap items-center gap-2"><Button size="sm">Small</Button><Button>Medium</Button><Button size="lg">Large</Button></div>
      </section>
      <section className="flex flex-wrap gap-8"><h2 className="w-full text-lg">Amounts</h2><Amount cents={1250} currency="USD" /><Amount cents={-4000} currency="EUR" /><Amount cents={0} currency="USD" /><Amount cents={123456} currency="USD" size="xl" perspective="short" /></section>
      <section className="flex flex-wrap items-center gap-3"><h2 className="w-full text-lg">Avatars and icons</h2>
        <Avatar user={u("a", "Maya Okafor")} size={64} /><Avatar user={u("bb", "Leo Brandt")} /><Avatar user={u("c", "Sam Ortiz", true)} /><Avatar user={u("dd", "Priya")} size={24} />
        <GroupAvatar type="home" /><GroupAvatar type="trip" /><GroupAvatar type="couple" /><GroupAvatar type="other" /><CategoryIcon category="food" /><CategoryIcon category="payment" />
      </section>
      <section className="flex max-w-sm flex-col gap-3"><h2 className="text-lg">Forms</h2>
        <Field label="Description" htmlFor="d" hint="A few words is enough."><input id="d" className={inputClass} placeholder="Groceries" /></Field>
        <Field label="Amount" htmlFor="a" error="Enter an amount above zero."><input id="a" className={inputClass} aria-invalid defaultValue="-3" /></Field>
        <FormError error="Someone changed this expense while you were editing." />
      </section>
      <EmptyState title="Nothing here yet" body="Empty states get a title, one line and one action." action={<Button>Do the thing</Button>} />
    </main>
  );
}
