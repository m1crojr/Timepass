"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Activity, Users, UserRound, Settings, Plus } from "lucide-react";
import { cx } from "./ui";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/groups", label: "Groups", icon: Users },
  { href: "/friends", label: "Friends", icon: UserRound },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/account", label: "Account", icon: Settings },
];

export function Nav() {
  const path = usePathname();
  const active = (h: string) => path === h || path.startsWith(h + "/");
  return (
    <>
      <nav aria-label="Main" className="hidden md:flex w-sidebar shrink-0 flex-col gap-1 border-r border-border p-4">
        {items.map(({ href, label, icon: I }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
            className={cx("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold hover:bg-surface", active(href) ? "bg-surface text-accent" : "text-text-muted")}>
            <I aria-hidden className="h-5 w-5" /> {label}
          </Link>
        ))}
        <Link href="/expenses/new" className="mt-4 flex items-center justify-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-on-accent hover:bg-accent-hover">
          <Plus aria-hidden className="h-4 w-4" /> Add expense
        </Link>
      </nav>
      <nav aria-label="Main" className="md:hidden fixed inset-x-0 bottom-0 z-20 flex h-tabbar border-t border-border bg-bg">
        {items.slice(0, 2).map(tab)}
        <Link href="/expenses/new" aria-label="Add expense" className="flex flex-1 items-center justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-accent text-on-accent shadow-pop"><Plus aria-hidden className="h-6 w-6" /></span>
        </Link>
        {items.slice(2, 4).map(tab)}
      </nav>
    </>
  );
  function tab({ href, label, icon: I }: (typeof items)[number]) {
    return (
      <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
        className={cx("flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium", active(href) ? "text-accent" : "text-text-muted")}>
        <I aria-hidden className="h-5 w-5" /> {label}
      </Link>
    );
  }
}
