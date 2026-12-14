// Tailwind theme mapping: components use bg-surface, text-muted, text-owe… never raw hex.
const t = require("./tokens.json");
const colors = Object.fromEntries(Object.keys(t.color).map((k) => [k, `var(--color-${k})`]));
module.exports = {
  colors: { ...colors, transparent: "transparent", current: "currentColor" },
  fontFamily: { sans: ["var(--font-sans)"], mono: ["var(--font-mono)"] },
  fontSize: Object.fromEntries(Object.entries(t.type).map(([k, v]) => [k, [`${v.size}px`, { lineHeight: `${v.line}px`, fontWeight: String(v.weight) }]])),
  // spacing: Tailwind's default 4px scale already matches the 4/8 token grid (t.space), so it is kept as-is.
  borderRadius: Object.fromEntries(Object.entries(t.radius).map(([k, v]) => [k, `${v}px`])),
  boxShadow: t.shadow,
  screens: Object.fromEntries(Object.entries(t.layout.breakpoints).map(([k, v]) => [k, `${v}px`])),
};
