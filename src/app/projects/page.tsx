import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { buttonClass, linkClass } from "@/components/ui";
import { CURRICULUM } from "@/lib/curriculum";
import { db } from "@/lib/db";

// Force dynamic: this page shows real projects added via the admin Gallery.
// Static generation would freeze it at build-time content — a newly added
// project should appear on the next page load, not the next deploy.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Real projects built by Innovation Club students at Makindye Secondary School — from sustainability engineering to software shipped at trimester demo days.",
};

export default async function ProjectsPage() {
  // Same lesson as register's action: a DB hiccup shouldn't crash a public
  // page for real visitors. Falls back to the honest static placeholder
  // section below rather than a 500.
  let projects: Awaited<ReturnType<typeof db.galleryProject.findMany>> = [];
  try {
    projects = await db.galleryProject.findMany({ orderBy: { createdAt: "desc" } });
  } catch (err) {
    console.error("[projects page] failed to load gallery projects:", err);
  }

  return (
    <>
      <Navbar />
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10 sm:px-6 sm:pt-16">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">What students have built</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-muted">Everything here is real work by secondary school students. They planned it, wrote it up and presented it in public.</p>

        <section className="mt-10 rounded-2xl border border-line bg-surface p-6 sm:p-10">
          <p className="font-medium text-gold">Entered for the Zayed Sustainability Prize 2027</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">The Vascular Earth Initiative</h2>
          <p className="mt-4 max-w-2xl text-lg text-ink-muted">
            A watering system that runs under the soil, designed by students at Makindye Secondary School. Sensors read how wet the ground is, and a small computer
            (an ESP32) opens water only where it is needed. The school has endorsed it. A second part, a tower, conditions the air around the crops.
          </p>
          <dl className="mt-6 grid gap-x-10 gap-y-4 border-t border-line pt-5 sm:flex">
            <div className="flex flex-col-reverse"><dt className="text-ink-faint">Water it aims to save</dt><dd className="text-3xl font-bold">70%</dd></div>
            <div className="flex flex-col-reverse"><dt className="text-ink-faint">Works by itself</dt><dd className="text-3xl font-bold">24/7</dd></div>
          </dl>
          <Link href="/makss/zayed/soilSkeleton" className={`${buttonClass} mt-7`}>See the project</Link>
        </section>

        {projects.length > 0 && (
          <section className="mt-14">
            <h2 className="text-3xl font-bold">Shown on demo day</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {projects.map((p) => (
                <li key={p.id} className="rounded-xl border border-line bg-surface p-6">
                  <h3 className="text-xl font-bold"><a href={p.url} target="_blank" rel="noopener noreferrer" className={linkClass}>{p.title}</a></h3>
                  {p.description && <p className="mt-2 text-ink-muted">{p.description}</p>}
                  <p className="mt-3 text-ink-faint">{p.studentNames}, trimester {p.trimester}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-14">
          <h2 className="text-3xl font-bold">{projects.length ? "What comes next" : "More are on the way"}</h2>
          <p className="mt-3 max-w-2xl text-lg text-ink-muted">Each trimester ends with a demo day, and the work students show there is added to this page. These are the six kinds of project they make.</p>
          <ol className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {CURRICULUM.map((t) => (
              <li key={t.n} className="flex items-baseline gap-3 border-t border-line py-4 text-lg"><span className="w-5 text-2xl font-extrabold text-soil">{Number(t.n)}</span>{t.build}</li>
            ))}
          </ol>
          <Link href="/register" className={`${buttonClass} mt-6`}>Join the club</Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
