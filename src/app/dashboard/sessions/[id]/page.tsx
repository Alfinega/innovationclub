import Link from "next/link";
import { notFound } from "next/navigation";
import { mayUseSchool, requireUser, STAFF } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime, words } from "@/lib/format";
import { ActionForm } from "@/components/form";
import { Card, PageHead, linkClass } from "@/components/ui";
import SessionFields from "../SessionFields";
import { editSession, saveRegister } from "../actions";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser(...STAFF);
  const s = await db.clubSession.findUnique({ where: { id: (await params).id }, include: { attendance: true } });
  if (!s || !mayUseSchool(me, s.schoolId)) notFound();
  const marked = new Map(s.attendance.map((a) => [a.studentId, a.status]));
  const students = await db.student.findMany({ where: { schoolId: s.schoolId, OR: [{ status: "ACTIVE" }, { id: { in: [...marked.keys()] } }] }, orderBy: [{ className: "asc" }, { firstName: "asc" }] });
  return (
    <>
      <PageHead label="Session" title={s.title}>{showTime(s.startsAt)}. <Link href="/dashboard/sessions" className={linkClass}>All sessions</Link></PageHead>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Register">
          {students.length ? (
            <ActionForm action={saveRegister} submit="Save register" keep>
              <input type="hidden" name="sessionId" value={s.id} />
              <ul className="divide-y divide-line">
                {students.map((st) => (
                  <li key={st.id}>
                    <fieldset className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <legend className="float-left text-sm">{st.firstName} {st.lastName} <span className="text-ink-faint">{st.className}</span></legend>
                      <span className="flex gap-3 text-xs">
                        {(["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const).map((k) => (
                          <label key={k} className="flex items-center gap-1"><input type="radio" name={`s-${st.id}`} value={k} defaultChecked={marked.get(st.id) === k} className="accent-brand" />{words(k)}</label>
                        ))}
                      </span>
                    </fieldset>
                  </li>
                ))}
              </ul>
            </ActionForm>
          ) : <p className="text-sm text-ink-faint">This school has no active students yet.</p>}
        </Card>
        <Card title="Session details"><ActionForm action={editSession} submit="Save details" keep><input type="hidden" name="sessionId" value={s.id} /><SessionFields v={s} /></ActionForm></Card>
      </div>
    </>
  );
}
