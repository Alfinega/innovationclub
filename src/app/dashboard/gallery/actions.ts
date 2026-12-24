"use server";

import { revalidatePath } from "next/cache";
import { act, audit, Problem, type Result } from "@/lib/actions";
import { db } from "@/lib/db";

export async function addProject(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const url = f.link("url", "The project link");
    if (!url) throw new Problem("Add the project's link.");
    const p = await db.galleryProject.create({ data: { url, title: f.text("title", "Title", 120, 3), description: f.opt("description", 400), trimester: f.int("trimester", "Trimester", 1, 6), studentNames: f.text("studentNames", "Students", 200, 2), schoolId: f.text("schoolId", "School") } });
    await audit(me.id, "PROJECT_ADD", { projectId: p.id, title: p.title });
    revalidatePath("/projects");
    revalidatePath("/dashboard/gallery");
    return { ok: "Added. It now shows on the public Projects page." };
  });
}

export async function removeProject(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const p = await db.galleryProject.delete({ where: { id: f.text("projectId", "Project") } });
    await audit(me.id, "PROJECT_REMOVE", { title: p.title, url: p.url });
    revalidatePath("/projects");
    revalidatePath("/dashboard/gallery");
    return {};
  });
}
