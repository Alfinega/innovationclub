import type { Metadata } from "next";
import type { Track } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { TRACKS } from "@/lib/format";
import { publicName } from "@/lib/rules";
import { studentRanking } from "@/lib/scores";
import { PageHead, Pills, Stats, Table } from "@/components/ui";

export const metadata: Metadata = { title: "Leaderboard" };
const VIEWS = { school: "My school", all: "All schools", schools: "School against school" };
const SHOWN = 50;

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ view?: string; track?: string }> }) {
  const me = await requireUser();
  const q = await searchParams;
  const track = q.track && q.track in TRACKS ? (q.track as Track) : undefined;
  const views = me.schoolId ? VIEWS : { all: VIEWS.all, schools: VIEWS.schools };
  const view = q.view && q.view in views ? q.view : Object.keys(views)[0];
  const rows = await studentRanking({ track, schoolId: view === "school" ? me.schoolId! : undefined });
  const href = (v: string, t?: string) => `/dashboard/leaderboard?view=${v}${t ? `&track=${t}` : ""}`;

  const schools = new Map<string, { name: string; points: number; learners: number }>();
  for (const r of rows) {
    const s = schools.get(r.schoolId ?? "") ?? { name: r.school?.name ?? "No school", points: 0, learners: 0 };
    schools.set(r.schoolId ?? "", { name: s.name, points: s.points + r.points, learners: s.learners + 1 });
  }
  const mine = rows.find((r) => r.id === me.id);
  const shown = rows.slice(0, SHOWN);
  if (mine && !shown.includes(mine)) shown.push(mine);

  return (
    <>
      <PageHead title="Leaderboard" label={views[view as keyof typeof views]!}>Places come from challenges you solve. If two people have the same points, the one who got there first is ahead. Other students see your first name and one initial.</PageHead>
      <Pills label="View" items={Object.entries(views).map(([v, text]) => ({ href: href(v, track), text, on: v === view }))} />
      <Pills label="Subject" items={[{ href: href(view), text: "All subjects", on: !track }, ...Object.entries(TRACKS).map(([t, text]) => ({ href: href(view, t), text, on: t === track }))]} />
      <Stats items={[["Students with points", rows.length], ["Points", rows.reduce((s, r) => s + r.points, 0).toLocaleString("en")], ["Challenges solved", rows.reduce((s, r) => s + r.solved, 0)], ...(me.role === "STUDENT" ? [["Your place", mine ? `#${mine.place}` : "None yet"] as [string, string]] : [])]} />
      {view === "schools" ? (
        <Table head={["Place", "School", "Points", "Students"]} empty="No points yet" rows={[...schools].sort((a, b) => b[1].points - a[1].points).map(([id, s], i) => ({ key: id, cells: [`#${i + 1}`, s.name, s.points, s.learners] }))} />
      ) : (
        <Table head={["Place", "Student", ...(view === "all" ? ["School"] : []), "Points", "Solved"]} empty="No points yet" rows={shown.map((r) => ({
          key: r.id,
          cells: [`#${r.place}`, <span key="n" className={r.id === me.id ? "font-medium text-brand-text" : ""}>{r.id === me.id ? `${r.name} (you)` : me.role === "STUDENT" || r.schoolId !== me.schoolId && me.role !== "ADMIN" ? publicName(r.name) : r.name}</span>, ...(view === "all" ? [r.school?.name ?? ""] : []), r.points, r.solved],
        }))} />
      )}
    </>
  );
}
