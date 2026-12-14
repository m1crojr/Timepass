"use client";
import { Button } from "@/components/ui";
export default function Error({ reset }: { reset: () => void }) {
  return <div role="alert" className="flex flex-col items-start gap-3"><h1 className="text-xl">Something went wrong</h1><p className="text-text-muted">That didn't load. Your data is safe.</p><Button onClick={reset}>Try again</Button></div>;
}
