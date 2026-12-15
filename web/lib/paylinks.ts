// Payment handles people add themselves. We only build links to the provider's own public page.
export const PROVIDERS = {
  paypal: { label: "PayPal", url: (h: string, amt?: string, cur?: string) => `https://paypal.me/${h}${amt ? `/${amt}${cur ?? ""}` : ""}` },
  venmo: { label: "Venmo", url: (h: string) => `https://venmo.com/u/${h}` },
  cashapp: { label: "Cash App", url: (h: string, amt?: string) => `https://cash.app/$${h}${amt ? `/${amt}` : ""}` },
  revolut: { label: "Revolut", url: (h: string) => `https://revolut.me/${h}` },
  monzo: { label: "Monzo", url: (h: string, amt?: string) => `https://monzo.me/${h}${amt ? `/${amt}` : ""}` },
} as const;
export type Provider = keyof typeof PROVIDERS;
export type PayLinks = Partial<Record<Provider, string>>;
const HANDLE = /^[A-Za-z0-9._-]{1,40}$/;

/** Accepts "@name", "$name", a full provider URL, or a bare handle. Returns null if it isn't a plain handle. */
export function cleanHandle(raw: string): string | null {
  let s = raw.trim();
  if (!s) return "";
  s = s.replace(/^https?:\/\/(www\.)?(paypal\.me|venmo\.com\/u|venmo\.com|cash\.app|revolut\.me|monzo\.me)\//i, "").replace(/^[@$]/, "").replace(/\/$/, "");
  return HANDLE.test(s) ? s : null;
}
export function payUrls(links: PayLinks, amountCents?: number, currency?: string) {
  const amt = amountCents ? (amountCents / 100).toFixed(2) : undefined;
  return (Object.keys(PROVIDERS) as Provider[]).filter((p) => links[p] && HANDLE.test(links[p]!)).map((p) => ({ provider: p, label: PROVIDERS[p].label, url: PROVIDERS[p].url(links[p]!, amt, currency) }));
}
