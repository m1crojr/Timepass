"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { localToday } from "./local-date";
import * as Tabs from "@radix-ui/react-tabs";
import { Check } from "lucide-react";
import { computeSplit, type SplitInput, type SplitMode } from "@/lib/split";
import { parseCents, formatCents, CURRENCIES, centsToInput } from "@/lib/money";
import { saveExpenseAction, type ExpensePayload } from "@/lib/server/actions";
import type { Expense, User } from "@/lib/data/types";
import { CATEGORIES } from "@/lib/data/types";
import { Avatar, Button, Field, FormError, inputClass, cx } from "./ui";

type Ctx = { id: string; label: string; memberIds: string[] };
type Props = { me: User; contexts: Ctx[]; users: Record<string, User>; initialContext: string; expense?: Expense; back?: string };

const MODES: { id: SplitMode; label: string; hint: string }[] = [
  { id: "equal", label: "Equally", hint: "Tick who's in. Everyone pays the same." },
  { id: "exact", label: "Exact", hint: "Type what each person owes." },
  { id: "percent", label: "%", hint: "Percentages that add up to 100." },
  { id: "shares", label: "Shares", hint: "e.g. 2 for someone who had twice as much." },
  { id: "adjust", label: "+/−", hint: "Extra on top for some people; the rest splits equally." },
];

export function ExpenseForm({ me, contexts, users, initialContext, expense, back }: Props) {
  const [ctxId, setCtxId] = useState(initialContext);
  const ctx = contexts.find((c) => c.id === ctxId) ?? contexts[0];
  const people = ctx.memberIds;
  const name = (id: string) => (id === me.id ? "You" : users[id]?.name ?? "?");

  const [description, setDescription] = useState(expense?.description ?? "");
  const [amount, setAmount] = useState(expense ? centsToInput(expense.costCents) : "");
  const [currency, setCurrency] = useState(expense?.currency ?? me.defaultCurrency);
  const [date, setDate] = useState(expense?.date ?? "");
  useEffect(() => { if (!expense) setDate((d) => d || localToday()); }, [expense]);
  const [category, setCategory] = useState(expense?.category ?? "general");
  const [notes, setNotes] = useState(expense?.notes ?? "");

  const initialPayers = expense ? Object.fromEntries(expense.shares.filter((s) => s.paidCents).map((s) => [s.userId, centsToInput(s.paidCents)])) : {};
  const [multiPay, setMultiPay] = useState(Object.keys(initialPayers).length > 1);
  const [payer, setPayer] = useState(Object.keys(initialPayers)[0] ?? me.id);
  const [payerAmounts, setPayerAmounts] = useState<Record<string, string>>(initialPayers);

  const [mode, setMode] = useState<SplitMode>(expense?.splitMode ?? "equal");
  const [included, setIncluded] = useState<Set<string>>(new Set(expense ? expense.shares.filter((s) => s.owedCents > 0).map((s) => s.userId) : people));
  const [values, setValues] = useState<Record<string, string>>(() => {
    if (!expense) return {};
    return Object.fromEntries(expense.shares.map((s) => [s.userId, expense.splitMode === "exact" ? centsToInput(s.owedCents) : s.splitInput != null ? String(expense.splitMode === "adjust" ? s.splitInput / 100 : s.splitInput) : ""]));
  });

  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const changeCtx = (id: string) => {
    setCtxId(id);
    const m = contexts.find((c) => c.id === id)!.memberIds;
    setIncluded(new Set(m)); setValues({}); setPayerAmounts({}); if (!m.includes(payer)) setPayer(me.id);
  };

  const cost = parseCents(amount);
  const splitInput: SplitInput = useMemo(() => {
    const num = (v?: string) => (v ? Number(v.replace(",", ".")) : 0);
    const inc = people.filter((p) => included.has(p));
    switch (mode) {
      case "equal": return { mode, people: inc };
      case "exact": return { mode, amounts: Object.fromEntries(people.map((p) => [p, parseCents(values[p] ?? "") ?? 0])) };
      case "percent": return { mode, percents: Object.fromEntries(people.map((p) => [p, num(values[p])])) };
      case "shares": return { mode, shares: Object.fromEntries(people.map((p) => [p, num(values[p])])) };
      case "adjust": return { mode, people: inc, adjustments: Object.fromEntries(inc.map((p) => [p, Math.round(num(values[p]) * 100)])) };
    }
  }, [mode, people, included, values]);
  const split = cost ? computeSplit(cost, splitInput) : null;

  const paidSum = multiPay ? people.reduce((a, p) => a + (parseCents(payerAmounts[p] ?? "") ?? 0), 0) : cost ?? 0;
  const payOk = !multiPay || (cost !== null && paidSum === cost);

  // running total footer for non-equal modes
  let footer: { tone: "ok" | "warn" | "bad"; text: string } | null = null;
  if (cost && mode === "exact") {
    const s = Object.values((splitInput as { amounts: Record<string, number> }).amounts).reduce((a, b) => a + b, 0);
    footer = s === cost ? { tone: "ok", text: `${formatCents(s, currency)} of ${formatCents(cost, currency)}` } : s < cost ? { tone: "warn", text: `${formatCents(cost - s, currency)} left to assign` } : { tone: "bad", text: `${formatCents(s - cost, currency)} too much` };
  } else if (mode === "percent") {
    const s = Math.round(Object.values((splitInput as { percents: Record<string, number> }).percents).reduce((a, b) => a + b, 0) * 100) / 100;
    footer = s === 100 ? { tone: "ok", text: "100%" } : s < 100 ? { tone: "warn", text: `${Math.round((100 - s) * 100) / 100}% left` } : { tone: "bad", text: `${Math.round((s - 100) * 100) / 100}% too much` };
  } else if (split && !split.ok) footer = { tone: "bad", text: split.error };

  const canSave = !!description.trim() && !!cost && split?.ok && payOk;

  function submit(ev: React.FormEvent) {
    ev.preventDefault(); setError(null);
    if (!description.trim()) return setError("Add a description.");
    if (!cost) return setError("Enter an amount above zero, like 12.50.");
    if (!payOk) return setError("What people paid has to add up to the total.");
    if (split && !split.ok) return setError(split.error);
    const payload: ExpensePayload = {
      id: expense?.id, expectedUpdatedAt: expense?.updatedAt, groupId: ctx.id.startsWith("f:") ? null : ctx.id,
      description, amount, currency, date, category, notes,
      payers: multiPay ? payerAmounts : { [payer]: amount }, split: splitInput, back: back ?? "",
    };
    start(async () => { const r = await saveExpenseAction(payload); if (r?.error) setError(r.error); });
  }

  const owedPreview = split?.ok ? split.owed : {};
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError error={error} />
      <Field label="With" htmlFor="ctx" hint="A group, or one friend outside any group.">
        <select id="ctx" className={inputClass} value={ctx.id} onChange={(e) => changeCtx(e.target.value)} disabled={!!expense}>
          {contexts.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </Field>
      <Field label="What was it for?" htmlFor="desc">
        <input id="desc" className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} placeholder="e.g. Takeaway on Friday" autoFocus />
      </Field>
      <div className="grid grid-cols-[7rem_1fr] gap-3">
        <Field label="Currency" htmlFor="cur">
          <select id="cur" className={inputClass} value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label="Amount" htmlFor="amt">
          <input id="amt" inputMode="decimal" className={cx(inputClass, "tabular text-lg")} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" aria-invalid={amount !== "" && !cost} />
        </Field>
      </div>

      <fieldset className="flex flex-col gap-2 rounded-lg border border-border p-4">
        <legend className="px-1 text-sm font-semibold">Who paid?</legend>
        {!multiPay ? (
          <select aria-label="Who paid" className={inputClass} value={payer} onChange={(e) => setPayer(e.target.value)}>
            {people.map((p) => <option key={p} value={p}>{name(p)}</option>)}
          </select>
        ) : (
          <ul className="flex flex-col gap-2">
            {people.map((p) => (
              <li key={p} className="flex items-center gap-3">
                <Avatar user={users[p]} size={32} /><label htmlFor={`pay-${p}`} className="flex-1 truncate">{name(p)}</label>
                <input id={`pay-${p}`} inputMode="decimal" className={cx(inputClass, "w-28 tabular")} value={payerAmounts[p] ?? ""} onChange={(e) => setPayerAmounts({ ...payerAmounts, [p]: e.target.value })} placeholder="0.00" />
              </li>
            ))}
            <li aria-live="polite" className={cx("text-sm", payOk ? "text-success" : "text-warning")}>{cost ? (payOk ? "Paid amounts match the total." : `${formatCents(cost - paidSum, currency, { sign: true })} still to assign`) : ""}</li>
          </ul>
        )}
        <button type="button" className="self-start text-sm font-semibold text-accent underline" onClick={() => setMultiPay(!multiPay)}>
          {multiPay ? "Just one person paid" : "More than one person paid"}
        </button>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <legend className="px-1 text-sm font-semibold">How to split</legend>
        <Tabs.Root value={mode} onValueChange={(v) => { setMode(v as SplitMode); setValues({}); }}>
          <Tabs.List aria-label="Split method" className="flex gap-1 rounded-md bg-surface p-1">
            {MODES.map((m) => (
              <Tabs.Trigger key={m.id} value={m.id} className="flex-1 rounded-sm px-2 py-1.5 text-sm font-semibold text-text-muted data-[state=active]:bg-bg data-[state=active]:text-text data-[state=active]:shadow-card">{m.label}</Tabs.Trigger>
            ))}
          </Tabs.List>
          {MODES.map((m) => (
            <Tabs.Content key={m.id} value={m.id} className="pt-3">
              <p className="mb-2 text-xs text-text-muted">{m.hint}</p>
              <ul className="flex flex-col gap-2">
                {people.map((p) => (
                  <li key={p} className="flex items-center gap-3">
                    {(m.id === "equal" || m.id === "adjust") && (
                      <input type="checkbox" id={`inc-${m.id}-${p}`} className="h-5 w-5 accent-[var(--color-accent)]" checked={included.has(p)}
                        onChange={(e) => { const s = new Set(included); e.target.checked ? s.add(p) : s.delete(p); setIncluded(s); }} />
                    )}
                    <Avatar user={users[p]} size={32} />
                    <label htmlFor={m.id === "equal" || m.id === "adjust" ? `inc-${m.id}-${p}` : `val-${m.id}-${p}`} className="flex-1 truncate">{name(p)}</label>
                    {m.id !== "equal" && (
                      <span className="flex items-center gap-1">
                        {m.id === "adjust" && <span aria-hidden className="text-text-muted">+</span>}
                        <input id={`val-${m.id}-${p}`} inputMode="decimal" aria-label={`${name(p)} ${m.label}`} disabled={m.id === "adjust" && !included.has(p)}
                          className={cx(inputClass, "w-24 tabular")} value={values[p] ?? ""} onChange={(e) => setValues({ ...values, [p]: e.target.value })}
                          placeholder={m.id === "exact" || m.id === "adjust" ? "0.00" : "0"} />
                        {m.id === "percent" && <span aria-hidden className="text-text-muted">%</span>}
                      </span>
                    )}
                    <span className="w-20 text-right tabular text-sm text-text-muted">{owedPreview[p] ? formatCents(owedPreview[p], currency) : "—"}</span>
                  </li>
                ))}
              </ul>
            </Tabs.Content>
          ))}
        </Tabs.Root>
        <p aria-live="polite" className={cx("text-sm font-semibold", footer?.tone === "ok" ? "text-success" : footer?.tone === "warn" ? "text-warning" : "text-danger")}>
          {footer && <>{footer.tone === "ok" && <Check aria-hidden className="mr-1 inline h-4 w-4" />}{footer.text}</>}
        </p>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" htmlFor="date"><input id="date" type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Category" htmlFor="cat">
          <select id="cat" className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}</select>
        </Field>
      </div>
      <Field label="Notes" htmlFor="notes"><textarea id="notes" className={cx(inputClass, "h-20 py-2")} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} /></Field>

      <div className="flex gap-2">
        <Button type="submit" size="lg" loading={pending} disabled={!canSave} className="flex-1">{expense ? "Save changes" : "Save expense"}</Button>
      </div>
    </form>
  );
}
