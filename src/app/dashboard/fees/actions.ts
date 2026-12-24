"use server";

import { revalidatePath } from "next/cache";
import { act, audit, notify, Problem, type Result } from "@/lib/actions";
import { mayUseSchool, STAFF } from "@/lib/auth";
import { db } from "@/lib/db";
import { ugx } from "@/lib/format";
import { feeBalance } from "@/lib/rules";

const MOST = 100_000_000;

export async function addFee(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const schoolId = f.text("schoolId", "School");
    if (!mayUseSchool(me, schoolId)) throw new Problem("That isn't your school.");
    const who = f.text("who", "Who pays");
    const students = await db.student.findMany({ where: { schoolId, status: "ACTIVE", ...(who !== "all" && { id: who }) } });
    if (!students.length) throw new Problem("There is no active student to charge.");
    const fee = { title: f.text("title", "What it's for", 100, 3), amount: f.int("amount", "The amount", 500, MOST), dueOn: f.date("dueOn", "Due day") };
    await db.fee.createMany({ data: students.map((s) => ({ ...fee, studentId: s.id })) });
    await notify(students.map((s) => s.userId), `New club fee: ${fee.title}`, "/dashboard", ugx(fee.amount));
    await audit(me.id, "FEE_ADD", { title: fee.title, amount: fee.amount, students: students.length });
    revalidatePath("/dashboard/fees");
    return { ok: `Fee added for ${students.length} ${students.length === 1 ? "student" : "students"}.` };
  });
}

export async function recordPayment(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const feeId = f.text("feeId", "Fee");
    const amount = f.int("amount", "The amount", 1, MOST);
    const paidOn = f.date("paidOn", "The day it was paid");
    if (paidOn > new Date()) throw new Problem("The day it was paid can't be in the future.");
    const method = f.one("method", "how it was paid", ["CASH", "MOBILE_MONEY", "BANK"] as const);
    const reference = f.opt("reference", 80);
    // Runs one at a time for each fee, so two people can't both record the last payment.
    const userId = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "club"."fees" WHERE id = ${feeId} FOR UPDATE`;
      const fee = await tx.fee.findUnique({ where: { id: feeId }, include: { payments: true, student: true } });
      if (!fee || !mayUseSchool(me, fee.student.schoolId)) throw new Problem("That fee isn't from your school.");
      const left = feeBalance(fee);
      if (amount > left) throw new Problem(left > 0 ? `Only ${ugx(left)} is left to pay on this fee.` : "This fee is already paid.");
      await tx.payment.create({ data: { feeId, amount, method, reference, paidOn, recordedById: me.id } });
      return fee.student.userId;
    });
    await notify([userId], "Payment recorded", "/dashboard", ugx(amount));
    await audit(me.id, "PAYMENT_RECORD", { feeId, amount, method });
    revalidatePath("/dashboard/fees");
    return { ok: `${ugx(amount)} recorded.` };
  });
}

export async function cancelPayment(_: Result, data: FormData) {
  return act(STAFF, data, async (me, f) => {
    const p = await db.payment.findUnique({ where: { id: f.text("paymentId", "Payment") }, include: { fee: { include: { student: true } } } });
    if (!p || !mayUseSchool(me, p.fee.student.schoolId)) throw new Problem("That payment isn't from your school.");
    await db.payment.updateMany({ where: { id: p.id, cancelledAt: null }, data: { cancelledAt: new Date() } });
    await audit(me.id, "PAYMENT_CANCEL", { paymentId: p.id, amount: p.amount });
    revalidatePath("/dashboard/fees");
    return {};
  });
}
