import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import Prose from "@/components/prose";
import { ActionForm, Area } from "@/components/form";
import { Badge, Card, PageHead, linkClass } from "@/components/ui";
import { saveNote, setFinished } from "../actions";

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const me = await requireUser();
  const lesson = await db.lesson.findUnique({
    where: { slug: (await params).slug },
    include: { progress: { where: { userId: me.id } }, notes: { where: { userId: me.id } }, challenges: { where: { published: true }, orderBy: { difficulty: "asc" } } },
  });
  if (!lesson || (!lesson.published && me.role !== "ADMIN")) notFound();
  const list = await db.lesson.findMany({ where: { published: true }, orderBy: [{ trimester: "asc" }, { position: "asc" }], select: { slug: true, title: true } });
  const at = list.findIndex((l) => l.slug === lesson.slug);
  const [before, after] = [list[at - 1], at < 0 ? undefined : list[at + 1]];
  const done = lesson.progress.length > 0;

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <article className="max-w-3xl">
        <PageHead label={`Trimester ${lesson.trimester}, ${lesson.minutes} minutes`} title={lesson.title} side={done ? <Badge tone="good">Finished</Badge> : undefined}>{lesson.summary}</PageHead>
        {lesson.videoUrl && <p className="mb-6"><a href={lesson.videoUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>Watch the video for this lesson</a></p>}
        <Prose text={lesson.body} />
        <div className="mt-8">
          <ActionForm action={setFinished} submit={done ? "Mark as not finished" : "I've finished this lesson"} quiet={done}>
            <input type="hidden" name="lessonId" value={lesson.id} />
            {done && <input type="hidden" name="undo" value="1" />}
          </ActionForm>
        </div>
        <nav aria-label="Other lessons" className="mt-8 flex justify-between gap-4 border-t border-line pt-5">
          {before ? <Link href={`/dashboard/lessons/${before.slug}`} className={linkClass}>Back: {before.title}</Link> : <span />}
          {after && <Link href={`/dashboard/lessons/${after.slug}`} className={`text-right ${linkClass}`}>Next: {after.title}</Link>}
        </nav>
      </article>
      <aside aria-label="Practice and notes" className="space-y-4">
        {lesson.challenges.length > 0 && (
          <Card title="Practise this">
            <ul className="space-y-2">{lesson.challenges.map((c) => <li key={c.id}>{done || me.role !== "STUDENT" ? <Link href={`/dashboard/practice/${c.slug}`} className={linkClass}>{c.title}</Link> : <span className="text-ink-faint">{c.title}, opens when you finish</span>}</li>)}</ul>
          </Card>
        )}
        <Card title="My notes">
          <ActionForm action={saveNote} submit="Save notes" keep>
            <input type="hidden" name="lessonId" value={lesson.id} />
            <Area label="Only you can see these" name="body" rows={8} maxLength={5000} defaultValue={lesson.notes[0]?.body} />
          </ActionForm>
        </Card>
      </aside>
    </div>
  );
}
