// Money is always integer cents. Never floats in storage or maths.

/**
 * Parse user input into cents. Returns null if invalid or ambiguous.
 * Accepts "12", "12.5", "12,50", "1,234.56", "1.234,56", "1,234", "1.234.567".
 * Refuses "12.345" (three decimals, or a thousands dot? ambiguous) rather than guessing 1000x wrong.
 */
export function parseCents(input: string): number | null {
  const s = input.trim().replace(/[\s$€£¥₹]/g, "");
  if (!s || /[^0-9.,]/.test(s)) return null;
  let intPart = s, frac = "";
  const m = s.match(/^(.*?)([.,])(\d{0,2})$/);
  // a trailing separator with 0-2 digits after it is the decimal mark
  if (m && !(m[3].length === 0 && m[1] === "")) { intPart = m[1]; frac = m[3]; const dec = m[2];
    if (intPart.includes(dec)) return null; // "1.2.34"
  }
  if (/[.,]/.test(intPart)) {
    // remaining separators must be proper thousands grouping, one kind only
    const g = intPart.match(/^\d{1,3}(([.,])\d{3})(\2\d{3})*$/);
    if (!g || intPart.startsWith("0")) return null;
    const groups = intPart.split(g[2]).length - 1;
    if (g[2] === "." && groups === 1 && !frac && s === intPart) return null; // "12.345" alone: ambiguous
    intPart = intPart.replace(/[.,]/g, "");
  }
  if (!/^\d*$/.test(intPart) || (!intPart && !frac)) return null;
  const cents = Number(intPart || "0") * 100 + Number((frac + "00").slice(0, 2));
  return Number.isSafeInteger(cents) ? cents : null;
}

export function formatCents(cents: number, currency: string, opts: { sign?: boolean } = {}): string {
  const abs = Math.abs(cents);
  const str = new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2 }).format(abs / 100);
  if (opts.sign && cents < 0) return "−" + str;
  return str;
}

/** Plain decimal for editing inputs: 1234 -> "12.34" */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "INR", "JPY", "CHF", "MXN", "BRL"] as const;
