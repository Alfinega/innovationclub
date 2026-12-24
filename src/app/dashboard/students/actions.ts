"use server";

import { revalidatePath } from "next/cache";
import { freeUsername, freshInvite } from "@/lib/accounts";
import { act, audit, Fields, Problem, type Result } from "@/lib/actions";
import { mayUseSchool, STAFF, type Me } from "@/lib/auth";
import { db } from "@/lib/db";
import { CLASSES } from "@/lib/format";

async function own(me: Me, id: string) {
  const s = await db.student.findUnique({ where: { id }, include: { user: true, school: true } });
  if (!s || !mayUseSchool(me, s.schoolId)) throw new Problem("That student isn't from your school.");
  return s;
}

const details = (f: Fields) => ({
  firstName: f.text("firstName", "First name", 60, 2), lastName: f.text("lastName", "Last name", 60, 2), otherNames: f.opt("otherNames", 80),
  className: f.one("className", "a class", CLASSES), stream: f.opt("stream", 40), gender: f.opt("gender", 10),
  phone: f.opt("phone", 20), email: f.opt("email", 120)?.toLowerCase() ?? null, innovation: f.yes("innovation"), ai: f.yes("ai"),
});

/** Makes the student active with their own sign-in, and returns the one-time code to hand over. */
async function openAccount(me: Me, student: { id: string; schoolId: string; firstName: string; lastName: string; userId: string | null }) {
  const { code, data } = freshInvite();
  const name = `${student.firstName} ${student.lastName}`;
  const user = student.userId
    ? await db.user.update({ where: { id: student.userId }, data: { ...data, active: true, failedLogins: 0, lockedUntil: null } })
    : await db.user.create({ data: { ...data, name, username: await freeUsername(name), role: "STUDENT", schoolId: student.schoolId, student: { connect: { id: student.id } } } });
  await db.student.update({ where: { id: student.id }, data: { status: "ACTIVE" } });
  await audit(me.id, "STUDENT_CODE", { studentId: student.id });
  return { username: user.username, code };
}

export async function addStudent(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const school = await db.school.findUnique({ where: { id: f.text("schoolId", "School") } });
    if (!school || !mayUseSchool(me, school.id)) throw new Problem("That isn't your school.");
    if (!school.approvedAt) throw new Problem("The club admin has to approve this school first.");
    const student = await db.student.create({ data: { ...details(f), schoolId: school.id } });
    const code = await openAccount(me, student);
    revalidatePath("/dashboard", "layout");
    return { ok: `${student.firstName} is in the club.`, code: [code] };
  });
}

export async function editStudent(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const s = await own(me, f.text("studentId", "Student"));
    const next = details(f);
    await db.student.update({ where: { id: s.id }, data: next });
    if (s.userId) await db.user.update({ where: { id: s.userId }, data: { name: `${next.firstName} ${next.lastName}` } });
    await audit(me.id, "STUDENT_EDIT", { studentId: s.id });
    revalidatePath("/dashboard/students", "layout");
    return { ok: "Details saved." };
  });
}

export async function acceptStudents(_: Result, data: FormData) {
  return act(STAFF, data, async (me) => {
    const ids = data.getAll("id").map(String).slice(0, 100);
    if (!ids.length) throw new Problem("Tick at least one student.");
    const code = [];
    for (const id of ids) {
      const s = await own(me, id);
      if (!s.school.approvedAt) throw new Problem("The club admin has to approve this school first.");
      if (s.status === "PENDING") code.push(await openAccount(me, s));
    }
    revalidatePath("/dashboard", "layout");
    return { ok: `${code.length} accepted.`, code };
  });
}

export async function newStudentCode(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const s = await own(me, f.text("studentId", "Student"));
    if (!s.school.approvedAt) throw new Problem("The club admin has to approve this school first.");
    const code = await openAccount(me, s);
    revalidatePath("/dashboard/students", "layout");
    return { ok: "New code ready.", code: [code] };
  });
}

/** Nothing is deleted: marks, attendance and payments stay with the record. */
export async function markLeft(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const s = await own(me, f.text("studentId", "Student"));
    await db.student.update({ where: { id: s.id }, data: { status: "LEFT" } });
    if (s.userId) {
      await db.user.update({ where: { id: s.userId }, data: { active: false, inviteHash: null } });
      await db.authSession.deleteMany({ where: { userId: s.userId } });
    }
    await audit(me.id, "STUDENT_LEFT", { studentId: s.id });
    revalidatePath("/dashboard", "layout");
    return { ok: "Marked as left. Their sign-in is off and their record is kept." };
  });
}
