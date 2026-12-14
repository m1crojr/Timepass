import Link from "next/link";
import { Nav } from "@/components/nav";
import { Avatar } from "@/components/ui";
import { requireUser } from "@/lib/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-header items-center justify-between border-b border-border px-4">
        <Link href="/dashboard" className="text-lg font-bold">Split</Link>
        <Link href="/account" className="flex items-center gap-2 text-sm font-semibold"><span className="hidden sm:inline">{me.name}</span><Avatar user={me} size={32} /><span className="sr-only">Account</span></Link>
      </header>
      <div className="flex flex-1">
        <Nav />
        <main id="main" className="mx-auto w-full max-w-content flex-1 px-4 py-6 pb-24 md:pb-6">{children}</main>
      </div>
    </div>
  );
}
