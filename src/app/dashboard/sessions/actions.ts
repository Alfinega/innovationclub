"use server";

import { revalidatePath } from "next/cache";
import type { AttendanceStatus } from "@prisma/client";
import { act, audit, Fields, notify, Problem, type Result } from "@/lib/actions";
import { mayUseSchool, STAFF, type Me } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime } from "@/lib/format";

const MARKS: AttendanceStatus[] = ["PRESENT", "LATE", "ABSENT", "EXCUSED"];

const details = (f: Fields) => ({
  title: f.text("title", "Title", 120, 3), startsAt: f.date("startsAt", "Start time"), minutes: f.int("minutes", "Length", 10, 600),
  place: f.opt("place", 120), joinUrl: f.link("joinUrl", "The joining link"), recordingUrl: f.link("recordingUrl", "The recording link"),
});

async function own(me: Me, id: string) {
  const s = await db.clubSession.findUnique({ where: { id } });
  if (!s || !mayUseSchool(me, s.schoolId)) throw new Problem("That session isn't from your school.");
  return s;
}

export async function addSession(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const schoolId = f.text("schoolId", "School");
    if (!mayUseSchool(me, schoolId)) throw new Problem("That isn't your school.");
    const s = await db.clubSession.create({ data: { schoolId, ...details(f) } });
    const students = await db.student.findMany({ where: { schoolId, status: "ACTIVE" }, select: { userId: true } });
    await notify(students.map((x) => x.userId), `New session: ${s.title}`, "/dashboard/sessions", showTime(s.startsAt));
    revalidatePath("/dashboard/sessions");
    return { ok: "Session added." };
  });
}

export async function editSession(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const s = await own(me, f.text("sessionId", "Session"));
    await db.clubSession.update({ where: { id: s.id }, data: details(f) });
    revalidatePath("/dashboard/sessions", "layout");
    return { ok: "Session saved." };
  });
}

export async function saveRegister(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const s = await own(me, f.text("sessionId", "Session"));
    const students = await db.student.findMany({ where: { schoolId: s.schoolId }, select: { id: true } });
    // Only this school's students are read from the form, whatever else it holds.
    const marks = students.flatMap(({ id }) => {
      const status = data.get(`s-${id}`) as AttendanceStatus;
      return MARKS.includes(status) ? [{ sessionId: s.id, studentId: id, status }] : [];
    });
    if (!marks.length) throw new Problem("Mark at least one student first.");
    await db.$transaction([
      db.attendance.deleteMany({ where: { sessionId: s.id, studentId: { in: marks.map((m) => m.studentId) } } }),
      db.attendance.createMany({ data: marks }),
    ]);
    await audit(me.id, "REGISTER_SAVE", { sessionId: s.id, marked: marks.length });
    revalidatePath("/dashboard/sessions", "layout");
    return { ok: `Register saved for ${marks.length} students.` };
  });
}
