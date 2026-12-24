"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { act, audit, Fields, Problem, type Result } from "@/lib/actions";
import { db } from "@/lib/db";
import { TRACKS } from "@/lib/format";
import { codeLanguage, slugify, type Case } from "@/lib/rules";

async function freeSlug(title: string, taken: (slug: string) => Promise<unknown>) {
  const base = slugify(title).slice(0, 60) || "item";
  let slug = base;
  for (let n = 2; await taken(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function saveLesson(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const id = f.opt("lessonId");
    const lesson = {
      title: f.text("title", "Title", 120, 3), summary: f.text("summary", "Summary", 300), body: f.text("body", "The lesson", 50_000, 20),
      trimester: f.int("trimester", "Trimester", 1, 6), position: f.int("position", "Position", 1, 500), minutes: f.int("minutes", "Minutes", 1, 600),
      videoUrl: f.link("videoUrl", "The video link"), published: f.yes("published"),
    };
    const saved = id
      ? await db.lesson.update({ where: { id }, data: lesson })
      : await db.lesson.create({ data: { ...lesson, slug: await freeSlug(lesson.title, (slug) => db.lesson.findUnique({ where: { slug } })) } });
    await audit(me.id, id ? "LESSON_EDIT" : "LESSON_ADD", { lessonId: saved.id, title: saved.title });
    revalidatePath("/dashboard", "layout");
    if (!id) redirect(`/dashboard/content/lessons/${saved.id}`);
    return { ok: "Lesson saved." };
  });
}

function readCases(raw: string, program: boolean): Case[] {
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    throw new Problem("The test cases aren't valid JSON. Check the commas, quotes and brackets.");
  }
  const good = Array.isArray(list) && list.length > 0 && list.length <= 30 && list.every((c) => c && Array.isArray(c.args) && "expected" in c);
  if (!good) throw new Problem('Each test case needs "args" as a list, and "expected".');
  if (program && !(list as Case[]).every((c) => c.args.length === 1 && typeof c.args[0] === "string" && typeof c.expected === "string"))
    throw new Problem('With no function name, "args" holds one text with the input lines, and "expected" is the text the program prints.');
  if ((list as Case[]).every((c) => c.hidden)) throw new Problem("Leave at least one case open, so students can see an example.");
  return list as Case[];
}

function readBody(f: Fields) {
  if (f.one("kind", "a kind", ["QUIZ", "CODE"] as const) === "QUIZ") {
    const options = f.text("options", "The answers to choose from", 3000).split("\n").map((o) => o.trim()).filter(Boolean);
    if (options.length < 2) throw new Problem("Give at least two answers, one on each line.");
    return { kind: "QUIZ" as const, options, answer: f.int("answer", "The number of the right answer", 1, options.length) - 1, functionName: null, starterCode: null, cases: Prisma.DbNull };
  }
  // In Python, no function name means the student writes a whole program.
  const functionName = codeLanguage(f.text("track", "A subject", 20)) === "Python" ? f.opt("functionName", 40) : f.text("functionName", "The function name", 40);
  if (functionName && !/^[A-Za-z_$][\w$]*$/.test(functionName)) throw new Problem("The function name can only use letters, numbers and _.");
  return { kind: "CODE" as const, functionName, starterCode: f.opt("starterCode", 5000), cases: readCases(f.text("cases", "Test cases", 20_000), !functionName) as unknown as Prisma.InputJsonValue, options: Prisma.DbNull, answer: null };
}

export async function saveChallenge(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const id = f.opt("challengeId");
    const challenge = {
      ...readBody(f), title: f.text("title", "Title", 120, 3), prompt: f.text("prompt", "The question", 10_000, 5),
      track: f.one("track", "a subject", Object.keys(TRACKS) as (keyof typeof TRACKS)[]), difficulty: f.one("difficulty", "a level", ["EASY", "MEDIUM", "HARD"] as const),
      explanation: f.opt("explanation", 3000), lessonId: f.opt("lessonId"), published: f.yes("published"),
    };
    const saved = id
      ? await db.challenge.update({ where: { id }, data: challenge })
      : await db.challenge.create({ data: { ...challenge, slug: await freeSlug(challenge.title, (slug) => db.challenge.findUnique({ where: { slug } })) } });
    await audit(me.id, id ? "CHALLENGE_EDIT" : "CHALLENGE_ADD", { challengeId: saved.id, title: saved.title });
    revalidatePath("/dashboard", "layout");
    if (!id) redirect(`/dashboard/content/challenges/${saved.id}`);
    return { ok: "Challenge saved." };
  });
}
