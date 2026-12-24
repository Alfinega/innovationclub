import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Lock } from "lucide-react";
import type { Track } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRACKS, words } from "@/lib/format";
import { POINTS, codeLanguage, percent } from "@/lib/rules";
import { Badge, Empty, PageHead, Pills, Stats, type Tone } from "@/components/ui";

export const metadata: Metadata = { title: "Practice" };
const LEVEL: Record<string, Tone> = { EASY: "good", MEDIUM: "gold", HARD: "bad" };

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ track?: string }> }) {
  const me = await requireUser();
  const picked = (await searchParams).track;
  const track = picked && picked in TRACKS ? (picked as Track) : undefined;
  const [all, finished] = await Promise.all([
    db.challenge.findMany({
      where: { published: true },
      orderBy: [{ track: "asc" }, { difficulty: "asc" }, { createdAt: "asc" }],
      select: { id: true, slug: true, title: true, track: true, difficulty: true, kind: true, lessonId: true, lesson: { select: { title: true, slug: true } }, solves: { where: { userId: me.id } }, _count: { select: { solves: true } } },
    }),
    db.lessonProgress.findMany({ where: { userId: me.id }, select: { lessonId: true } }),
  ]);
  const open = new Set(finished.map((f) => f.lessonId));
  const list = all.filter((c) => !track || c.track === track);
  const solved = list.filter((c) => c.solves.length);
  return (
    <>
      <PageHead label="Practice" title="Solve, score, repeat">Easy pays {POINTS.EASY} points, medium {POINTS.MEDIUM} and hard {POINTS.HARD}. Code pays in full however many tries it takes. A quiz pays half on the second try and nothing after that.</PageHead>
      <Stats items={[["Solved here", `${solved.length} of ${list.length}`], ["Points here", solved.reduce((s, c) => s + c.solves[0].points, 0)], ["Finished", `${percent(solved.length, list.length) ?? 0}%`]]} />
      <Pills label="Subject" items={[{ href: "/dashboard/practice", text: "All", on: !track }, ...Object.entries(TRACKS).map(([k, text]) => ({ href: `/dashboard/practice?track=${k}`, text, on: track === k }))]} />
      {list.length === 0 && <Empty title="No challenges here yet">Pick another subject.</Empty>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => {
          const locked = me.role === "STUDENT" && c.lessonId !== null && !open.has(c.lessonId);
          const body = (
            <>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-medium">{c.title}</h2>
                {c.solves.length ? <CheckCircle2 size={18} className="shrink-0 text-good" aria-label="Solved" /> : locked && <Lock size={16} className="shrink-0 text-ink-faint" aria-label="Locked" />}
              </div>
              <p className="mt-3 flex flex-wrap gap-1.5"><Badge tone={LEVEL[c.difficulty]}>{words(c.difficulty)}, {POINTS[c.difficulty]} points</Badge><Badge>{TRACKS[c.track]}</Badge><Badge>{c.kind === "CODE" ? `Write ${codeLanguage(c.track)}` : "Quiz"}</Badge></p>
              <p className="mt-3 text-xs text-ink-faint">{locked ? `Finish "${c.lesson!.title}" to open this` : `Solved by ${c._count.solves}`}</p>
            </>
          );
          return <li key={c.id}><Link href={locked ? `/dashboard/lessons/${c.lesson!.slug}` : `/dashboard/practice/${c.slug}`} className={`block h-full rounded-xl border border-line bg-surface p-4 hover:border-ink-faint ${locked ? "opacity-70" : ""}`}>{body}</Link></li>;
        })}
      </ul>
    </>
  );
}
