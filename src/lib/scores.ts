import "server-only";
import type { Track } from "@prisma/client";
import { db } from "./db";
import { rank } from "./rules";

/** Every active student with their points, ranked. Only students count, and only solved challenges give points. */
export async function studentRanking(filter: { schoolId?: string; track?: Track }) {
  const [people, sums] = await Promise.all([
    db.user.findMany({
      where: { role: "STUDENT", active: true, schoolId: filter.schoolId },
      select: { id: true, name: true, schoolId: true, school: { select: { name: true } } },
    }),
    db.solve.groupBy({
      by: ["userId"],
      where: { user: { schoolId: filter.schoolId, role: "STUDENT", active: true }, challenge: { track: filter.track } },
      _sum: { points: true }, _count: true, _max: { solvedAt: true },
    }),
  ]);
  const by = new Map(sums.map((s) => [s.userId, s]));
  return rank(
    people
      .map((p) => {
        const s = by.get(p.id);
        return { ...p, points: s?._sum.points ?? 0, solved: s?._count ?? 0, last: s?._max.solvedAt?.getTime() ?? 0 };
      })
      .filter((p) => p.solved > 0),
  );
}

/** Progress in published lessons for one person, per trimester. */
export async function lessonProgress(userId: string) {
  const [lessons, done] = await Promise.all([
    db.lesson.findMany({ where: { published: true }, orderBy: [{ trimester: "asc" }, { position: "asc" }], select: { id: true, slug: true, title: true, summary: true, minutes: true, trimester: true } }),
    db.lessonProgress.findMany({ where: { userId }, select: { lessonId: true } }),
  ]);
  const finished = new Set(done.map((d) => d.lessonId));
  return lessons.map((l) => ({ ...l, done: finished.has(l.id) }));
}
