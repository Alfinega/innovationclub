import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import { buttonClass } from "@/components/ui";

export default function DonePage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Your registration is in.</h1>
        <p className="mb-8 mt-4 text-ink-muted">Your patron will check it and give you a username and a one-time code. Use them to set your password and start your first lesson.</p>
        <Link href="/lessons" className={buttonClass}>See what you&apos;ll learn</Link>
      </main>
    </>
  );
}
