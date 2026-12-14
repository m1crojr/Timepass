import { ButtonLink } from "@/components/ui";
export default function NotFound() {
  return <main className="mx-auto flex max-w-sm flex-col gap-4 px-6 py-16"><h1 className="text-xl">Can't find that</h1><p className="text-text-muted">It may have been deleted, or it isn't shared with you.</p><ButtonLink href="/dashboard">Back to dashboard</ButtonLink></main>;
}
