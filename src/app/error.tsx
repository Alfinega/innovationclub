"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-2xl font-bold">This page didn&apos;t load.</h1>
      <p className="max-w-md text-sm text-ink-faint">Nothing you saved is lost. Check your connection and try again.</p>
      <button onClick={reset} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dim">Try again</button>
    </main>
  );
}
