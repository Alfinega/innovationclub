import { Prisma } from "@prisma/client";
import { db } from "../src/lib/db";
import { LESSONS } from "../content/lessons";
import { ALL_QUIZZES, CODE, RESOURCES } from "../content/challenges";

/** Adds the starter lessons, challenges and books that are missing. It never changes one that exists. */
export async function seedContent() {
  const position: Record<number, number> = {};
  const lessons = await db.lesson.createMany({
    data: LESSONS.map((l) => ({ ...l, published: true, position: (position[l.trimester] = (position[l.trimester] ?? 0) + 10) })),
    skipDuplicates: true,
  });
  const ids = new Map((await db.lesson.findMany({ select: { id: true, slug: true } })).map((l) => [l.slug, l.id]));
  const base = ({ slug, title, track, difficulty, prompt, explanation, lesson }: (typeof ALL_QUIZZES | typeof CODE)[number]) => ({
    slug, title, track, difficulty, prompt, explanation, published: true, lessonId: lesson ? ids.get(lesson) ?? null : null,
  });
  const challenges = await db.challenge.createMany({
    data: [
      ...ALL_QUIZZES.map((q) => ({ ...base(q), kind: "QUIZ" as const, options: q.options, answer: q.answer })),
      ...CODE.map((c) => ({ ...base(c), kind: "CODE" as const, functionName: c.functionName || null, starterCode: c.starterCode, cases: c.cases as unknown as Prisma.InputJsonValue })),
    ],
    skipDuplicates: true,
  });
  const known = new Set((await db.resource.findMany({ select: { url: true } })).map((r) => r.url));
  const books = await db.resource.createMany({ data: RESOURCES.filter((r) => !known.has(r.url)) });
  console.log(`[content] added ${lessons.count} lessons, ${challenges.count} challenges, ${books.count} books`);
}

if (process.argv[1]?.endsWith("seed-content.ts")) {
  seedContent().then(() => db.$disconnect(), (err) => { console.error(err); process.exit(1); });
}
