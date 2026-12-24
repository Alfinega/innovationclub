"use server";

import { revalidatePath } from "next/cache";
import type { Role } from "@prisma/client";
import { freeUsername, freshInvite } from "@/lib/accounts";
import { act, audit, Problem, type Result } from "@/lib/actions";
import type { Me } from "@/lib/auth";
import { db } from "@/lib/db";

const WHO: Role[] = ["ADMIN", "OPERATOR"];

/** An operator looks after the patrons of their own school. Only an admin touches anyone else. */
async function staffMember(me: Me, id: string) {
  const u = await db.user.findUnique({ where: { id } });
  const mine = me.role === "ADMIN" || (u?.role === "PATRON" && u.schoolId === me.schoolId);
  if (!u || u.role === "STUDENT" || !mine) throw new Problem("You can't change that account.");
  return u;
}

export async function addPerson(_: Result, data: FormData) {
  return act(WHO, data, async (me, f) => {
    const role = me.role === "ADMIN" ? f.one("role", "a role", ["PATRON", "OPERATOR", "ADMIN"] as const) : "PATRON";
    const schoolId = role === "ADMIN" ? null : me.role === "ADMIN" ? f.text("schoolId", "A school for this role") : me.schoolId;
    if (schoolId && !(await db.school.findFirst({ where: { id: schoolId, approvedAt: { not: null } } }))) throw new Problem("Choose an approved school.");
    const name = f.text("name", "Name", 120, 3);
    const email = f.opt("email", 120)?.toLowerCase() ?? null;
    const { code, data: invite } = freshInvite();
    const u = await db.user.create({ data: { ...invite, name, email, role, schoolId, username: await freeUsername(name) } });
    await audit(me.id, "PERSON_ADD", { userId: u.id, role });
    revalidatePath("/dashboard/people");
    return { ok: `${name} added.`, code: [{ username: u.username, code }] };
  });
}

export async function newCode(_: Result, data: FormData) {
  return act(WHO, data, async (me, f) => {
    const u = await staffMember(me, f.text("userId", "Person"));
    if (!u.active) throw new Problem("Switch the account on first.");
    const { code, data: invite } = freshInvite();
    await db.user.update({ where: { id: u.id }, data: { ...invite, failedLogins: 0, lockedUntil: null } });
    await audit(me.id, "PERSON_CODE", { userId: u.id });
    return { ok: "New code ready.", code: [{ username: u.username, code }] };
  });
}

export async function setActive(_: Result, data: FormData) {
  return act(WHO, data, async (me, f) => {
    const u = await staffMember(me, f.text("userId", "Person"));
    if (u.id === me.id) throw new Problem("You can't switch off your own account.");
    if (u.active && u.role === "ADMIN" && (await db.user.count({ where: { role: "ADMIN", active: true, passwordHash: { not: null }, id: { not: u.id } } })) === 0)
      throw new Problem("This is the last admin who can sign in. Add another one first.");
    await db.user.update({ where: { id: u.id }, data: { active: !u.active, ...(u.active && { inviteHash: null }) } });
    if (u.active) await db.authSession.deleteMany({ where: { userId: u.id } });
    await audit(me.id, u.active ? "PERSON_OFF" : "PERSON_ON", { userId: u.id });
    revalidatePath("/dashboard/people");
    return { ok: u.active ? "Switched off. They are signed out everywhere." : "Switched on." };
  });
}
