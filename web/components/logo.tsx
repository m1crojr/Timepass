// The mark: two equal squares side by side inside a rounded tile — two halves, evened out.
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
      <rect x="7" y="11" width="8" height="10" rx="1.5" fill="#fff" />
      <rect x="17" y="11" width="8" height="10" rx="1.5" fill="#fff" fillOpacity=".7" />
    </svg>
  );
}
