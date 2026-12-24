import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { newToken, sha256 } from "./secrets";

const COOKIE = "ic_session";
const DAYS = 14;

export async function startSession(userId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + DAYS * 86400_000);
  await db.authSession.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  await db.authSession.create({ data: { id: sha256(token), userId, expiresAt } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.authSession.deleteMany({ where: { id: sha256(token) } });
  jar.delete(COOKIE);
}

/** Read from the database on every request, so switching an account off works at once. */
export const currentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.authSession.findUnique({
    where: { id: sha256(token) },
    include: { user: { include: { school: true, student: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active) return null;
  return session.user;
});

export type Me = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

/** Every page and every action calls this itself; none relies on another layer having checked. */
export async function requireUser(...roles: Role[]): Promise<Me> {
  const me = await currentUser();
  if (!me) redirect("/login");
  if (roles.length && !roles.includes(me.role)) redirect("/dashboard/denied");
  return me;
}

export const STAFF: Role[] = ["ADMIN", "OPERATOR", "PATRON"];
export const isStaff = (me: Me) => me.role !== "STUDENT";

/** The one school a staff page works on: their own, or the one an admin has picked. */
export async function schoolInScope(me: Me, picked?: string) {
  if (me.role !== "ADMIN") return me.school;
  return picked
    ? db.school.findUnique({ where: { id: picked } })
    : db.school.findFirst({ where: { approvedAt: { not: null } }, orderBy: { name: "asc" } });
}

/** Refuses a record of another school, whatever id a form sends. */
export const mayUseSchool = (me: Me, schoolId: string | null) =>
  me.role === "ADMIN" || (isStaff(me) && me.schoolId !== null && me.schoolId === schoolId);
