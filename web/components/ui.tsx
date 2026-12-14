import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Home, Plane, Heart, Users, Loader2, ArrowRightLeft, ShoppingCart, Utensils, Zap, Car, Ticket, ShoppingBag, Receipt, Building } from "lucide-react";
import { formatCents } from "@/lib/money";
import type { GroupType, User } from "@/lib/data/types";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---- Button ----
type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";
const btnBase = "inline-flex items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";
const btnVariant: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "bg-bg text-text border border-border hover:bg-surface",
  ghost: "text-text hover:bg-surface",
  danger: "bg-danger text-on-accent hover:opacity-90",
};
const btnSize: Record<Size, string> = { sm: "h-8 px-3", md: "h-10 px-4", lg: "h-12 px-5 text-base" };
export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) { return cx(btnBase, btnVariant[variant], btnSize[size], extra); }
export function Button({ variant = "primary", size = "md", loading, className, children, ...p }: ComponentProps<"button"> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button {...p} disabled={p.disabled || loading} aria-busy={loading || undefined} className={buttonClass(variant, size, className)}>
      {loading && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
export function ButtonLink({ variant = "primary", size = "md", className, ...p }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link {...p} className={buttonClass(variant, size, className)} />;
}

// ---- Amount ----
/** positive = they owe you. Always a word next to the number, never colour alone. */
export function Amount({ cents, currency, size = "sm", perspective = "you" }: { cents: number; currency: string; size?: "sm" | "xl"; perspective?: "you" | "short" }) {
  const tone = cents > 0 ? "text-owed" : cents < 0 ? "text-owe" : "text-settled";
  const label = cents > 0 ? (perspective === "short" ? "you're owed" : "owes you") : cents < 0 ? "you owe" : "settled up";
  return (
    <span className={cx("flex flex-col items-end leading-tight", tone)}>
      <span className="text-xs">{label}</span>
      {cents !== 0 && <span className={cx("tabular font-semibold", size === "xl" ? "text-xl" : "text-base")}>{formatCents(cents, currency)}</span>}
    </span>
  );
}
export function AmountList({ byCurrency, perspective }: { byCurrency: Record<string, number>; perspective?: "you" | "short" }) {
  const entries = Object.entries(byCurrency).filter(([, v]) => v !== 0);
  if (!entries.length) return <Amount cents={0} currency="USD" />;
  return <span className="flex flex-col items-end gap-1">{entries.map(([c, v]) => <Amount key={c} cents={v} currency={c} perspective={perspective} />)}</span>;
}

// ---- Avatar ----
const tints = ["bg-owed-bg text-owed", "bg-owe-bg text-owe", "bg-surface text-accent", "bg-border text-text"];
const avSize = { 24: "h-6 w-6 text-xs", 32: "h-8 w-8 text-xs", 40: "h-10 w-10 text-sm", 64: "h-16 w-16 text-lg" } as const;
export function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join(""); }
export function Avatar({ user, size = 40 }: { user: Pick<User, "id" | "name" | "isPlaceholder">; size?: keyof typeof avSize }) {
  const tint = tints[[...user.id].reduce((a, c) => a + c.charCodeAt(0), 0) % tints.length];
  return (
    <span aria-hidden className={cx("inline-flex shrink-0 items-center justify-center rounded-pill font-semibold", avSize[size], user.isPlaceholder ? "border-2 border-dashed border-border-input bg-bg text-text-muted" : tint)}>
      {initials(user.name)}
    </span>
  );
}
const groupIcons = { home: Home, trip: Plane, couple: Heart, other: Users };
export function GroupAvatar({ type, size = 40 }: { type: GroupType; size?: keyof typeof avSize }) {
  const I = groupIcons[type];
  return <span aria-hidden className={cx("inline-flex shrink-0 items-center justify-center rounded-md bg-surface text-accent border border-border", avSize[size])}><I className="h-1/2 w-1/2" /></span>;
}
const catIcons: Record<string, typeof Home> = { food: Utensils, groceries: ShoppingCart, rent: Building, utilities: Zap, transport: Car, travel: Plane, entertainment: Ticket, shopping: ShoppingBag, payment: ArrowRightLeft };
export function CategoryIcon({ category }: { category: string }) {
  const I = catIcons[category] ?? Receipt;
  return <span aria-hidden className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface text-text-muted border border-border"><I className="h-5 w-5" /></span>;
}

// ---- Rows ----
export function Row({ href, left, title, subtitle, right }: { href: string; left: ReactNode; title: ReactNode; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-4 py-3 hover:bg-surface rounded-md">
        {left}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{title}</span>
          {subtitle && <span className="block truncate text-sm text-text-muted">{subtitle}</span>}
        </span>
        {right}
      </Link>
    </li>
  );
}

export function MonthDivider({ label }: { label: string }) {
  return <li role="presentation" className="sticky top-0 z-10 bg-bg/95 px-4 pt-4 pb-1 text-xs font-medium uppercase tracking-wide text-text-muted">{label}</li>;
}

// ---- EmptyState ----
export function EmptyState({ title, body, action, icon }: { title: string; body: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-6 py-12 text-center">
      {icon && <span aria-hidden className="text-text-muted">{icon}</span>}
      <h2 className="text-lg">{title}</h2>
      <p className="max-w-sm text-sm text-text-muted">{body}</p>
      {action}
    </div>
  );
}

// ---- Forms ----
export function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor: string; hint?: string; error?: string | null; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-semibold">{label}</label>
      {children}
      {hint && !error && <p id={`${htmlFor}-hint`} className="text-xs text-text-muted">{hint}</p>}
      {error && <p id={`${htmlFor}-error`} role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
export const inputClass = "h-10 w-full rounded-md border border-border-input bg-bg px-3 text-base placeholder:text-text-muted aria-[invalid=true]:border-danger";
export function FormError({ error }: { error?: string | null }) {
  if (!error) return null;
  return <p role="alert" className="rounded-md border border-danger bg-owe-bg px-3 py-2 text-sm text-danger">{error}</p>;
}

export function PageHeader({ title, subtitle, actions, left }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; left?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-border pb-4 mb-4">
      {left}
      <div className="min-w-[12rem] flex-1">
        <h1 className="text-xl break-words">{title}</h1>
        {subtitle && <p className="text-sm text-text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function monthLabel(date: string) { return new Date(date + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }); }
export function dayParts(date: string) { const d = new Date(date + "T00:00:00Z"); return { mon: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }), day: d.getUTCDate() }; }
