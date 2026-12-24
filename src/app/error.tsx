"use client";

import { useEffect } from "react";
import { buttonClass } from "@/components/ui";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">This page didn&apos;t load.</h1>
      <p className="max-w-md text-lg text-ink-muted">Nothing you saved is lost. Check your connection and try again.</p>
      <button onClick={reset} className={buttonClass}>Try again</button>
    </main>
  );
}
