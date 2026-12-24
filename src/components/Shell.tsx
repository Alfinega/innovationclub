"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  Activity, BadgeCheck, Bell, BookOpen, Building2, CalendarDays, ClipboardCheck, CircleUserRound, Code2, FileStack,
  GraduationCap, House, Images, LibraryBig, LogOut, Menu, MessageCircleQuestion, Trophy, UserCog, Users, Wallet, X, Swords,
} from "lucide-react";
import LookButton from "@/components/LookButton";
import NavWait from "@/components/NavWait";

const ICONS = {
  Home: House, Lessons: BookOpen, Practice: Code2, Leaderboard: Trophy, Assignments: ClipboardCheck, Sessions: CalendarDays,
  Library: LibraryBig, "My progress": BadgeCheck, Students: GraduationCap, Teams: Users, Fees: Wallet, Support: MessageCircleQuestion,
  Notifications: Bell, Account: CircleUserRound, Schools: Building2, People: UserCog, Content: FileStack, Competitions: Swords,
  Gallery: Images, Activity,
};
export type NavItem = { href: string; text: keyof typeof ICONS };
export type NavGroup = { name?: string; items: NavItem[] };

const isOn = (path: string, href: string) => (href === "/dashboard" ? path === href : path.startsWith(href));
const row = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 md:min-h-10";

function Count({ n }: { n: number }) {
  return <span className="rounded-full bg-brand px-2 text-sm font-medium text-white">{n > 99 ? "99+" : n}<span className="sr-only"> new</span></span>;
}

export default function Shell({
  name, role, school, groups, tabs, unread, signOut, children,
}: {
  name: string; role: string; school?: string; groups: NavGroup[]; tabs: NavItem[]; unread: number; signOut: () => Promise<void>; children: React.ReactNode;
}) {
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();
  // The menu stays until the next page is there, so its waiting line can be seen.
  useEffect(() => menu.current?.close(), [path]);
  const inTabs = tabs.some((t) => isOn(path, t.href));

  const links = (
    <>
      <div className="px-3 pb-4">
        <p className="truncate font-bold">{name}</p>
        <p className="truncate text-ink-faint">{role}{school ? `, ${school}` : ""}</p>
      </div>
      <nav aria-label="Main" className="flex-1 space-y-5">
        {groups.map((g, i) => (
          <div key={i}>
            {g.name && <h2 className="px-3 pb-1 text-sm font-medium text-ink-faint">{g.name}</h2>}
            <ul>
              {g.items.map(({ href, text }) => {
                const Icon = ICONS[text], on = isOn(path, href);
                return (
                  <li key={href}>
                    <Link href={href} onClick={() => { if (path === href) close(); }} aria-current={on ? "page" : undefined} className={`${row} ${on ? "bg-brand font-medium text-white" : "text-ink-muted hover:bg-surface-2 hover:text-ink"}`}>
                      <Icon size={19} aria-hidden className="shrink-0" /> <span className="flex-1">{text}</span>
                      {text === "Notifications" && unread > 0 && !on && <Count n={unread} />}<NavWait />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-5 border-t border-line pt-3 text-ink-muted">
        <LookButton className={`${row} hover:bg-surface-2 hover:text-ink`} />
        <form action={signOut}><button className={`${row} hover:bg-surface-2 hover:text-ink`}><LogOut size={19} aria-hidden /> Sign out</button></form>
      </div>
    </>
  );
  const brand = <Link href="/" className="flex min-h-11 items-center gap-2.5 font-bold"><Image src="/logo-nav.png" alt="" width={30} height={30} className="rounded" /> Innovation Club</Link>;

  return (
    <div className="min-h-screen md:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3">Skip to the page</a>
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-1.5 md:hidden">
        {brand}
        <Link href="/dashboard/notifications" className="relative flex size-11 items-center justify-center rounded-lg">
          <Bell size={22} aria-hidden /><span className="sr-only">Notifications{unread > 0 && `, ${unread} new`}</span>
          {unread > 0 && <span aria-hidden className="absolute right-1.5 top-1.5 size-3 rounded-full border-2 border-surface bg-brand" />}
        </Link>
      </header>

      <aside aria-label="Menu" className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-surface p-3 md:flex">
        <div className="px-3 pb-3 pt-2">{brand}</div>
        {links}
      </aside>

      <main id="main" className="mx-auto min-w-0 max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-8 md:pb-12 md:pt-9">{children}</main>

      <nav aria-label="Quick links" className="tab-bar fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {tabs.map(({ href, text }) => {
          const Icon = ICONS[text], on = isOn(path, href);
          return (
            <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[0.8rem] tracking-tight ${on ? "font-bold text-brand-text" : "text-ink-muted"}`}>
              <Icon size={22} strokeWidth={on ? 2.6 : 2} aria-hidden /><span className="max-w-full truncate">{text}</span><NavWait />
            </Link>
          );
        })}
        <button type="button" onClick={() => menu.current?.showModal()} aria-haspopup="dialog" className={`flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[0.8rem] tracking-tight ${inTabs ? "text-ink-muted" : "font-bold text-brand-text"}`}>
          <Menu size={22} aria-hidden /> More
        </button>
      </nav>
      <dialog ref={menu} aria-label="Menu" onClick={(e) => e.target === e.currentTarget && close()} className="ml-auto mr-0 h-dvh max-h-none w-[19rem] max-w-[88vw] bg-surface p-0 text-ink backdrop:bg-black/50">
        <div className="flex min-h-full flex-col p-3">
          <div className="flex justify-end"><button type="button" onClick={close} aria-label="Close menu" className="flex size-11 items-center justify-center rounded-lg"><X size={24} aria-hidden /></button></div>
          {links}
        </div>
      </dialog>
    </div>
  );
}
