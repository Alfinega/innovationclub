import Link from "next/link";
import { Check } from "lucide-react";
import { requireUser, type Me } from "@/lib/auth";
import { db } from "@/lib/db";
import { showDay, showTime, ugx } from "@/lib/format";
import LiveNow from "@/components/LiveNow";
import ShareLink from "@/components/ShareLink";
import { visibleTo } from "@/lib/live";
import { isLive, startProblem } from "@/lib/live-rules";
import { realtimeReady } from "@/lib/realtime";
import { feeBalance } from "@/lib/rules";
import { lessonProgress, rhythm, studentRanking } from "@/lib/scores";
import { Climb, Streak, WeeklyPoints } from "@/components/Rhythm";
import { CURRICULUM } from "@/lib/curriculum";
import { Badge, Card, Empty, PageHead, Stats, ToDo, buttonClass, linkClass, secondButtonClass } from "@/components/ui";

export default async function HomePage() {
  const me = await requireUser();
  // One box around it all: with several side by side, moving here by a link opened the page part of the way down.
  return <div>{me.role === "STUDENT" ? <StudentHome me={me} /> : me.role === "ADMIN" ? <AdminHome /> : <StaffHome me={me} />}</div>;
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
      // Late work is still taken, so what was missed lately stays here too.
      where: { schoolId, opensAt: { lte: now }, dueAt: { gt: daysAgo(14) }, submissions: { none: { studentId: me.student?.id ?? "" } } },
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
            {due.map((a) => <li key={a.id}><Link href={`/dashboard/assignments/${a.id}`} className={`text-lg ${linkClass}`}>{a.title}</Link>{a.dueAt < now ? <span className="block text-bad">Was due {showTime(a.dueAt)}. You can still hand it in.</span> : <span className="block text-ink-faint">Hand in by {showTime(a.dueAt)}</span>}</li>)}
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

const learned = (since: Date) => ({ OR: [{ attempts: { some: { createdAt: { gt: since } } } }, { progress: { some: { completedAt: { gt: since } } } }] });
const signedIn = (u: { passwordHash: string | null; lastLoginAt: Date | null } | null) => (!u?.passwordHash ? "Code not used yet" : u.lastLoginAt ? `Last here ${showDay(u.lastLoginAt)}` : "Not signed in yet");
type Task = { count: number; one: string; many: string; href: string };
const toDo = (tasks: Task[]) => tasks.filter((t) => t.count > 0).map(({ count, one, many, href }) => ({ count, text: count === 1 ? one : many, href }));

/** The other things people come to do, under what needs them. */
function Shortcuts({ items }: { items: [text: string, href: string][] }) {
  return <nav aria-label="Shortcuts" className="mt-4 flex flex-wrap gap-2">{items.map(([text, href]) => <Link key={href} href={href} className={secondButtonClass}>{text}</Link>)}</nav>;
}

async function StaffHome({ me }: { me: Me }) {
  if (!me.schoolId) return <Empty as="h1" title="Your account has no school yet">Ask the club admin to add you to your school.</Empty>;
  const schoolId = me.schoolId;
  const weekAgo = daysAgo(7);
  const active = { schoolId, status: "ACTIVE" as const };
  const [students, pending, busy, toMark, open, next, ranking, live, quiet, fees, patrons] = await Promise.all([
    db.student.count({ where: active }),
    db.student.count({ where: { schoolId, status: "PENDING" } }),
    db.student.count({ where: { ...active, user: learned(weekAgo) } }),
    db.assignment.findMany({ where: { schoolId, submissions: { some: { mark: null } } }, select: { id: true, _count: { select: { submissions: { where: { mark: null } } } } } }),
    db.supportRequest.count({ where: { schoolId, status: "OPEN" } }),
    db.clubSession.findFirst({ where: sessionEndsAfterNow(me), orderBy: { startsAt: "asc" } }),
    studentRanking({ schoolId }),
    liveNow(me),
    db.student.findMany({ where: { ...active, NOT: { user: learned(weekAgo) } }, orderBy: { user: { lastLoginAt: { sort: "asc", nulls: "first" } } }, take: 5, include: { user: { select: { passwordHash: true, lastLoginAt: true } } } }),
    db.fee.findMany({ where: { student: { schoolId }, dueOn: { lt: daysAgo(1) } }, select: { amount: true, payments: true } }),
    me.role === "OPERATOR" ? db.user.findMany({ where: { schoolId, role: "PATRON", active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, passwordHash: true, lastLoginAt: true } }) : [],
  ]);
  const unmarked = toMark.reduce((n, a) => n + a._count.submissions, 0);
  const waiting = toDo([
    { count: pending, one: "new registration to check", many: "new registrations to check", href: "/dashboard/students?show=PENDING" },
    { count: unmarked, one: "piece of work to mark", many: "pieces of work to mark", href: toMark.length === 1 ? `/dashboard/assignments/${toMark[0].id}` : "/dashboard/assignments" },
    { count: open, one: "question to answer", many: "questions to answer", href: "/dashboard/support" },
    { count: fees.filter((f) => feeBalance(f) > 0).length, one: "fee past its day", many: "fees past their day", href: "/dashboard/fees" },
  ]);
  const mayStart = next && next.id !== live?.id && !startProblem(next, realtimeReady());
  return (
    <>
      <PageHead title="Home" label={me.school!.name} />
      {live && <LiveNow id={live.id} title={live.title} />}
      {!students && !pending ? (
        <Card title="Bring in your first students" className="max-w-3xl">
          <p className="mb-4 text-ink-muted">Send this link to your class. Your school is already filled in. Each registration shows here for you to accept, and then you give the student their one-time code.</p>
          <ShareLink school={me.school!.name} />
          <p className="mt-4">Or <Link href="/dashboard/students#new" className={linkClass}>add a student yourself</Link>.</p>
        </Card>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[1.35fr_1fr]">
          <Card title="Waiting for you"><ToDo items={waiting} none="Nothing needs you right now." /></Card>
          <Card title="Next session" side={<Link href="/dashboard/sessions" className={linkClass}>All sessions</Link>}>
            {next ? <>
              <Link href={`/dashboard/sessions/${next.id}`} className={`text-lg ${linkClass}`}>{next.title}</Link>
              <p className="mt-1 text-ink-faint">{showTime(next.startsAt)}{next.online ? ", live on this site" : next.place ? `, ${next.place}` : ""}</p>
              {/* A full page load: only the class page itself may use the camera. */}
              {mayStart && <a href={`/class/${next.id}`} className={`${buttonClass} mt-4`}>Start the class</a>}
            </> : <p className="text-ink-muted">None is planned. <Link href="/dashboard/sessions#new" className={linkClass}>Plan one</Link></p>}
          </Card>
        </div>
      )}
      <Shortcuts items={[["Set work", "/dashboard/assignments#new"], ["Plan a session", "/dashboard/sessions#new"], ["Add a student", "/dashboard/students#new"]]} />
      {me.role === "OPERATOR" && (
        <Card title="Your patrons" side={<Link href="/dashboard/people" className={linkClass}>Manage</Link>} className="mt-6">
          {patrons.length ? <ul className="divide-y divide-line">{patrons.map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-x-4 py-2.5"><span>{p.name}</span><span className="text-ink-faint">{signedIn(p)}</span></li>)}</ul> : <p className="text-ink-muted">Your school has no patron yet. <Link href="/dashboard/people#new" className={linkClass}>Add one</Link></p>}
        </Card>
      )}
      {students > 0 && <>
        <div className="mt-7"><Stats items={[["Active students", students], ["Learning this week", `${busy} of ${students}`], ["Points earned", ranking.reduce((s, r) => s + r.points, 0).toLocaleString("en")]]} /></div>
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card title="Quiet this week">
            {quiet.length ? <>
              <p className="mb-2 text-ink-muted">No lesson or practice in the last 7 days.</p>
              <ul className="divide-y divide-line">{quiet.map((s) => <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4"><Link href={`/dashboard/students/${s.id}`} className={`${linkClass} inline-flex min-h-11 items-center`}>{s.firstName} {s.lastName}</Link><span className="text-ink-faint">{signedIn(s.user)}</span></li>)}</ul>
              {students - busy > quiet.length && <p className="mt-2 text-ink-faint">And {students - busy - quiet.length} more.</p>}
            </> : <p className="text-ink-muted">Every student has learned something this week.</p>}
          </Card>
          <Card title="Top students" side={<Link href="/dashboard/leaderboard" className={linkClass}>Leaderboard</Link>}>
            {ranking.length ? (
              <ol className="divide-y divide-line">{ranking.slice(0, 5).map((r) => <li key={r.id} className="flex gap-3 py-2.5"><span className="w-8 text-ink-faint">#{r.place}</span><span className="flex-1">{r.name}</span><span className="font-medium">{r.points} points</span></li>)}</ol>
            ) : <p className="text-ink-muted">Places show here once students solve their first challenge.</p>}
          </Card>
        </div>
      </>}
    </>
  );
}

async function AdminHome() {
  const [all, busy, pending, unchecked, unused, open, lessons, challenges, started] = await Promise.all([
    db.school.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { students: { where: { status: "ACTIVE" } }, users: { where: { role: "PATRON", active: true } } } } } }),
    db.student.groupBy({ by: ["schoolId"], where: { status: "ACTIVE", user: learned(daysAgo(7)) }, _count: true }),
    db.student.groupBy({ by: ["schoolId"], where: { status: "PENDING" }, _count: true }),
    db.school.count({ where: { checkedAt: null } }),
    db.user.count({ where: { role: { not: "STUDENT" }, active: true, passwordHash: null } }),
    db.supportRequest.count({ where: { status: "OPEN" } }),
    db.lesson.count({ where: { published: true } }),
    db.challenge.count({ where: { published: true } }),
    db.clubSession.findMany({ where: { startedAt: { gt: daysAgo(1) }, endedAt: null, cancelledAt: null }, include: { school: { select: { name: true } } } }),
  ]);
  const at = (list: { schoolId: string; _count: number }[], id: string) => list.find((x) => x.schoolId === id)?._count ?? 0;
  const schools = all.map((s) => ({ id: s.id, name: s.name, students: s._count.students, alone: !s._count.users, busy: at(busy, s.id), waiting: at(pending, s.id) }))
    .map((s) => ({ ...s, quiet: s.students > 0 && !s.busy }))
    // Those with something wrong come first.
    .sort((a, b) => Number(b.alone) * 4 + Number(b.waiting > 0) * 2 + Number(b.quiet) - (Number(a.alone) * 4 + Number(a.waiting > 0) * 2 + Number(a.quiet)));
  const alone = schools.filter((s) => s.alone).length, waiting = schools.filter((s) => s.waiting);
  const students = schools.reduce((n, s) => n + s.students, 0);
  const todo = toDo([
    { count: alone, one: "school has no patron", many: "schools have no patron", href: "/dashboard/people#new" },
    { count: unchecked, one: "new school name to check", many: "new school names to check", href: "/dashboard/schools" },
    { count: waiting.reduce((n, s) => n + s.waiting, 0), one: "registration waits for a patron", many: "registrations wait for a patron", href: `/dashboard/students?show=PENDING&school=${waiting[0]?.id}` },
    { count: open, one: "question to answer", many: "questions to answer", href: "/dashboard/support" },
    { count: unused, one: "person hasn't used their code", many: "people haven't used their code", href: "/dashboard/people" },
  ]);
  const steps = [
    { done: schools.length > 0, text: "Add a school", why: "Students and their patron belong to it.", href: "/dashboard/schools#new" },
    { done: schools.some((s) => !s.alone), text: "Add its patron", why: "They get a one-time code, then accept students, set work and hold classes.", href: "/dashboard/people#new" },
    { done: students > 0, text: "Bring in its students", why: "They register with a link, or the patron adds them.", href: "/dashboard/students" },
  ];
  const step = steps.findIndex((s) => !s.done);
  return (
    <>
      <PageHead title="Home" label="Every school" />
      {started.filter((s) => isLive(s)).map((s) => <LiveNow key={s.id} id={s.id} title={`${s.title}, ${s.school.name}`} />)}
      {step >= 0 && (
        <Card title="Get the club going" className="mb-4">
          <ol className="space-y-1">
            {steps.map((s, i) => (
              <li key={s.text} className="flex gap-4 py-2">
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg font-bold ${s.done ? "bg-good/12 text-good" : i === step ? "bg-brand text-white" : "bg-surface-2 text-ink-faint"}`}>{s.done ? <Check aria-label="Done" size={20} /> : i + 1}</span>
                <span className="min-w-0"><span className="block text-lg font-medium">{s.text}</span><span className="block text-ink-faint">{s.why}</span>{i === step && <Link href={s.href} className={`${buttonClass} mt-3`}>{s.text}</Link>}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}
      {(step < 0 || todo.length > 0) && <Card title="Waiting for you"><ToDo items={todo} none="Nothing needs you right now." /></Card>}
      <Shortcuts items={[["Add a school", "/dashboard/schools#new"], ["Add a person", "/dashboard/people#new"], ["Write a lesson", "/dashboard/content/lessons/new"]]} />
      {schools.length > 0 && (
        <Card title="Schools" side={<Link href="/dashboard/schools" className={linkClass}>Manage</Link>} className="mt-6">
          <ul className="divide-y divide-line">{schools.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5">
              <Link href={`/dashboard/students?school=${s.id}`} className={`${linkClass} inline-flex min-h-11 items-center`}>{s.name}</Link>
              <span className="flex flex-wrap items-center gap-2 text-ink-faint">
                {s.alone && <Badge tone="bad">No patron</Badge>}{s.waiting > 0 && <Badge tone="gold">{s.waiting} waiting</Badge>}{s.quiet && <Badge>Quiet this week</Badge>}
                {s.students ? `${s.busy} of ${s.students} learning this week` : "No students yet"}
              </span>
            </li>
          ))}</ul>
        </Card>
      )}
      <div className="mt-7"><Stats items={[["Schools", schools.length], ["Active students", students], ["Lessons published", lessons], ["Challenges published", challenges]]} /></div>
    </>
  );
}
