import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { CURRICULUM } from "@/lib/curriculum";
import { buttonClass } from "@/components/ui";

export const metadata: Metadata = {
  title: "Lessons",
  description: "Every topic in Innovation Club's six trimesters, and what students build in each.",
};

export default function LessonsPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="mx-auto max-w-4xl px-5 pt-10 sm:px-6 sm:pt-16">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">What you learn</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-muted">Every topic in the six trimesters, from how a computer works to an app on your own phone and an AI project.</p>
        <nav aria-label="Trimesters" className="mt-6 flex flex-wrap gap-2">
          {CURRICULUM.map((t) => <a key={t.n} href={`#trimester-${Number(t.n)}`} aria-label={`Trimester ${Number(t.n)}`} className="flex size-11 items-center justify-center rounded-lg border border-edge text-lg font-bold hover:bg-surface-2">{Number(t.n)}</a>)}
        </nav>
        <ol className="mt-10">
          {CURRICULUM.map((t) => {
            const topics = t.topics.filter((x) => !/^(Real-life project|Capstone):/.test(x));
            const project = t.topics.find((x) => !topics.includes(x))?.replace(/^(Real-life project|Capstone): /, "");
            return (
              <li key={t.n} id={`trimester-${Number(t.n)}`} className="grid gap-x-8 gap-y-4 border-t border-line py-8 md:grid-cols-[14rem_1fr]">
                <div>
                  <p className="text-5xl font-extrabold leading-none text-soil"><span className="sr-only">Trimester </span>{Number(t.n)}</p>
                  <h2 className="mt-3 text-xl font-bold">{t.title}</h2>
                </div>
                <div>
                  <ul className="list-disc space-y-1.5 pl-5 text-ink-muted marker:text-leaf">{topics.map((x) => <li key={x}>{x}</li>)}</ul>
                  {project && <p className="mt-4 rounded-lg bg-surface-2 p-4"><strong>You build:</strong> {project}</p>}
                </div>
              </li>
            );
          })}
        </ol>
        <Link href="/register" className={buttonClass}>Join the club</Link>
      </main>
      <Footer />
    </>
  );
}
