import Link from "next/link";
import { Nav } from "@/components/nav";
import { Avatar } from "@/components/ui";
import { requireUser } from "@/lib/server/session";
import { BRAND } from "@/lib/brand";
import { Logo } from "@/components/logo";

export const dynamic = "force-dynamic";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-bg focus:px-3 focus:py-2">Skip to content</a>
      <header className="flex h-header items-center justify-between border-b border-border px-4">
        <Link href="/dashboard" className="flex items-center gap-2 text-lg font-bold"><Logo className="h-7 w-7" />{BRAND.name}</Link>
        <Link href="/account" className="flex items-center gap-2 text-sm font-semibold"><span className="hidden sm:inline">{me.name}</span><Avatar user={me} size={32} /><span className="sr-only">Account</span></Link>
      </header>
      <div className="flex flex-1">
        <Nav />
        <main id="main" className="mx-auto w-full max-w-content flex-1 px-4 py-6 pb-24 md:pb-6">{children}</main>
      </div>
    </div>
  );
}
