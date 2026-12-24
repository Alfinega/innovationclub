import Link from "next/link";
import { requireUser, type Me } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime, ugx } from "@/lib/format";
import { isLive } from "@/lib/live-rules";
import { feeBalance, percent } from "@/lib/rules";
import { lessonProgress, rhythm, studentRanking } from "@/lib/scores";
import { Streak, WeeklyPoints } from "@/components/Rhythm";
import { Badge, Bar, Card, Empty, PageHead, Stats, buttonClass, linkClass } from "@/components/ui";

export default async function HomePage() {
  const me = await requireUser();
  return me.role === "STUDENT" ? <StudentHome me={me} /> : me.role === "ADMIN" ? <AdminHome /> : <StaffHome me={me} />;
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000);
const sessionEndsAfterNow = (schoolId: string) => ({ schoolId, cancelledAt: null, endedAt: null, startsAt: { gt: new Date(Date.now() - 2 * 3600_000) } });
/** The class that is live in this school now, if there is one. */
async function liveNow(schoolId: string) {
  const open = await db.clubSession.findMany({ where: { schoolId, startedAt: { gt: daysAgo(1) }, endedAt: null, cancelledAt: null }, orderBy: { startedAt: "desc" } });
  return open.find((s) => isLive(s));
}

function LiveNow({ session }: { session: { id: string; title: string } }) {
  return (
    <section aria-label="Live now" className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-good/50 bg-good/10 p-5">
      <div><p className="flex items-center gap-2 text-sm font-medium"><span aria-hidden className="size-2.5 rounded-full bg-good" />Live now</p><h2 className="font-display text-lg font-bold">{session.title}</h2></div>
      {/* A full page load: only the class page itself may use the camera. */}
      <a href={`/class/${session.id}`} className={buttonClass}>Join</a>
    </section>
  );
}

async function StudentHome({ me }: { me: Me }) {
  const schoolId = me.schoolId!;
  const now = new Date();
  const [lessons, ranking, next, due, fees, mineByDay, live] = await Promise.all([
    lessonProgress(me.id),
    studentRanking({ schoolId }),
    db.clubSession.findFirst({ where: sessionEndsAfterNow(schoolId), orderBy: { startsAt: "asc" } }),
    db.assignment.findMany({
      where: { schoolId, opensAt: { lte: now }, dueAt: { gt: now }, submissions: { none: { studentId: me.student?.id ?? "" } } },
      orderBy: { dueAt: "asc" }, take: 5,
    }),
    me.student ? db.fee.findMany({ where: { studentId: me.student.id }, include: { payments: true }, orderBy: { dueOn: "asc" } }) : [],
    rhythm(me.id),
    liveNow(schoolId),
  ]);
  const mine = ranking.find((r) => r.id === me.id);
  const done = lessons.filter((l) => l.done).length;
  const upNext = lessons.find((l) => !l.done);
  const owed = fees.reduce((sum, f) => sum + Math.max(0, feeBalance(f)), 0);

  return (
    <>
      <PageHead label={me.school?.name ?? "Student"} title={`Hello, ${me.name.split(" ")[0]}`} />
      {live && <LiveNow session={live} />}
      <Stats items={[["Points", mine?.points ?? 0], ["Place in your school", mine ? `#${mine.place}` : "None yet"], ["Challenges solved", mine?.solved ?? 0], ["Lessons finished", `${done} of ${lessons.length}`]]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Next lesson">
          {upNext ? (
            <>
              <p className="font-medium">{upNext.title}</p>
              <p className="mb-4 mt-1 text-sm text-ink-faint">{upNext.summary}</p>
              <Bar value={percent(done, lessons.length) ?? 0} label="Lessons finished" />
              <Link href={`/dashboard/lessons/${upNext.slug}`} className={`${buttonClass} mt-4`}>{done ? "Carry on" : "Start"}</Link>
            </>
          ) : <p className="text-sm text-ink-faint">{lessons.length ? "You've finished every lesson. Try the harder practice challenges." : "Lessons will show here once they're published."}</p>}
        </Card>
        <Card title="Your streak"><Streak {...mineByDay.streak} /></Card>
        <Card title="Points each week" className="lg:col-span-2"><WeeklyPoints weeks={mineByDay.weeks} /></Card>
        <Card title="Next session">
          {next ? (
            <>
              <p className="font-medium">{next.title}</p>
              <p className="mt-1 text-sm text-ink-faint">{showTime(next.startsAt)}, {next.minutes} minutes{next.online ? ", live on this site" : next.place ? `, ${next.place}` : ""}</p>
            </>
          ) : <p className="text-sm text-ink-faint">No session is planned yet.</p>}
        </Card>
        <Card title="Work to hand in" side={<Link href="/dashboard/assignments" className={`text-sm ${linkClass}`}>All assignments</Link>}>
          {due.length ? (
            <ul className="space-y-3 text-sm">
              {due.map((a) => <li key={a.id} className="flex justify-between gap-3"><Link href={`/dashboard/assignments/${a.id}`} className={linkClass}>{a.title}</Link><span className="text-ink-faint">{showTime(a.dueAt)}</span></li>)}
            </ul>
          ) : <p className="text-sm text-ink-faint">Nothing is waiting for you.</p>}
        </Card>
        <Card title="Club fees">
          <p className="text-sm text-ink-muted">{owed ? <>You have <strong>{ugx(owed)}</strong> left to pay. Pay your patron, who records it here.</> : fees.length ? "All paid. Thank you." : "No fees have been set for you."}</p>
        </Card>
      </div>
    </>
  );
}

async function StaffHome({ me }: { me: Me }) {
  if (!me.schoolId) return <Empty title="Your account has no school yet">Ask the club admin to add you to your school.</Empty>;
  const schoolId = me.schoolId;
  const weekAgo = daysAgo(7);
  const [active, pending, busy, toMark, open, next, ranking, live] = await Promise.all([
    db.student.count({ where: { schoolId, status: "ACTIVE" } }),
    db.student.count({ where: { schoolId, status: "PENDING" } }),
    db.user.count({ where: { schoolId, role: "STUDENT", OR: [{ attempts: { some: { createdAt: { gt: weekAgo } } } }, { progress: { some: { completedAt: { gt: weekAgo } } } }] } }),
    db.submission.count({ where: { mark: null, assignment: { schoolId } } }),
    db.supportRequest.count({ where: { schoolId, status: "OPEN" } }),
    db.clubSession.findFirst({ where: sessionEndsAfterNow(schoolId), orderBy: { startsAt: "asc" } }),
    studentRanking({ schoolId }),
    liveNow(schoolId),
  ]);
  const todo: [number, string, string][] = [
    [pending, "new registrations to check", "/dashboard/students?show=PENDING"],
    [toMark, "pieces of work to mark", "/dashboard/assignments"],
    [open, "questions to answer", "/dashboard/support"],
  ];
  const waiting = todo.filter(([n]) => n > 0);
  return (
    <>
      <PageHead label="Patron" title={me.school!.name} />
      {live && <LiveNow session={live} />}
      <Stats items={[["Active students", active], ["Learning this week", active ? `${percent(busy, active)}%` : "0%"], ["Points earned", ranking.reduce((s, r) => s + r.points, 0).toLocaleString("en")], ["Waiting for you", waiting.reduce((s, [n]) => s + n, 0)]]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Waiting for you">
          {waiting.length ? <ul className="space-y-3 text-sm">{waiting.map(([n, text, href]) => <li key={href}><Link href={href} className={linkClass}>{n} {text}</Link></li>)}</ul> : <p className="text-sm text-ink-faint">Nothing needs you right now.</p>}
        </Card>
        <Card title="Next session" side={<Link href="/dashboard/sessions" className={`text-sm ${linkClass}`}>All sessions</Link>}>
          {next ? <><Link href={`/dashboard/sessions/${next.id}`} className={linkClass}>{next.title}</Link><p className="mt-1 text-sm text-ink-faint">{showTime(next.startsAt)}</p></> : <p className="text-sm text-ink-faint">No session is planned yet.</p>}
        </Card>
        <Card title="Top students" side={<Link href="/dashboard/leaderboard" className={`text-sm ${linkClass}`}>Leaderboard</Link>} className="lg:col-span-2">
          {ranking.length ? (
            <ol className="space-y-2 text-sm">{ranking.slice(0, 5).map((r) => <li key={r.id} className="flex gap-3"><span className="w-8 font-mono text-ink-faint">#{r.place}</span><span className="flex-1">{r.name}</span><span>{r.points} points</span></li>)}</ol>
          ) : <p className="text-sm text-ink-faint">Places show here once students solve their first challenge.</p>}
        </Card>
      </div>
    </>
  );
}

async function AdminHome() {
  const [schools, waiting, students, lessons, challenges, open] = await Promise.all([
    db.school.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { students: { where: { status: "ACTIVE" } }, users: { where: { role: "PATRON", active: true } } } } } }),
    db.school.count({ where: { checkedAt: null } }),
    db.student.count({ where: { status: "ACTIVE" } }),
    db.lesson.count({ where: { published: true } }),
    db.challenge.count({ where: { published: true } }),
    db.supportRequest.count({ where: { status: "OPEN" } }),
  ]);
  return (
    <>
      <PageHead label="Admin" title="Every school" />
      <Stats items={[["Schools", schools.length], ["Active students", students], ["Lessons published", lessons], ["Challenges published", challenges]]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Waiting for you">
          {waiting + open ? (
            <ul className="space-y-3 text-sm">
              {waiting > 0 && <li><Link href="/dashboard/schools" className={linkClass}>{waiting} new school names to check</Link></li>}
              {open > 0 && <li><Link href="/dashboard/support" className={linkClass}>{open} questions to answer</Link></li>}
            </ul>
          ) : <p className="text-sm text-ink-faint">Nothing needs you right now.</p>}
        </Card>
        <Card title="Schools" side={<Link href="/dashboard/schools" className={`text-sm ${linkClass}`}>Manage</Link>}>
          {schools.length ? <ul className="space-y-2 text-sm">{schools.map((s) => <li key={s.id} className="flex items-center justify-between gap-3"><Link href={`/dashboard/students?school=${s.id}`} className={linkClass}>{s.name}</Link><span className="text-ink-faint">{s._count.students} students {s._count.users === 0 && <Badge tone="bad">No patron</Badge>}</span></li>)}</ul> : <p className="text-sm text-ink-faint">Add your first school to begin.</p>}
        </Card>
      </div>
    </>
  );
}
