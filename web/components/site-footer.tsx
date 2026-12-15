import Link from "next/link";
import { BRAND } from "@/lib/brand";
export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-content flex-wrap items-center gap-6 px-6 py-8 text-sm text-text-muted">
        <span>© {new Date().getFullYear()} {BRAND.name}</span>
        <Link href="/privacy" className="underline">Privacy</Link>
        <Link href="/terms" className="underline">Terms</Link>
        <a href={`mailto:${process.env.SUPPORT_EMAIL ?? "support@example.com"}`} className="underline">Contact</a>
      </div>
    </footer>
  );
}
