// Tailwind theme mapping: components use bg-surface, text-muted, text-owe… never raw hex.
const t = require("./tokens.json");
const colors = Object.fromEntries(Object.keys(t.color).map((k) => [k, `var(--color-${k})`]));
module.exports = {
  colors: { ...colors, transparent: "transparent", current: "currentColor" },
  fontFamily: { sans: ["var(--font-sans)"], mono: ["var(--font-mono)"] },
  fontSize: Object.fromEntries(Object.entries(t.type).map(([k, v]) => [k, [`${v.size}px`, { lineHeight: `${v.line}px`, fontWeight: String(v.weight) }]])),
  spacing: Object.fromEntries(t.space.map((v, i) => [i, `${v}px`])),
  borderRadius: Object.fromEntries(Object.entries(t.radius).map(([k, v]) => [k, `${v}px`])),
  boxShadow: t.shadow,
  screens: Object.fromEntries(Object.entries(t.layout.breakpoints).map(([k, v]) => [k, `${v}px`])),
};
