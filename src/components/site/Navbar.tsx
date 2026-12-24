"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { buttonClass } from "@/components/ui";

const LINKS = [["/#programme", "What you build"], ["/lessons", "Lessons"], ["/projects", "Projects"], ["/#join", "How to join"]] as const;

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded-lg focus:bg-surface focus:p-3">Skip to the page</a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-6">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 whitespace-nowrap font-bold sm:text-lg">
          <Image src="/logo-nav.png" alt="Alffy (Alfinega)" width={34} height={34} className="rounded" /> Innovation Club
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          {LINKS.map(([href, text]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="hidden min-h-11 items-center rounded-lg px-3 text-ink-muted hover:text-ink aria-[current]:font-bold aria-[current]:text-ink lg:flex">{text}</Link>
          ))}
          <Link href="/login" className="hidden min-h-11 items-center rounded-lg px-3 font-medium text-ink-muted hover:text-ink sm:flex">Sign in</Link>
          <Link href="/register" className={`${buttonClass} !px-4`}>Join</Link>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="site-menu" aria-label={open ? "Close menu" : "Open menu"} className="flex size-11 items-center justify-center rounded-lg lg:hidden">
            {open ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
          </button>
        </nav>
      </div>
      {open && (
        <nav id="site-menu" aria-label="Menu" className="border-t border-line px-5 pb-4 pt-2 lg:hidden">
          {[...LINKS, ["/login", "Sign in"] as const].map(([href, text]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-12 items-center border-b border-line text-lg last:border-0">{text}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}
