import "server-only";
import { db } from "./db";
import { percent, READY } from "./rules";
import { lessonProgress } from "./scores";

/** What a certificate rests on: lessons finished, sessions attended and marks earned. */
export async function readiness(student: { id: string; userId: string | null }) {
  const [lessons, attendance, work] = await Promise.all([
    student.userId ? lessonProgress(student.userId) : [],
    db.attendance.findMany({ where: { studentId: student.id, status: { not: "EXCUSED" } }, include: { session: { select: { title: true, startsAt: true } } }, orderBy: { session: { startsAt: "desc" } } }),
    db.submission.findMany({ where: { studentId: student.id, mark: { not: null } }, include: { assignment: { select: { id: true, title: true, maxMarks: true } } }, orderBy: { markedAt: "desc" } }),
  ]);
  const came = attendance.filter((a) => a.status !== "ABSENT").length;
  const checks = [
    { name: "Lessons finished", value: percent(lessons.filter((l) => l.done).length, lessons.length), need: READY.lessons },
    { name: "Sessions attended", value: percent(came, attendance.length), need: READY.attendance },
    { name: "Average mark", value: percent(work.reduce((s, w) => s + w.mark!, 0), work.reduce((s, w) => s + w.assignment.maxMarks, 0)), need: READY.marks },
  ];
  return { lessons, attendance, work, checks, ready: checks.every((c) => (c.value ?? 0) >= c.need) };
}
