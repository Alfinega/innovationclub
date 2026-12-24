import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";

export default function AuthPage({ title, intro, children, foot }: { title: string; intro: string; children: ReactNode; foot: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-md px-5 py-8 sm:py-16">
      <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 font-bold"><Image src="/logo-nav.png" alt="Alffy (Alfinega)" width={34} height={34} className="rounded" /> Innovation Club</Link>
      <h1 className="mt-6 text-3xl font-bold">{title}</h1>
      <p className="mb-6 mt-2 text-ink-faint">{intro}</p>
      {children}
      <div className="mt-8 space-y-2 border-t border-line pt-5 text-ink-faint">{foot}</div>
    </main>
  );
}
