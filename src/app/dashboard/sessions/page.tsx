import type { Metadata } from "next";
import Link from "next/link";
import { isStaff, requireUser, schoolInScope } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime, words } from "@/lib/format";
import { isLive, statusOf } from "@/lib/live-rules";
import { realtimeReady } from "@/lib/realtime";
import { percent } from "@/lib/rules";
import SchoolPick from "@/components/SchoolPick";
import { ActionForm } from "@/components/form";
import { Badge, Card, Empty, PageHead, Table, buttonClass, linkClass } from "@/components/ui";
import SessionFields from "./SessionFields";
import { addSession } from "./actions";

export const metadata: Metadata = { title: "Sessions" };

export default async function SessionsPage({ searchParams }: { searchParams: Promise<{ school?: string }> }) {
  const me = await requireUser();
  const school = await schoolInScope(me, (await searchParams).school);
  if (!school) return <Empty title="No school to show yet" />;
  const staff = isStaff(me);
  const list = await db.clubSession.findMany({
    where: { schoolId: school.id }, orderBy: { startsAt: "desc" }, take: 100,
    include: { attendance: { where: staff ? {} : { studentId: me.student?.id ?? "" } } },
  });
  const cutoff = new Date().getTime() - 2 * 3600_000;
  const live = list.filter((s) => isLive(s));
  const rest = list.filter((s) => !isLive(s));
  const coming = rest.filter((s) => s.startsAt.getTime() > cutoff && !s.endedAt).reverse();
  const past = rest.filter((s) => s.startsAt.getTime() <= cutoff || s.endedAt);
  const came = (s: (typeof list)[number]) => s.attendance.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
  const name = (s: (typeof list)[number]) => (staff ? <Link href={`/dashboard/sessions/${s.id}`} className={linkClass}>{s.title}</Link> : s.title);
  const where = (s: (typeof list)[number]) => (s.cancelledAt ? <Badge tone="bad">Cancelled</Badge> : s.online ? <>
    {/* A full page load: only the class page itself may use the camera. */}
    <a href={`/class/${s.id}`} className={linkClass}>{staff ? "Open live class" : "Live class on this site"}</a>{s.place && <span className="block text-ink-faint">Also at {s.place}</span>}
  </> : s.place);

  return (
    <>
      <PageHead label="Sessions" title={staff ? school.name : "Club sessions"} side={<SchoolPick me={me} schoolId={school.id} />}>{staff ? "Plan sessions, then open one to take the register." : "When and where the club meets, with recordings of sessions you missed."}</PageHead>
      {live.map((s) => (
        <section key={s.id} aria-label="Live now" className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-good/50 bg-good/10 p-5">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium"><span aria-hidden className="size-2.5 rounded-full bg-good" />Live now</p>
            <h2 className="font-display text-lg font-bold">{name(s)}</h2>
            <p className="text-sm text-ink-muted">Started {showTime(s.startedAt!)}</p>
          </div>
          <a href={`/class/${s.id}`} className={buttonClass}>Join</a>
        </section>
      ))}
      {staff && !realtimeReady() && <p className="mb-6 rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm">Live classes are not switched on yet. You can plan them now, and start them once they are.</p>}
      <h2 className="mb-3 font-display font-bold">Coming up</h2>
      <Table head={["Session", "When", "Where"]} empty="No session is planned" rows={coming.map((s) => ({ key: s.id, cells: [name(s), <span key="w" className="whitespace-nowrap">{showTime(s.startsAt)}, {s.minutes} min</span>, <span key="p">{where(s)}</span>] }))} />
      <h2 className="mb-3 mt-8 font-display font-bold">Past sessions</h2>
      <Table head={["Session", "When", staff ? "Attendance" : "You", "Recording"]} empty="No past sessions" rows={past.map((s) => ({
        key: s.id,
        cells: [name(s), <span key="w" className="whitespace-nowrap">{showTime(s.startsAt)}</span>,
          statusOf(s) === "cancelled" ? <Badge key="a" tone="bad">Cancelled</Badge> : staff ? (s.attendance.length ? `${came(s)} of ${s.attendance.length} came, ${percent(came(s), s.attendance.length)}%` : <Badge key="a" tone="gold">Register not taken</Badge>)
            : s.attendance[0] ? <Badge key="a" tone={s.attendance[0].status === "ABSENT" ? "bad" : "good"}>{words(s.attendance[0].status)}</Badge> : "Not marked",
          s.recordingUrl ? <a key="r" href={s.recordingUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>Watch</a> : "None"],
      }))} />
      {staff && <Card title="Plan a session" className="mt-8 max-w-2xl"><ActionForm action={addSession} submit="Add session"><input type="hidden" name="schoolId" value={school.id} /><SessionFields /></ActionForm></Card>}
    </>
  );
}
