"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity, BadgeCheck, Bell, BookOpen, Building2, CalendarDays, ClipboardCheck, CircleUserRound, Code2, FileStack,
  GraduationCap, House, Images, LibraryBig, LogOut, Menu, MessageCircleQuestion, Moon, Sun, Trophy, UserCog, Users, Wallet, X, Swords,
} from "lucide-react";

const ICONS = {
  Home: House, Lessons: BookOpen, Practice: Code2, Leaderboard: Trophy, Assignments: ClipboardCheck, Sessions: CalendarDays,
  Library: LibraryBig, "My progress": BadgeCheck, Students: GraduationCap, Teams: Users, Fees: Wallet, Support: MessageCircleQuestion,
  Notifications: Bell, Account: CircleUserRound, Schools: Building2, People: UserCog, Content: FileStack, Competitions: Swords,
  Gallery: Images, Activity,
};
export type NavItem = { href: string; text: keyof typeof ICONS; count?: number };

export default function Shell({
  name, role, school, nav, signOut, children,
}: {
  name: string; role: string; school?: string; nav: NavItem[]; signOut: () => Promise<void>; children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const toggleLook = () => {
    const light = document.getElementById("app")!.classList.toggle("light");
    document.cookie = `look=${light ? "light" : "dark"}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <div className="min-h-screen md:flex">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg px-4 py-3 md:hidden">
        <span className="font-display text-sm font-bold">Innovation Club</span>
        <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="p-1"><Menu size={22} /></button>
      </header>
      {open && <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setOpen(false)} />}

      <aside className={`${open ? "flex" : "hidden"} fixed inset-y-0 left-0 z-50 w-72 flex-col border-r border-line bg-bg md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0`}>
        <div className="flex items-start justify-between border-b border-line p-5">
          <div className="min-w-0">
            <Link href="/" className="font-display text-sm font-bold">Innovation <span className="font-medium text-ink-faint">Club</span></Link>
            <p className="mt-3 truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-ink-faint">{role}{school ? `, ${school}` : ""}</p>
          </div>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="p-1 md:hidden"><X size={20} /></button>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {nav.map(({ href, text, count }) => {
            const Icon = ICONS[text];
            const on = href === "/dashboard" ? path === href : path.startsWith(href);
            return (
              <Link
                key={href} href={href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm ${on ? "border-brand/40 bg-brand/10 text-brand-text" : "border-transparent text-ink-faint hover:bg-surface-2 hover:text-ink"}`}
              >
                <Icon size={16} aria-hidden /> <span className="flex-1">{text}</span>
                {count ? <span className="rounded-full bg-brand px-1.5 text-xs text-white">{count > 99 ? "99+" : count}</span> : null}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-0.5 border-t border-line p-3 text-sm text-ink-faint">
          <button onClick={toggleLook} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-surface-2 hover:text-ink">
            <Sun size={16} aria-hidden className="look-sun" /><Moon size={16} aria-hidden className="look-moon" /> Light or dark
          </button>
          <form action={signOut}>
            <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-surface-2 hover:text-ink"><LogOut size={16} aria-hidden /> Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-5 sm:p-8">{children}</main>
    </div>
  );
}
