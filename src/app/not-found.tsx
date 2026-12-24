import Link from "next/link";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">There&apos;s nothing at this address.</h1>
      <p className="text-lg text-ink-muted">It may have moved, or the link has a mistake in it.</p>
      <Link href="/" className={buttonClass}>Go to the home page</Link>
    </main>
  );
}
