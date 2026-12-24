"use server";

import { revalidatePath } from "next/cache";
import { act, audit, notify, Problem, type Result } from "@/lib/actions";
import { mayUseSchool, STAFF } from "@/lib/auth";
import { db } from "@/lib/db";

const KINDS = ["HOMEWORK", "TEST", "PRACTICAL", "PROJECT"] as const;

export async function addAssignment(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const schoolId = f.text("schoolId", "School");
    if (!mayUseSchool(me, schoolId)) throw new Problem("That isn't your school.");
    const opensAt = f.date("opensAt", "Opening time");
    const dueAt = f.date("dueAt", "Due time");
    if (dueAt <= opensAt) throw new Problem("The due time must come after the opening time.");
    const a = await db.assignment.create({
      data: {
        schoolId, opensAt, dueAt, title: f.text("title", "Title", 120, 3), kind: f.one("kind", "a kind", KINDS),
        instructions: f.text("instructions", "Instructions", 8000, 5), maxMarks: f.int("maxMarks", "Marks", 1, 1000),
      },
    });
    const students = await db.student.findMany({ where: { schoolId, status: "ACTIVE" }, select: { userId: true } });
    await notify(students.map((s) => s.userId), `New assignment: ${a.title}`, `/dashboard/assignments/${a.id}`);
    await audit(me.id, "ASSIGNMENT_ADD", { assignmentId: a.id, title: a.title });
    revalidatePath("/dashboard/assignments");
    return { ok: "Assignment added." };
  });
}

export async function handIn(_: Result, data: FormData) {
  return act(["STUDENT"], data, async (me, f) => {
    const now = new Date();
    const a = await db.assignment.findFirst({ where: { id: f.text("assignmentId", "Assignment"), schoolId: me.schoolId ?? "", opensAt: { lte: now } } });
    if (!a || !me.student || me.student.status !== "ACTIVE") throw new Problem("You can't hand in this assignment.");
    const key = { assignmentId_studentId: { assignmentId: a.id, studentId: me.student.id } };
    const before = await db.submission.findUnique({ where: key });
    if (before?.markedAt) throw new Problem("This has been marked, so it can't be changed.");
    if (before && now > a.dueAt) throw new Problem("The due time has passed, so your first version stands.");
    const work = { text: f.text("text", "Your answer", 20_000), link: f.link("link", "The link"), submittedAt: now, late: now > a.dueAt };
    await db.submission.upsert({ where: key, update: work, create: { ...work, assignmentId: a.id, studentId: me.student.id } });
    revalidatePath("/dashboard", "layout");
    return { ok: work.late ? "Handed in, marked as late." : "Handed in. You can change it until the due time." };
  });
}

export async function markWork(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const s = await db.submission.findUnique({ where: { id: f.text("submissionId", "Work") }, include: { assignment: true, student: true } });
    if (!s || !mayUseSchool(me, s.assignment.schoolId)) throw new Problem("That work isn't from your school.");
    const mark = f.int("mark", "The mark", 0, s.assignment.maxMarks);
    await db.submission.update({ where: { id: s.id }, data: { mark, feedback: f.opt("feedback", 4000), markedAt: new Date() } });
    await notify([s.student.userId], `Marked: ${s.assignment.title}`, `/dashboard/assignments/${s.assignmentId}`, `${mark} out of ${s.assignment.maxMarks}`);
    await audit(me.id, "WORK_MARK", { submissionId: s.id, mark, before: s.mark });
    revalidatePath("/dashboard/assignments", "layout");
    return { ok: "Mark saved." };
  });
}
