import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import { buttonClass } from "@/components/ui";

export default function DonePage() {
  return (
    <>
      <Navbar />
      <main id="main" className="mx-auto max-w-xl px-5 py-14 sm:py-24">
        <h1 className="text-4xl font-extrabold tracking-tight">Your registration is in</h1>
        <p className="mb-8 mt-4 text-lg text-ink-muted">Your patron will check it and give you a username and a one-time code. Use them to set your password and start your first lesson.</p>
        <Link href="/lessons" className={buttonClass}>See what you&apos;ll learn</Link>
      </main>
    </>
  );
}
