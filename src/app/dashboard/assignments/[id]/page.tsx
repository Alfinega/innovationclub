import Link from "next/link";
import { notFound } from "next/navigation";
import { isStaff, mayUseSchool, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime, words } from "@/lib/format";
import Prose from "@/components/prose";
import { ActionForm, Area, Field } from "@/components/form";
import { Badge, Card, Empty, PageHead, linkClass } from "@/components/ui";
import { handIn, markWork } from "../actions";

export default async function AssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const staff = isStaff(me);
  const a = await db.assignment.findUnique({
    where: { id: (await params).id },
    include: { submissions: { where: staff ? {} : { studentId: me.student?.id ?? "" }, include: { student: true }, orderBy: { submittedAt: "asc" } } },
  });
  const now = new Date();
  if (!a || !(staff ? mayUseSchool(me, a.schoolId) : a.schoolId === me.schoolId && a.opensAt <= now)) notFound();
  const mine = staff ? undefined : a.submissions[0];
  const closed = Boolean(mine) && a.dueAt < now;

  return (
    <div className="max-w-3xl">
      <PageHead label={`${words(a.kind)}, ${a.maxMarks} marks`} title={a.title}>Due {showTime(a.dueAt)}. <Link href="/dashboard/assignments" className={linkClass}>All assignments</Link></PageHead>
      <Prose text={a.instructions} />
      <div className="mt-8 space-y-4">
        {!staff && (mine?.markedAt ? (
          <Card title="Your result">
            <p className="font-display text-3xl font-bold text-good">{mine.mark} <span className="text-base font-normal text-ink-faint">of {a.maxMarks}</span></p>
            {mine.feedback && <p className="mt-3 whitespace-pre-line text-sm text-ink-muted">{mine.feedback}</p>}
            <details className="mt-4 text-sm"><summary className="cursor-pointer text-ink-faint">What you handed in</summary><p className="mt-2 whitespace-pre-line">{mine.text}</p></details>
          </Card>
        ) : closed ? (
          <Card title="Handed in"><p className="text-sm text-ink-faint">Your patron will mark it soon.</p><p className="mt-3 whitespace-pre-line text-sm">{mine!.text}</p></Card>
        ) : (
          <Card title={mine ? "Change your work" : "Hand in your work"}>
            {a.dueAt < now && <p className="mb-4 text-sm text-bad">The due time has passed. You can still hand in once, and it will show as late.</p>}
            <ActionForm action={handIn} submit={mine ? "Save changes" : "Hand in"} keep>
              <input type="hidden" name="assignmentId" value={a.id} />
              <Area label="Your answer" name="text" rows={10} defaultValue={mine?.text} required />
              <Field label="Link to your work" name="link" type="url" placeholder="https://" defaultValue={mine?.link ?? ""} hint="For example your GitHub page or a shared file." />
            </ActionForm>
          </Card>
        ))}
        {staff && (a.submissions.length ? a.submissions.map((s) => (
          <Card key={s.id} title={`${s.student.firstName} ${s.student.lastName}`} side={<span className="flex gap-1.5">{s.late && <Badge tone="bad">Late</Badge>}{s.mark !== null ? <Badge tone="good">{s.mark} of {a.maxMarks}</Badge> : <Badge tone="gold">To mark</Badge>}</span>}>
            <p className="whitespace-pre-line break-words text-sm text-ink-muted">{s.text}</p>
            {s.link && <p className="mt-2 break-all text-sm"><a href={s.link} target="_blank" rel="noopener noreferrer" className={linkClass}>{s.link}</a></p>}
            <div className="mt-4 border-t border-line pt-4">
              <ActionForm action={markWork} submit={s.mark === null ? "Save mark" : "Change mark"} keep>
                <input type="hidden" name="submissionId" value={s.id} />
                <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
                  <Field label={`Mark of ${a.maxMarks}`} name="mark" type="number" min={0} max={a.maxMarks} defaultValue={s.mark ?? ""} required />
                  <Area label="Feedback" name="feedback" rows={2} defaultValue={s.feedback ?? ""} />
                </div>
              </ActionForm>
            </div>
          </Card>
        )) : <Empty title="Nobody has handed in yet" />)}
      </div>
    </div>
  );
}
