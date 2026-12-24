"use server";

import { revalidatePath } from "next/cache";
import { act, audit, notify, Problem, type Result } from "@/lib/actions";
import { mayUseSchool, STAFF } from "@/lib/auth";
import { db } from "@/lib/db";

export async function addToTeam(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const c = await db.competition.findUnique({ where: { id: f.text("competitionId", "Competition") } });
    const s = await db.student.findUnique({ where: { id: f.text("studentId", "Student") } });
    if (!c || !s || s.status !== "ACTIVE" || !mayUseSchool(me, s.schoolId)) throw new Problem("Choose one of your active students.");
    if (!c.open) throw new Problem("Entries for this competition are closed.");
    const category = f.one("category", "a category", c.categories);
    const clash = await db.teamEntry.findFirst({ where: { competitionId: c.id, OR: [{ studentId: s.id }, { schoolId: s.schoolId, category }] }, include: { student: true } });
    if (clash) throw new Problem(clash.studentId === s.id ? `${s.firstName} is already on the team for ${clash.category}.` : `${clash.student.firstName} ${clash.student.lastName} already holds ${category}. Remove them first.`);
    await db.teamEntry.create({ data: { competitionId: c.id, schoolId: s.schoolId, studentId: s.id, category } });
    await notify([s.userId], `You're on the team for ${c.name}`, undefined, category);
    revalidatePath("/dashboard/teams");
    return { ok: `${s.firstName} is on the team for ${category}.` };
  });
}

const entry = async (id: string) => db.teamEntry.findUnique({ where: { id }, include: { competition: true } });

export async function setEntry(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const e = await entry(f.text("entryId", "Entry"));
    if (!e || !mayUseSchool(me, e.schoolId)) throw new Problem("That entry isn't from your school.");
    const status = f.one("status", "a state", ["SELECTED", "CONFIRMED", "QUALIFIED", "OUT"] as const);
    await db.teamEntry.update({ where: { id: e.id }, data: { status } });
    await audit(me.id, "TEAM_STATUS", { entryId: e.id, from: e.status, to: status });
    revalidatePath("/dashboard/teams");
    return { ok: "Saved." };
  });
}

export async function removeEntry(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const e = await entry(f.text("entryId", "Entry"));
    if (!e || !mayUseSchool(me, e.schoolId)) throw new Problem("That entry isn't from your school.");
    if (!e.competition.open) throw new Problem("Entries for this competition are closed.");
    await db.teamEntry.delete({ where: { id: e.id } });
    await audit(me.id, "TEAM_REMOVE", { competitionId: e.competitionId, studentId: e.studentId, category: e.category });
    revalidatePath("/dashboard/teams");
    return {};
  });
}
