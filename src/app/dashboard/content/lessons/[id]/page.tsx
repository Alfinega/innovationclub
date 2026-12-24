import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { CURRICULUM } from "@/lib/curriculum";
import { db } from "@/lib/db";
import { ActionForm, Area, Check, Field, Pick } from "@/components/form";
import { PageHead, linkClass } from "@/components/ui";
import { saveLesson } from "../../actions";

export default async function EditLesson({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("ADMIN");
  const { id } = await params;
  const l = id === "new" ? null : await db.lesson.findUnique({ where: { id } });
  if (!l && id !== "new") notFound();
  return (
    <div className="max-w-3xl">
      <PageHead label="Content" title={l ? "Edit lesson" : "New lesson"}><Link href="/dashboard/content" className={linkClass}>All lessons</Link>{l && <>, <Link href={`/dashboard/lessons/${l.slug}`} className={linkClass}>see it as a student does</Link></>}</PageHead>
      <ActionForm action={saveLesson} submit="Save lesson" keep>
        {l && <input type="hidden" name="lessonId" value={l.id} />}
        <Field label="Title" name="title" defaultValue={l?.title} required />
        <Field label="Summary, one line" name="summary" maxLength={300} defaultValue={l?.summary} required />
        <div className="grid gap-4 sm:grid-cols-3">
          <Pick label="Trimester" name="trimester" options={CURRICULUM.map((t) => [String(Number(t.n)), `${Number(t.n)}. ${t.title}`])} defaultValue={l?.trimester} required />
          <Field label="Position in the trimester" name="position" type="number" min={1} defaultValue={l?.position ?? 1} required />
          <Field label="Minutes" name="minutes" type="number" min={1} defaultValue={l?.minutes ?? 20} required />
        </div>
        <Field label="Video link" name="videoUrl" type="url" placeholder="https://" defaultValue={l?.videoUrl ?? ""} />
        <Area label="Lesson" name="body" rows={22} defaultValue={l?.body} hint="Leave an empty line between paragraphs. Start a heading with ##, a list line with -, and put code between lines of ```. Use **two stars** for bold." required />
        <Check label="Published, so students can see it" name="published" defaultChecked={l?.published} />
      </ActionForm>
    </div>
  );
}
