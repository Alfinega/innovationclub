"use server";

import { revalidatePath } from "next/cache";
import { act, audit, Problem, type Result } from "@/lib/actions";
import { db } from "@/lib/db";
import { slugify } from "@/lib/rules";

export async function addSchool(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const name = f.text("name", "School name", 120, 3);
    const slug = slugify(name);
    if (!slug) throw new Problem("The name needs letters or numbers.");
    const same = await db.school.findFirst({ where: { OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }] } });
    if (same) throw new Problem(`${same.name} is already on the list.`);
    const s = await db.school.create({ data: { name, slug, district: f.opt("district", 80), checkedAt: new Date() } });
    await audit(me.id, "SCHOOL_ADD", { schoolId: s.id, name });
    revalidatePath("/dashboard", "layout");
    return { ok: `${name} added.` };
  });
}

/** The short name never changes, because it is how registrations find their school. */
export async function editSchool(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const id = f.text("schoolId", "School");
    const next = { name: f.text("name", "School name", 120, 3), district: f.opt("district", 80) };
    await db.school.update({ where: { id }, data: next });
    await audit(me.id, "SCHOOL_EDIT", { schoolId: id, ...next });
    revalidatePath("/dashboard", "layout");
    return { ok: "Saved." };
  });
}

export async function checkSchool(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const id = f.text("schoolId", "School");
    await db.school.update({ where: { id }, data: { checkedAt: new Date() } });
    await audit(me.id, "SCHOOL_CHECK", { schoolId: id });
    revalidatePath("/dashboard", "layout");
    return { ok: "Marked as checked." };
  });
}

/** For a school typed twice under two names: its students move to the right one. */
export async function mergeSchool(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const from = await db.school.findUnique({
      where: { id: f.text("schoolId", "School") },
      include: { _count: { select: { users: { where: { role: { not: "STUDENT" } } }, assignments: true, sessions: true, entries: true, projects: true, support: true } } },
    });
    const into = await db.school.findUnique({ where: { id: f.text("intoId", "The school to move them to") } });
    if (!from || !into || from.id === into.id) throw new Problem("Choose the school these students belong to.");
    if (Object.values(from._count).some(Boolean)) throw new Problem("This school already has staff or club work, so it can't be merged here.");
    await db.$transaction([
      db.student.updateMany({ where: { schoolId: from.id }, data: { schoolId: into.id } }),
      db.user.updateMany({ where: { schoolId: from.id }, data: { schoolId: into.id } }),
      db.school.delete({ where: { id: from.id } }),
      db.auditLog.create({ data: { userId: me.id, action: "SCHOOL_MERGE", detail: { from: from.name, into: into.name } } }),
    ]);
    revalidatePath("/dashboard", "layout");
    return { ok: `Moved to ${into.name}.` };
  });
}
