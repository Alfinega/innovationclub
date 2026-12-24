import Link from "next/link";
import { requireUser, type Me } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime, ugx } from "@/lib/format";
import LiveNow from "@/components/LiveNow";
import { visibleTo } from "@/lib/live";
import { isLive } from "@/lib/live-rules";
import { feeBalance, percent } from "@/lib/rules";
import { lessonProgress, rhythm, studentRanking } from "@/lib/scores";
import { Climb, Streak, WeeklyPoints } from "@/components/Rhythm";
import { CURRICULUM } from "@/lib/curriculum";
import { Badge, Card, Empty, PageHead, Stats, ToDo, buttonClass, linkClass, secondButtonClass } from "@/components/ui";

export default async function HomePage() {
  const me = await requireUser();
  return me.role === "STUDENT" ? <StudentHome me={me} /> : me.role === "ADMIN" ? <AdminHome /> : <StaffHome me={me} />;
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000);
const sessionEndsAfterNow = (me: Me) => ({ ...visibleTo(me), schoolId: me.schoolId!, cancelledAt: null, endedAt: null, startsAt: { gt: new Date(Date.now() - 2 * 3600_000) } });
/** The class that is live now for this person, if there is one. */
async function liveNow(me: Me) {
  const open = await db.clubSession.findMany({ where: { ...visibleTo(me), schoolId: me.schoolId!, startedAt: { gt: daysAgo(1) }, endedAt: null, cancelledAt: null }, orderBy: { startedAt: "desc" } });
  return open.find((s) => isLive(s));
}

async function StudentHome({ me }: { me: Me }) {
  const schoolId = me.schoolId!;
  const now = new Date();
  const [lessons, ranking, next, due, fees, mineByDay, live] = await Promise.all([
    lessonProgress(me.id),
    studentRanking({ schoolId }),
    db.clubSession.findFirst({ where: sessionEndsAfterNow(me), orderBy: { startsAt: "asc" } }),
    db.assignment.findMany({
      where: { schoolId, opensAt: { lte: now }, dueAt: { gt: now }, submissions: { none: { studentId: me.student?.id ?? "" } } },
      orderBy: { dueAt: "asc" }, take: 5,
    }),
    me.student ? db.fee.findMany({ where: { studentId: me.student.id }, include: { payments: true }, orderBy: { dueOn: "asc" } }) : [],
    rhythm(me.id),
    liveNow(me),
  ]);
  const mine = ranking.find((r) => r.id === me.id);
  const done = lessons.filter((l) => l.done).length;
  const upNext = lessons.find((l) => !l.done);
  const owed = fees.reduce((sum, f) => sum + Math.max(0, feeBalance(f)), 0);

  const climb = CURRICULUM.map((t) => {
    const list = lessons.filter((l) => l.trimester === Number(t.n));
    return { n: Number(t.n), title: t.title, done: list.filter((l) => l.done).length, of: list.length };
  });

  return (
    <>
      <PageHead title={`Hello, ${me.name.split(" ")[0]}`} label={me.school?.name} />
      {live && <LiveNow id={live.id} title={live.title} />}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card title="Next lesson" className="!p-6">
          {upNext ? (
            <>
              <p className="text-2xl font-bold sm:text-3xl">{upNext.title}</p>
              <p className="mt-2 max-w-xl text-lg text-ink-muted">{upNext.summary}</p>
              <p className="mt-2 text-ink-faint">Trimester {upNext.trimester}, about {upNext.minutes} minutes</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={`/dashboard/lessons/${upNext.slug}`} className={buttonClass}>{done ? "Carry on" : "Start"}</Link>
                <Link href="/dashboard/practice" className={secondButtonClass}>Practise instead</Link>
              </div>
            </>
          ) : lessons.length ? (
            <><p className="text-lg text-ink-muted">You&apos;ve finished every lesson. Try the harder practice challenges.</p><Link href="/dashboard/practice" className={`${buttonClass} mt-4`}>Practise</Link></>
          ) : <p className="text-ink-muted">Lessons will show here once they&apos;re published.</p>}
        </Card>
        <Card title="Coming up" className="!p-6">
          <ul className="space-y-4">
            {due.map((a) => <li key={a.id}><Link href={`/dashboard/assignments/${a.id}`} className={`text-lg ${linkClass}`}>{a.title}</Link><span className="block text-ink-faint">Hand in by {showTime(a.dueAt)}</span></li>)}
            {next && next.id !== live?.id && (
              <li>
                <p className="text-lg font-medium">{next.title}</p>
                <p className="text-ink-faint">Session, {showTime(next.startsAt)}, {next.minutes} minutes{next.online ? ", live on this site" : next.place ? `, ${next.place}` : ""}</p>
              </li>
            )}
            {owed > 0 && <li><p className="text-lg font-medium">{ugx(owed)} in club fees</p><p className="text-ink-faint">Pay your patron, who records it here.</p></li>}
          </ul>
          {!due.length && !next && !owed && <p className="text-ink-muted">No work to hand in and no session planned yet.</p>}
        </Card>
        <Card title="Your climb" side={<span className="text-ink-faint">{done} of {lessons.length} lessons</span>} className="lg:col-span-2"><Climb steps={climb} /></Card>
        <Card title="Points each week" side={<Link href="/dashboard/leaderboard" className={linkClass}>Leaderboard</Link>}>
          <dl className="mb-2 flex flex-wrap gap-x-8 gap-y-2">
            {[["Points", mine?.points ?? 0], ["Place in your school", mine ? `#${mine.place}` : "None yet"], ["Challenges solved", mine?.solved ?? 0]].map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-ink-faint">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>)}
          </dl>
          <WeeklyPoints weeks={mineByDay.weeks} />
        </Card>
        <Card title="Your streak"><Streak {...mineByDay.streak} /></Card>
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
    db.clubSession.findFirst({ where: sessionEndsAfterNow(me), orderBy: { startsAt: "asc" } }),
    studentRanking({ schoolId }),
    liveNow(me),
  ]);
  const todo: [number, string, string][] = [
    [pending, pending === 1 ? "new registration to check" : "new registrations to check", "/dashboard/students?show=PENDING"],
    [toMark, toMark === 1 ? "piece of work to mark" : "pieces of work to mark", "/dashboard/assignments"],
    [open, open === 1 ? "question to answer" : "questions to answer", "/dashboard/support"],
  ];
  const waiting = todo.filter(([n]) => n > 0).map(([count, text, href]) => ({ count, text, href }));
  return (
    <>
      <PageHead title="Home" label={me.school!.name} side={<div className="flex flex-wrap gap-2"><Link href="/dashboard/assignments#new" className={secondButtonClass}>Set work</Link><Link href="/dashboard/sessions#new" className={secondButtonClass}>Plan a session</Link><Link href="/dashboard/students#new" className={secondButtonClass}>Add a student</Link></div>} />
      {live && <LiveNow id={live.id} title={live.title} />}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card title="Waiting for you"><ToDo items={waiting} none="Nothing needs you right now." /></Card>
        <Card title="Next session" side={<Link href="/dashboard/sessions" className={linkClass}>All sessions</Link>}>
          {next ? <><Link href={`/dashboard/sessions/${next.id}`} className={`text-lg ${linkClass}`}>{next.title}</Link><p className="mt-1 text-ink-faint">{showTime(next.startsAt)}{next.place ? `, ${next.place}` : ""}</p></> : <p className="text-ink-muted">No session is planned yet.</p>}
        </Card>
      </div>
      <div className="mt-7"><Stats items={[["Active students", active], ["Learning this week", active ? `${percent(busy, active)}%` : "0%"], ["Points earned", ranking.reduce((s, r) => s + r.points, 0).toLocaleString("en")]]} /></div>
      <Card title="Top students" side={<Link href="/dashboard/leaderboard" className={linkClass}>Leaderboard</Link>}>
        {ranking.length ? (
          <ol className="divide-y divide-line">{ranking.slice(0, 5).map((r) => <li key={r.id} className="flex gap-3 py-2.5"><span className="w-8 text-ink-faint">#{r.place}</span><span className="flex-1">{r.name}</span><span className="font-medium">{r.points} points</span></li>)}</ol>
        ) : <p className="text-ink-muted">Places show here once students solve their first challenge.</p>}
      </Card>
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
  const alone = schools.filter((s) => s._count.users === 0).length;
  const todo = [
    { count: waiting, text: waiting === 1 ? "new school name to check" : "new school names to check", href: "/dashboard/schools" },
    { count: open, text: open === 1 ? "question to answer" : "questions to answer", href: "/dashboard/support" },
    { count: alone, text: alone === 1 ? "school has no patron" : "schools have no patron", href: "/dashboard/people" },
  ].filter((t) => t.count > 0);
  return (
    <>
      <PageHead title="Home" label="Every school" side={<div className="flex flex-wrap gap-2"><Link href="/dashboard/schools#new" className={secondButtonClass}>Add a school</Link><Link href="/dashboard/people#new" className={secondButtonClass}>Add a person</Link><Link href="/dashboard/content/lessons/new" className={secondButtonClass}>Write a lesson</Link></div>} />
      <Card title="Waiting for you"><ToDo items={todo} none="Nothing needs you right now." /></Card>
      <div className="mt-7"><Stats items={[["Schools", schools.length], ["Active students", students], ["Lessons published", lessons], ["Challenges published", challenges]]} /></div>
      <Card title="Schools" side={<Link href="/dashboard/schools" className={linkClass}>Manage</Link>}>
        {schools.length ? <ul className="divide-y divide-line">{schools.map((s) => <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-3 py-1.5"><Link href={`/dashboard/students?school=${s.id}`} className={`${linkClass} inline-flex min-h-11 items-center`}>{s.name}</Link><span className="text-ink-faint">{s._count.students} {s._count.students === 1 ? "student" : "students"} {s._count.users === 0 && <Badge tone="bad">No patron</Badge>}</span></li>)}</ul> : <p className="text-ink-muted">Add your first school to begin.</p>}
      </Card>
    </>
  );
}
