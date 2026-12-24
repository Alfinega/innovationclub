"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { judge, pointsFor, type Case, type RunOutput } from "@/lib/rules";

export type Verdict = {
  error?: string;
  correct?: boolean;
  points?: number;
  already?: boolean;
  explanation?: string | null;
  cases?: { passed: boolean; hidden: boolean; expected?: unknown }[];
};

export async function submit(challengeId: string, answer: { choice?: number; code?: string; outputs?: RunOutput[] }): Promise<Verdict> {
  const me = await requireUser();
  const challenge = await db.challenge.findFirst({ where: { id: String(challengeId), published: true } });
  if (!challenge) return { error: "That challenge is no longer available." };
  if (me.role === "STUDENT" && challenge.lessonId) {
    const open = await db.lessonProgress.findUnique({ where: { userId_lessonId: { userId: me.id, lessonId: challenge.lessonId } } });
    if (!open) return { error: "Finish the lesson first, then this challenge opens." };
  }
  const minuteAgo = new Date(Date.now() - 60_000);
  if ((await db.attempt.count({ where: { userId: me.id, createdAt: { gt: minuteAgo } } })) >= 15)
    return { error: "That's a lot of tries in one minute. Take a breath, read the question again, then carry on." };

  let correct: boolean;
  let cases: Verdict["cases"];
  let kept: string;
  if (challenge.kind === "QUIZ") {
    if (!Number.isInteger(answer.choice)) return { error: "Choose an answer first." };
    correct = answer.choice === challenge.answer;
    kept = String(answer.choice);
  } else {
    const list = challenge.cases as unknown as Case[];
    const outputs = Array.isArray(answer.outputs) ? answer.outputs.slice(0, list.length) : [];
    cases = judge(list, outputs, !challenge.functionName);
    correct = cases.every((c) => c.passed);
    kept = String(answer.code ?? "").slice(0, 20_000);
  }

  const wrongBefore = await db.attempt.count({ where: { userId: me.id, challengeId: challenge.id, correct: false } });
  await db.attempt.create({ data: { userId: me.id, challengeId: challenge.id, correct, answer: kept } });
  if (!correct) return { correct, cases };

  const points = pointsFor(challenge.difficulty, challenge.kind, wrongBefore);
  // skipDuplicates makes a second correct answer, or two at once, count only the first time.
  const { count } = await db.solve.createMany({ data: [{ userId: me.id, challengeId: challenge.id, points }], skipDuplicates: true });
  revalidatePath("/dashboard", "layout");
  return { correct, cases, points, already: count === 0, explanation: challenge.explanation };
}
