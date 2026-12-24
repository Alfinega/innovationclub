import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Lock } from "lucide-react";
import type { Track } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRACKS, words } from "@/lib/format";
import { POINTS, codeLanguage, percent } from "@/lib/rules";
import { Empty, PageHead, Pills, Stats, linkClass } from "@/components/ui";

export const metadata: Metadata = { title: "Practice" };

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ track?: string }> }) {
  const me = await requireUser();
  const picked = (await searchParams).track;
  const track = picked && picked in TRACKS ? (picked as Track) : undefined;
  const [all, finished] = await Promise.all([
    db.challenge.findMany({
      where: { published: true },
      orderBy: [{ track: "asc" }, { difficulty: "asc" }, { title: "asc" }],
      select: { id: true, slug: true, title: true, track: true, difficulty: true, kind: true, lessonId: true, lesson: { select: { title: true, slug: true } }, solves: { where: { userId: me.id } }, _count: { select: { solves: true } } },
    }),
    db.lessonProgress.findMany({ where: { userId: me.id }, select: { lessonId: true } }),
  ]);
  const open = new Set(finished.map((f) => f.lessonId));
  type Item = (typeof all)[number];
  const locked = (c: Item) => me.role === "STUDENT" && c.lessonId !== null && !open.has(c.lessonId);
  const list = all.filter((c) => !track || c.track === track);
  const solved = list.filter((c) => c.solves.length);
  const filter = (t: string) => `/dashboard/practice?track=${t}`;

  const card = (c: Item) => {
    const shut = locked(c), done = c.solves.length > 0;
    return (
      <li key={c.id}>
        <Link
          href={shut ? `/dashboard/lessons/${c.lesson!.slug}` : `/dashboard/practice/${c.slug}`}
          className={`flex h-full items-start gap-3 rounded-xl border p-4 hover:border-brand-text ${shut ? "border-dashed border-edge" : "border-line bg-surface"}`}
        >
          <div className="flex-1">
            <h3 className="text-lg font-medium leading-snug">{c.title}</h3>
            <p className="mt-1 text-ink-faint">{shut ? `Opens after "${c.lesson!.title}"` : `${words(c.difficulty)}, ${POINTS[c.difficulty]} points, ${c.kind === "CODE" ? `write ${codeLanguage(c.track)}` : "quiz"}`}</p>
          </div>
          {done ? <CheckCircle2 size={22} className="shrink-0 text-good" aria-label="Solved" /> : shut && <Lock size={18} className="mt-0.5 shrink-0 text-ink-faint" aria-label="Locked" />}
        </Link>
      </li>
    );
  };
  // With no subject picked, each one shows only the next few to try. The full list is one press away.
  const groups: { name: string; items: Item[]; more?: { href: string; text: string } }[] = track
    ? Object.keys(POINTS).map((level) => ({ name: words(level), items: list.filter((c) => c.difficulty === level) }))
    : Object.entries(TRACKS).map(([k, name]) => {
        const items = all.filter((c) => c.track === k);
        const next = [...items].sort((a, b) => Number(a.solves.length > 0) - Number(b.solves.length > 0) || Number(locked(a)) - Number(locked(b)));
        return { name, items: next.slice(0, 3), more: { href: filter(k), text: `${items.filter((c) => c.solves.length).length} of ${items.length} solved` } };
      });

  return (
    <>
      <PageHead title="Practice">Easy pays {POINTS.EASY} points, medium {POINTS.MEDIUM} and hard {POINTS.HARD}. Code pays in full however many tries it takes. A quiz pays half on the second try and nothing after that.</PageHead>
      <Pills label="Subject" items={[{ href: "/dashboard/practice", text: "All", on: !track }, ...Object.entries(TRACKS).map(([k, text]) => ({ href: filter(k), text, on: track === k }))]} />
      <Stats items={[["Solved here", `${solved.length} of ${list.length}`], ["Points here", solved.reduce((s, c) => s + c.solves[0].points, 0)], ["Finished", `${percent(solved.length, list.length) ?? 0}%`]]} />
      {list.length === 0 && <Empty title="No challenges here yet">Pick another subject.</Empty>}
      {groups.filter((g) => g.items.length).map((g) => (
        <section key={g.name} className="mb-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 className="text-xl font-bold">{g.name}</h2>
            {g.more && <Link href={g.more.href} className={`${linkClass} inline-flex min-h-11 items-center`}>{g.more.text}, see all<span className="sr-only"> {g.name}</span></Link>}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{g.items.map(card)}</ul>
        </section>
      ))}
    </>
  );
}
