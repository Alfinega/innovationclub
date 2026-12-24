import Link from "next/link";
import { notFound } from "next/navigation";
import { mayUseSchool, requireUser, STAFF } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime, words } from "@/lib/format";
import { startProblem, statusOf } from "@/lib/live-rules";
import { realtimeReady } from "@/lib/realtime";
import { ActionForm } from "@/components/form";
import { Card, PageHead, buttonClass, linkClass } from "@/components/ui";
import SessionFields from "../SessionFields";
import { cancelSession, editSession, saveRegister } from "../actions";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser(...STAFF);
  const s = await db.clubSession.findUnique({ where: { id: (await params).id }, include: {
    attendance: true, seats: { select: { userId: true, secondsIn: true, host: true, user: { select: { name: true } } }, orderBy: { joinedAt: "asc" } },
    chat: { orderBy: { id: "asc" }, take: 500, include: { user: { select: { name: true } } } },
  } });
  if (!s || !mayUseSchool(me, s.schoolId)) notFound();
  const status = statusOf(s);
  const minutesIn = new Map(s.seats.map((x) => [x.userId, Math.round(x.secondsIn / 60)]));
  const marked = new Map(s.attendance.map((a) => [a.studentId, a.status]));
  const students = await db.student.findMany({ where: { schoolId: s.schoolId, OR: [{ status: "ACTIVE", ...(s.classes.length && { className: { in: s.classes } }) }, { id: { in: [...marked.keys()] } }] }, orderBy: [{ className: "asc" }, { firstName: "asc" }] });
  return (
    <>
      <PageHead title={s.title}>{showTime(s.startsAt)}. For {s.staffOnly ? "staff only" : s.classes.length ? s.classes.join(", ") : "every student"}. <Link href="/dashboard/sessions" className={linkClass}>All sessions</Link></PageHead>
      {status === "cancelled" ? <p className="mb-6 rounded-xl border border-bad/40 bg-bad/10 p-4">This session was cancelled on {showTime(s.cancelledAt!)}.</p> : s.online && (
        <Card title="Live class" className="mb-6">
          <p className="mb-4 text-ink-muted">{!realtimeReady() ? "Live classes are not switched on yet. This one stays planned until they are."
            : status === "live" ? `Live now, since ${showTime(s.startedAt!)}.`
            : status === "ended" ? s.staffOnly ? `Held from ${showTime(s.startedAt!)}.` : `Held from ${showTime(s.startedAt!)}. Students who were there for at least half of it were marked as present. You can change any mark below.`
            : "Open the class to start it, from 30 minutes before its start time. Everyone it's for gets a notice when it starts."}</p>
          {/* A full page load: only the class page itself may use the camera. */}
          {realtimeReady() && status !== "ended" && <a href={`/class/${s.id}`} className={buttonClass}>{status === "live" ? "Join" : "Open live class"}</a>}
          {realtimeReady() && !startProblem(s, true) && status === "ended" && <a href={`/class/${s.id}`} className={linkClass}>Open it again</a>}
        </Card>
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        {s.staffOnly ? <Card title="Who came">
          {s.seats.length ? <ul className="divide-y divide-line">{s.seats.map((x) => <li key={x.userId} className="flex justify-between gap-4 py-3"><span>{x.user.name}</span><span className="text-ink-faint">{minutesIn.get(x.userId)} min</span></li>)}</ul> : <p className="text-ink-faint">Nobody has joined on this site yet.</p>}
        </Card> : <Card title="Register">
          {students.length ? (
            <ActionForm action={saveRegister} submit="Save register" keep>
              <input type="hidden" name="sessionId" value={s.id} />
              <ul className="divide-y divide-line">
                {students.map((st) => (
                  <li key={st.id}>
                    <fieldset className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <legend className="float-left">{st.firstName} {st.lastName} <span className="text-ink-faint">{st.className}</span>{s.startedAt && <span className="block text-sm text-ink-faint">{st.userId && minutesIn.has(st.userId) ? `${minutesIn.get(st.userId)} min in the live class` : "Didn't join the live class"}</span>}</legend>
                      <span className="flex flex-wrap gap-x-4">
                        {(["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const).map((k) => (
                          <label key={k} className="flex min-h-11 items-center gap-2"><input type="radio" name={`s-${st.id}`} value={k} defaultChecked={marked.get(st.id) === k} className="size-5 accent-brand" />{words(k)}</label>
                        ))}
                      </span>
                    </fieldset>
                  </li>
                ))}
              </ul>
            </ActionForm>
          ) : <p className="text-ink-faint">There are no active students for this session yet.</p>}
        </Card>}
        <Card title="Session details"><ActionForm action={editSession} submit="Save details" keep><input type="hidden" name="sessionId" value={s.id} /><SessionFields v={s} /></ActionForm>
          {status === "planned" && s.startsAt > new Date() && <div className="mt-6 border-t border-line pt-4"><ActionForm action={cancelSession} submit="Cancel this session" quiet confirm={`Cancel "${s.title}" and tell everyone it was for?`}><input type="hidden" name="sessionId" value={s.id} /></ActionForm></div>}
        </Card>
        {s.chat.length > 0 && <Card title="Class chat" className="xl:col-span-2">
          <ul className="max-h-96 space-y-2 overflow-y-auto" tabIndex={0} aria-label="Class chat">
            {s.chat.map((m) => <li key={m.id}><span className="font-medium">{m.user.name}</span> <span className="text-sm text-ink-faint">{showTime(m.createdAt)}{m.room !== null && (m.room ? `, Room ${m.room}` : ", to every room")}{m.hiddenAt && ", hidden from students"}</span><p className="whitespace-pre-wrap break-words">{m.body}</p></li>)}
          </ul>
        </Card>}
      </div>
    </>
  );
}
