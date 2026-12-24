"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { act, notify, Problem, type Result } from "@/lib/actions";
import { mayUseSchool, type Me } from "@/lib/auth";
import { db } from "@/lib/db";

const KINDS = ["QUESTION", "SESSION", "PROBLEM", "IDEA"] as const;

async function helpers(schoolId: string | null, except: string) {
  const staff = await db.user.findMany({ where: { active: true, id: { not: except }, OR: [...(schoolId ? [{ schoolId, role: { in: ["PATRON" as const, "OPERATOR" as const] } }] : []), { role: "ADMIN" }] }, select: { id: true, role: true } });
  const local = staff.filter((s) => s.role !== "ADMIN");
  // Admins are told only when the school has nobody else to answer.
  return (local.length ? local : staff).map((s) => s.id);
}

export async function ask(_: Result, data: FormData) {
  return act([], data, async (me, f) => {
    const r = await db.supportRequest.create({
      data: { userId: me.id, schoolId: me.schoolId, kind: f.one("kind", "what this is about", KINDS), subject: f.text("subject", "Subject", 120, 3), messages: { create: { userId: me.id, body: f.text("body", "Message", 5000, 5) } } },
    });
    await notify(await helpers(me.schoolId, me.id), `New question: ${r.subject}`, `/dashboard/support/${r.id}`);
    redirect(`/dashboard/support/${r.id}`);
  });
}

async function reachable(me: Me, id: string) {
  const r = await db.supportRequest.findUnique({ where: { id } });
  if (!r || (r.userId !== me.id && !mayUseSchool(me, r.schoolId))) throw new Problem("That question isn't yours to open.");
  return r;
}

export async function reply(_: Result, data: FormData) {
  return act([], data, async (me, f) => {
    const r = await reachable(me, f.text("requestId", "Question"));
    if (r.status === "CLOSED") throw new Problem("This question is closed. Ask a new one if you need more help.");
    const mine = r.userId === me.id;
    await db.$transaction([
      db.supportMessage.create({ data: { requestId: r.id, userId: me.id, body: f.text("body", "Message", 5000) } }),
      db.supportRequest.update({ where: { id: r.id }, data: { status: mine ? "OPEN" : "ANSWERED" } }),
    ]);
    await notify(mine ? await helpers(r.schoolId, me.id) : [r.userId], `New reply: ${r.subject}`, `/dashboard/support/${r.id}`);
    revalidatePath("/dashboard/support", "layout");
    return { ok: "Sent." };
  });
}

export async function close(_: Result, data: FormData) {
  return act([], data, async (me, f) => {
    const r = await reachable(me, f.text("requestId", "Question"));
    await db.supportRequest.update({ where: { id: r.id }, data: { status: "CLOSED" } });
    revalidatePath("/dashboard/support", "layout");
    return { ok: "Closed." };
  });
}
