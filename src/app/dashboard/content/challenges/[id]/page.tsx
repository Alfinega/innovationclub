import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRACKS } from "@/lib/format";
import { ActionForm, Area, Check, Field, Pick } from "@/components/form";
import { Card, PageHead, linkClass } from "@/components/ui";
import { saveChallenge } from "../../actions";

const SAMPLE = `[
  { "args": [2, 3], "expected": 5 },
  { "args": [-1, 1], "expected": 0, "hidden": true }
]`;

export default async function EditChallenge({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("ADMIN");
  const { id } = await params;
  const c = id === "new" ? null : await db.challenge.findUnique({ where: { id } });
  if (!c && id !== "new") notFound();
  const lessons = await db.lesson.findMany({ orderBy: [{ trimester: "asc" }, { position: "asc" }], select: { id: true, title: true, trimester: true } });
  return (
    <div className="max-w-3xl">
      <PageHead label="Content" title={c ? "Edit challenge" : "New challenge"}><Link href="/dashboard/content?show=challenges" className={linkClass}>All challenges</Link>{c?.published && <>, <Link href={`/dashboard/practice/${c.slug}`} className={linkClass}>try it yourself</Link></>}</PageHead>
      <ActionForm action={saveChallenge} submit="Save challenge" keep>
        {c && <input type="hidden" name="challengeId" value={c.id} />}
        <Field label="Title" name="title" defaultValue={c?.title} required />
        <div className="grid gap-4 sm:grid-cols-3">
          <Pick label="Subject" name="track" options={Object.entries(TRACKS)} defaultValue={c?.track} required />
          <Pick label="Level" name="difficulty" options={[["EASY", "Easy, 10 points"], ["MEDIUM", "Medium, 20 points"], ["HARD", "Hard, 30 points"]]} defaultValue={c?.difficulty} required />
          <Pick label="Kind" name="kind" options={[["QUIZ", "Quiz, choose an answer"], ["CODE", "Code, write a function"]]} defaultValue={c?.kind} required />
        </div>
        <Area label="Question" name="prompt" rows={8} defaultValue={c?.prompt} required />
        <Card title="For a quiz" className="space-y-4">
          <Area label="Answers, one on each line" name="options" rows={4} defaultValue={(c?.options as string[] | null)?.join("\n")} />
          <Field label="Number of the right answer" name="answer" type="number" min={1} defaultValue={c?.answer != null ? c.answer + 1 : ""} />
        </Card>
        <Card title="For code" className="space-y-4">
          <p className="text-sm text-ink-faint">{`Students write Python when the subject is Python, and JavaScript for every other subject. For a whole Python program that uses input() and print(), leave the function name empty. Then "args" holds one text with the lines to read, such as ["3\\n4"], and "expected" is what it should print.`}</p>
          <Field label="Function name" name="functionName" defaultValue={c?.functionName ?? ""} />
          <Area label="Starting code" name="starterCode" rows={5} defaultValue={c?.starterCode ?? ""} className="font-mono" />
          <Area label="Test cases" name="cases" rows={8} defaultValue={c?.cases ? JSON.stringify(c.cases, null, 2) : SAMPLE} hint="Hidden cases never show their answer to students." />
        </Card>
        <Area label="Explanation, shown once it's solved" name="explanation" rows={3} defaultValue={c?.explanation ?? ""} />
        <Pick label="Opens after this lesson" name="lessonId" blank="Open to everyone" options={lessons.map((l) => [l.id, `${l.trimester}. ${l.title}`])} defaultValue={c?.lessonId ?? ""} />
        <Check label="Published, so students can see it" name="published" defaultChecked={c?.published} />
      </ActionForm>
    </div>
  );
}
