export default function Loading() {
  return <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-14 animate-pulse rounded-md bg-surface" />)}</div>;
}
