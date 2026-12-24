"use server";

import { revalidatePath } from "next/cache";
import { act, Problem, type Result } from "@/lib/actions";
import { db } from "@/lib/db";

export async function toggleSaved(_: Result, data: FormData) {
  return act([], data, async (me, f) => {
    const key = { userId: me.id, resourceId: f.text("resourceId", "Resource") };
    const { count } = await db.savedResource.deleteMany({ where: key });
    if (!count) await db.savedResource.create({ data: key });
    revalidatePath("/dashboard/library");
    return {};
  });
}

export async function addResource(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (_me, f) => {
    const url = f.link("url", "The link");
    if (!url) throw new Problem("Add the link.");
    await db.resource.create({ data: { url, title: f.text("title", "Title", 150), author: f.opt("author", 150), category: f.text("category", "Subject", 40), summary: f.text("summary", "Summary", 400) } });
    revalidatePath("/dashboard/library");
    return { ok: "Added to the library." };
  });
}

export async function removeResource(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (_me, f) => {
    await db.resource.deleteMany({ where: { id: f.text("resourceId", "Resource") } });
    revalidatePath("/dashboard/library");
    return {};
  });
}
