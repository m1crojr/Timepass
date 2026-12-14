// Money is always integer cents. Never floats in storage or maths.

/** Parse user input ("12", "12.5", "12,50", "1,234.56", "1.234,56") into cents. Returns null if invalid. */
export function parseCents(input: string): number | null {
  let s = input.trim().replace(/[\s$€£¥₹]/g, "");
  if (!s || /[^0-9.,]/.test(s)) return null;
  const lastDot = s.lastIndexOf("."), lastComma = s.lastIndexOf(",");
  const decPos = Math.max(lastDot, lastComma);
  let intPart = s, fracPart = "";
  if (decPos >= 0 && s.length - decPos - 1 <= 2 && s.length - decPos - 1 > 0) {
    intPart = s.slice(0, decPos);
    fracPart = s.slice(decPos + 1);
  } else if (decPos >= 0 && s.length - decPos - 1 === 3) {
    // "1,234" or "1.234": thousands separator, no decimals
  } else if (decPos === s.length - 1) {
    intPart = s.slice(0, -1);
  } else if (decPos >= 0) {
    return null; // 3+ decimals that aren't a thousands group
  }
  intPart = intPart.replace(/[.,]/g, "");
  if (!/^\d*$/.test(intPart) || !/^\d*$/.test(fracPart)) return null;
  if (!intPart && !fracPart) return null;
  const cents = Number(intPart || "0") * 100 + Number((fracPart + "00").slice(0, 2));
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
