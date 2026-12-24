import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthPage({ title, intro, children, foot }: { title: string; intro: string; children: ReactNode; foot: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-7">
        <Link href="/" className="font-mono text-xs text-ink-faint hover:text-ink">Innovation Club</Link>
        <h1 className="mt-2 font-display text-xl font-bold">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-ink-faint">{intro}</p>
        {children}
        <div className="mt-6 space-y-1 border-t border-line pt-4 text-sm text-ink-faint">{foot}</div>
      </div>
    </main>
  );
}
