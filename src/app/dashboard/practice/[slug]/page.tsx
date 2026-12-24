import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRACKS, words } from "@/lib/format";
import { POINTS, codeLanguage, type Case } from "@/lib/rules";
import Prose from "@/components/prose";
import { Badge, PageHead, linkClass } from "@/components/ui";
import Workspace from "./Workspace";

export default async function ChallengePage({ params }: { params: Promise<{ slug: string }> }) {
  const me = await requireUser();
  const c = await db.challenge.findUnique({
    where: { slug: (await params).slug },
    include: { lesson: { include: { progress: { where: { userId: me.id } } } }, solves: { where: { userId: me.id } }, attempts: { where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!c || !c.published) notFound();
  if (me.role === "STUDENT" && c.lesson && !c.lesson.progress.length) redirect(`/dashboard/lessons/${c.lesson.slug}`);
  const solved = c.solves[0];
  // The browser gets the inputs, and the answers of open cases only.
  const cases = ((c.cases ?? []) as unknown as Case[]).map((x) => ({ args: x.args, hidden: Boolean(x.hidden), expected: x.hidden ? undefined : x.expected }));
  return (
    <>
      <PageHead label={`${TRACKS[c.track]}, ${words(c.difficulty).toLowerCase()}, ${POINTS[c.difficulty]} points`} title={c.title} side={solved && <Badge tone="good">Solved, {solved.points} points</Badge>}>
        <Link href="/dashboard/practice" className={linkClass}>All challenges</Link>{c.lesson && <>, or read <Link href={`/dashboard/lessons/${c.lesson.slug}`} className={linkClass}>{c.lesson.title}</Link> again</>}
      </PageHead>
      <div className="grid gap-6 lg:grid-cols-2">
        <Prose text={c.prompt} />
        <Workspace
          id={c.id}
          options={c.kind === "QUIZ" ? (c.options as string[]) : undefined}
          python={c.kind === "CODE" && codeLanguage(c.track) === "Python"}
          functionName={c.functionName ?? ""}
          startCode={(c.kind === "CODE" && c.attempts[0]?.answer) || c.starterCode || ""}
          resetCode={c.starterCode ?? ""}
          cases={cases}
          explanation={solved ? c.explanation : null}
        />
      </div>
    </>
  );
}
