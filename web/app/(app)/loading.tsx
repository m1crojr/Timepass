export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-3">
      <span className="sr-only">Loading</span>
      {[0, 1, 2, 3].map((i) => <div key={i} aria-hidden className="h-14 animate-pulse rounded-md bg-surface" />)}
    </div>
  );
}
