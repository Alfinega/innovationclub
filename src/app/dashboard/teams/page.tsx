import type { Metadata } from "next";
import { requireUser, schoolInScope, STAFF } from "@/lib/auth";
import { db } from "@/lib/db";
import { showDay, ugx, words } from "@/lib/format";
import NoSchool from "@/components/NoSchool";
import SchoolPick from "@/components/SchoolPick";
import { ActionForm, Pick } from "@/components/form";
import { Badge, Card, Empty, PageHead, Table } from "@/components/ui";
import { addToTeam, removeEntry, setEntry } from "./actions";

export const metadata: Metadata = { title: "Teams" };

export default async function TeamsPage({ searchParams }: { searchParams: Promise<{ school?: string }> }) {
  const me = await requireUser(...STAFF);
  const school = await schoolInScope(me, (await searchParams).school);
  if (!school) return <NoSchool me={me} title="Teams" />;
  const [competitions, students] = await Promise.all([
    db.competition.findMany({ orderBy: [{ open: "desc" }, { startsOn: "desc" }], take: 20, include: { entries: { where: { schoolId: school.id }, include: { student: true }, orderBy: { category: "asc" } } } }),
    db.student.findMany({ where: { schoolId: school.id, status: "ACTIVE" }, orderBy: { firstName: "asc" }, select: { id: true, firstName: true, lastName: true, className: true } }),
  ]);
  return (
    <>
      <PageHead title="Teams" label={school.name} side={<SchoolPick me={me} schoolId={school.id} />}>One student for each category, and one category for each student.</PageHead>
      {!competitions.length && <Empty title="No competition is open">The club admin adds competitions. You&apos;ll build your team here.</Empty>}
      <div className="space-y-8">
        {competitions.map((c) => {
          const taken = new Set(c.entries.map((e) => e.category));
          const chosen = new Set(c.entries.map((e) => e.studentId));
          const free = c.categories.filter((x) => !taken.has(x));
          return (
            <Card key={c.id} title={c.name} side={<Badge tone={c.open ? "good" : "plain"}>{c.open ? "Entries open" : "Closed"}</Badge>}>
              <p className="text-ink-faint">{c.stage}, {showDay(c.startsOn)} to {showDay(c.endsOn)}. {c.entries.length} of {c.categories.length} categories filled.{c.feePerLearner > 0 && ` Entry is ${ugx(c.feePerLearner)} for each student, ${ugx(c.feePerLearner * c.entries.filter((e) => e.status !== "OUT").length)} for this team.`}</p>
              {c.details && <p className="mt-2 whitespace-pre-line text-ink-muted">{c.details}</p>}
              <div className="mt-4">
                <Table head={["Category", "Student", "State", ""]} empty="Nobody chosen yet" rows={c.entries.map((e) => ({
                  key: e.id,
                  cells: [e.category, `${e.student.firstName} ${e.student.lastName}`,
                    <ActionForm key="s" action={setEntry} submit="Save" quiet keep className="flex items-center gap-2"><input type="hidden" name="entryId" value={e.id} /><select name="status" aria-label="State" defaultValue={e.status} className="field !mt-0 !w-auto !py-1">{["SELECTED", "CONFIRMED", "QUALIFIED", "OUT"].map((x) => <option key={x} value={x}>{words(x)}</option>)}</select></ActionForm>,
                    c.open && <ActionForm key="r" action={removeEntry} submit="Remove" quiet className="" confirm={`Take ${e.student.firstName} off the team?`}><input type="hidden" name="entryId" value={e.id} /></ActionForm>],
                }))} />
              </div>
              {c.open && free.length > 0 && (
                <div className="mt-5"><ActionForm action={addToTeam} submit="Add to team">
                  <input type="hidden" name="competitionId" value={c.id} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Pick label="Category" name="category" options={free.map((x) => [x, x])} required />
                    <Pick label="Student" name="studentId" blank="Choose a student" options={students.filter((s) => !chosen.has(s.id)).map((s) => [s.id, `${s.firstName} ${s.lastName}, ${s.className}`])} required />
                  </div>
                </ActionForm></div>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
