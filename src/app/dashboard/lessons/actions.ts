"use server";

import { revalidatePath } from "next/cache";
import { act, Problem, type Result } from "@/lib/actions";
import { db } from "@/lib/db";

async function openLesson(id: string) {
  const lesson = await db.lesson.findFirst({ where: { id, published: true } });
  if (!lesson) throw new Problem("That lesson is no longer available.");
  return lesson;
}

export async function setFinished(_: Result, data: FormData) {
  return act([], data, async (me, f) => {
    const lesson = await openLesson(f.text("lessonId", "Lesson"));
    const key = { userId: me.id, lessonId: lesson.id };
    if (f.opt("undo")) await db.lessonProgress.deleteMany({ where: key });
    else await db.lessonProgress.upsert({ where: { userId_lessonId: key }, update: {}, create: key });
    revalidatePath("/dashboard", "layout");
    return {};
  });
}

export async function saveNote(_: Result, data: FormData) {
  return act([], data, async (me, f) => {
    const lesson = await openLesson(f.text("lessonId", "Lesson"));
    const key = { userId: me.id, lessonId: lesson.id };
    const body = f.opt("body", 5000);
    if (body) await db.lessonNote.upsert({ where: { userId_lessonId: key }, update: { body }, create: { ...key, body } });
    else await db.lessonNote.deleteMany({ where: key });
    return { ok: "Notes saved." };
  });
}
