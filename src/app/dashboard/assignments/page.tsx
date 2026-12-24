import type { Metadata } from "next";
import Link from "next/link";
import { isStaff, requireUser, schoolInScope } from "@/lib/auth";
import { db } from "@/lib/db";
import { kampalaField, showTime, words } from "@/lib/format";
import NoSchool from "@/components/NoSchool";
import SchoolPick from "@/components/SchoolPick";
import { ActionForm, Area, Field, Pick } from "@/components/form";
import { Badge, Card, PageHead, Table, linkClass } from "@/components/ui";
import { addAssignment } from "./actions";

export const metadata: Metadata = { title: "Assignments" };

export default async function AssignmentsPage({ searchParams }: { searchParams: Promise<{ school?: string }> }) {
  const me = await requireUser();
  const school = await schoolInScope(me, (await searchParams).school);
  if (!school) return <NoSchool me={me} title="Assignments" />;
  const staff = isStaff(me);
  const now = new Date();
  const list = await db.assignment.findMany({
    where: { schoolId: school.id, ...(staff ? {} : { opensAt: { lte: now } }) },
    orderBy: { dueAt: "desc" }, take: 100,
    include: { submissions: { where: staff ? {} : { studentId: me.student?.id ?? "" }, select: { mark: true, late: true } } },
  });
  const active = staff ? await db.student.count({ where: { schoolId: school.id, status: "ACTIVE" } }) : 0;

  return (
    <>
      <PageHead title="Assignments" add={staff ? "Set work" : undefined} label={staff ? school.name : undefined} side={<SchoolPick me={me} schoolId={school.id} />}>{staff ? "Set work, then open it to read and mark what students hand in." : "Open one to read it and hand in your work."}</PageHead>
      <Table
        head={["Title", "Kind", "Due", staff ? "Handed in" : "Your work"]}
        empty={staff ? "You haven't set any work yet" : "No work has been set yet"}
        rows={list.map((a) => {
          const mine = a.submissions[0];
          const unmarked = a.submissions.filter((s) => s.mark === null).length;
          return {
            key: a.id,
            cells: [
              <Link key="t" href={`/dashboard/assignments/${a.id}`} className={linkClass}>{a.title}</Link>, words(a.kind),
              <span key="d" className="whitespace-nowrap">{showTime(a.dueAt)}</span>,
              staff ? <span key="s">{a.submissions.length} of {active} {unmarked > 0 && <Badge tone="gold">{unmarked} to mark</Badge>}</span>
                : mine ? mine.mark !== null ? <Badge key="s" tone="good">{mine.mark} of {a.maxMarks}</Badge> : <Badge key="s" tone="brand">Handed in{mine.late && ", late"}</Badge>
                : a.dueAt < now ? <Badge key="s" tone="bad">Overdue</Badge> : <Badge key="s">Not handed in</Badge>,
            ],
          };
        })}
      />
      {staff && (
        <Card id="new" title="Set an assignment" className="mt-8 max-w-2xl">
          <ActionForm action={addAssignment} submit="Add assignment">
            <input type="hidden" name="schoolId" value={school.id} />
            <Field label="Title" name="title" maxLength={120} required />
            <Area label="Instructions" name="instructions" rows={6} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Pick label="Kind" name="kind" options={["HOMEWORK", "TEST", "PRACTICAL", "PROJECT"].map((k) => [k, words(k)])} required />
              <Field label="Marks" name="maxMarks" type="number" min={1} max={1000} defaultValue={20} required />
              <Field label="Opens" name="opensAt" type="datetime-local" defaultValue={kampalaField(now)} required />
              <Field label="Due" name="dueAt" type="datetime-local" defaultValue={kampalaField(new Date(now.getTime() + 7 * 86400_000))} required />
            </div>
          </ActionForm>
        </Card>
      )}
    </>
  );
}
