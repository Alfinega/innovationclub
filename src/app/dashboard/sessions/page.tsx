import type { Metadata } from "next";
import Link from "next/link";
import { isStaff, requireUser, schoolInScope } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime, words } from "@/lib/format";
import { percent } from "@/lib/rules";
import SchoolPick from "@/components/SchoolPick";
import { ActionForm } from "@/components/form";
import { Badge, Card, Empty, PageHead, Table, linkClass } from "@/components/ui";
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
  const coming = list.filter((s) => s.startsAt.getTime() > cutoff).reverse();
  const past = list.filter((s) => s.startsAt.getTime() <= cutoff);
  const came = (s: (typeof list)[number]) => s.attendance.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
  const name = (s: (typeof list)[number]) => (staff ? <Link href={`/dashboard/sessions/${s.id}`} className={linkClass}>{s.title}</Link> : s.title);

  return (
    <>
      <PageHead label="Sessions" title={staff ? school.name : "Club sessions"} side={<SchoolPick me={me} schoolId={school.id} />}>{staff ? "Plan sessions, then open one to take the register." : "When and where the club meets, with recordings of sessions you missed."}</PageHead>
      <h2 className="mb-3 font-display font-bold">Coming up</h2>
      <Table head={["Session", "When", "Where"]} empty="No session is planned" rows={coming.map((s) => ({ key: s.id, cells: [name(s), <span key="w" className="whitespace-nowrap">{showTime(s.startsAt)}, {s.minutes} min</span>, <span key="p">{s.place} {s.joinUrl && <a href={s.joinUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>Join online</a>}</span>] }))} />
      <h2 className="mb-3 mt-8 font-display font-bold">Past sessions</h2>
      <Table head={["Session", "When", staff ? "Attendance" : "You", "Recording"]} empty="No past sessions" rows={past.map((s) => ({
        key: s.id,
        cells: [name(s), <span key="w" className="whitespace-nowrap">{showTime(s.startsAt)}</span>,
          staff ? (s.attendance.length ? `${came(s)} of ${s.attendance.length} came, ${percent(came(s), s.attendance.length)}%` : <Badge key="a" tone="gold">Register not taken</Badge>)
            : s.attendance[0] ? <Badge key="a" tone={s.attendance[0].status === "ABSENT" ? "bad" : "good"}>{words(s.attendance[0].status)}</Badge> : "Not marked",
          s.recordingUrl ? <a key="r" href={s.recordingUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>Watch</a> : "None"],
      }))} />
      {staff && <Card title="Plan a session" className="mt-8 max-w-2xl"><ActionForm action={addSession} submit="Add session"><input type="hidden" name="schoolId" value={school.id} /><SessionFields /></ActionForm></Card>}
    </>
  );
}
