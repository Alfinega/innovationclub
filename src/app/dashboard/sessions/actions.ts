"use server";

import { revalidatePath } from "next/cache";
import type { AttendanceStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { act, audit, Fields, notify, Problem, type Result } from "@/lib/actions";
import { mayUseSchool, STAFF, type Me } from "@/lib/auth";
import { db } from "@/lib/db";
import { CLASSES, showTime } from "@/lib/format";
import { audienceOf } from "@/lib/live";
import { isLive } from "@/lib/live-rules";

const MARKS: AttendanceStatus[] = ["PRESENT", "LATE", "ABSENT", "EXCUSED"];

function audience(data: FormData) {
  const who = data.get("audience");
  const classes = who === "classes" ? CLASSES.filter((c) => data.getAll("classes").includes(c)) : [];
  if (who === "classes" && !classes.length) throw new Problem("Tick at least one class, or choose every student.");
  return { classes, staffOnly: who === "staff" };
}

const details = (f: Fields, data: FormData) => ({
  ...audience(data), agenda: f.opt("agenda", 2000), waitingRoom: f.yes("waitingRoom"),
  title: f.text("title", "Title", 120, 3), startsAt: f.date("startsAt", "Start time"), minutes: f.int("minutes", "Length", 10, 600),
  place: f.opt("place", 120), online: f.yes("online"), recordingUrl: f.link("recordingUrl", "The recording link"),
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
    const s = await db.clubSession.create({ data: { schoolId, ...details(f, data) } });
    const people = (await audienceOf(s)).filter((u) => u !== me.id);
    await notify(people, `${s.staffOnly ? "Staff meeting" : s.online ? "New live class" : "New session"}: ${s.title}`, "/dashboard/sessions", showTime(s.startsAt));
    revalidatePath("/dashboard/sessions");
    return { ok: "Session added." };
  });
}

/** Plans a class for this minute and goes to its page. People are told when staff press Start there. */
export async function openNow(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const schoolId = f.text("schoolId", "School");
    if (!mayUseSchool(me, schoolId)) throw new Problem("That isn't your school.");
    const s = await db.clubSession.create({ data: {
      schoolId, title: f.text("title", "Title", 120, 3), minutes: f.int("minutes", "Length", 10, 600), startsAt: new Date(), online: true, waitingRoom: f.yes("waitingRoom"), ...audience(data),
    } });
    redirect(`/class/${s.id}`);
  });
}

export async function editSession(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const s = await own(me, f.text("sessionId", "Session"));
    if (isLive(s)) throw new Problem("This class is live. End it first, then change its details.");
    await db.clubSession.update({ where: { id: s.id }, data: details(f, data) });
    revalidatePath("/dashboard/sessions", "layout");
    return { ok: "Session saved." };
  });
}

/** Cancelled sessions stay on the list, marked as cancelled, so students can see that nothing takes place. */
export async function cancelSession(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const s = await own(me, f.text("sessionId", "Session"));
    if (s.cancelledAt) throw new Problem("This session is already cancelled.");
    if (s.startedAt) throw new Problem("This class has already been held.");
    const [people] = await Promise.all([
      audienceOf(s),
      db.clubSession.update({ where: { id: s.id }, data: { cancelledAt: new Date() } }),
      audit(me.id, "SESSION_CANCEL", { sessionId: s.id }),
    ]);
    await notify(people.filter((u) => u !== me.id), `Cancelled: ${s.title}`, "/dashboard/sessions", `It was planned for ${showTime(s.startsAt)}.`);
    revalidatePath("/dashboard/sessions", "layout");
    return { ok: "Session cancelled. Everyone it was for has been told." };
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
