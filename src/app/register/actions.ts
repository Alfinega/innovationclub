"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { db } from "@/lib/db";
import { Fields, Problem, notify, type Result } from "@/lib/actions";
import { CLASSES } from "@/lib/format";
import { slugify } from "@/lib/rules";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[0-9+()\-\s]{7,20}$/;

export async function register(_: Result, data: FormData): Promise<Result> {
  // People never see this box. A program that fills in every box gives itself away.
  if (data.get("website")) redirect("/register/done");
  try {
    const f = new Fields(data);
    const firstName = f.text("firstName", "First name", 60, 2);
    const lastName = f.text("lastName", "Last name", 60, 2);
    const className = f.one("className", "your class", CLASSES);
    const schoolName = f.text("school", "School name", 120, 3);
    const email = f.opt("email")?.toLowerCase() ?? null;
    const phone = f.opt("phone", 20);
    if (email && !EMAIL.test(email)) throw new Problem("Check the email address.");
    if (phone && !PHONE.test(phone)) throw new Problem("Check the phone number.");
    if (!f.yes("agree")) throw new Problem("Please agree to the terms of participation.");
    const slug = slugify(schoolName);
    if (!slug) throw new Problem("The school name needs letters or numbers.");

    const school =
      (await db.school.findFirst({ where: { OR: [{ slug }, { name: { equals: schoolName, mode: "insensitive" } }] } })) ??
      (await db.school.upsert({ where: { slug }, update: {}, create: { name: schoolName, slug } }));

    const same = await db.student.findFirst({
      where: {
        schoolId: school.id, className, status: "PENDING",
        firstName: { equals: firstName, mode: "insensitive" }, lastName: { equals: lastName, mode: "insensitive" },
      },
    });
    if (!same) {
      const day = f.opt("boarding");
      await db.student.create({
        data: {
          schoolId: school.id, firstName, lastName, className, email, phone,
          otherNames: f.opt("otherNames", 80), gender: f.opt("gender", 10), stream: f.opt("stream", 40),
          boarding: day === "yes" ? true : day === "no" ? false : null, termJoined: f.opt("termJoined", 10),
          innovation: f.yes("innovation"), ai: f.yes("ai"),
        },
      });
      const staff = await db.user.findMany({
        where: { active: true, OR: [{ schoolId: school.id, role: { in: ["PATRON", "OPERATOR"] } }, ...(school.approvedAt ? [] : [{ role: "ADMIN" as const }])] },
        select: { id: true },
      });
      await notify(staff.map((s) => s.id), "A new student has registered", "/dashboard/students?show=PENDING");
    }
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof Problem) return { error: err.message };
    console.error("[register]", err);
    return { error: "We couldn't save your registration just now. Please try again in a few minutes." };
  }
  redirect("/register/done");
}
