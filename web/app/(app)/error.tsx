"use client";
import { Button } from "@/components/ui";
export default function Error({ reset }: { reset: () => void }) {
  return <div role="alert" className="flex flex-col items-start gap-3"><h1 className="text-xl">Something went wrong</h1><p className="text-text-muted">That page didn't load. Nothing was lost. Try again in a moment.</p><Button onClick={reset}>Try again</Button></div>;
}
