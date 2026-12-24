import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { showDay, ugx, words } from "@/lib/format";
import { ActionForm, Area, Field } from "@/components/form";
import { Badge, Card, Empty, PageHead, Table } from "@/components/ui";
import { addCompetition, toggleCompetition } from "./actions";

export const metadata: Metadata = { title: "Competitions" };

export default async function CompetitionsPage() {
  await requireUser("ADMIN");
  const list = await db.competition.findMany({ orderBy: { startsOn: "desc" }, include: { entries: { include: { school: { select: { name: true } }, student: { select: { firstName: true, lastName: true } } }, orderBy: [{ category: "asc" }] } } });
  return (
    <>
      <PageHead label="Competitions" title="Competitions and entries">Add one, and each school&apos;s patron builds a team for it on their Teams page.</PageHead>
      {!list.length && <Empty title="No competitions yet" />}
      <div className="space-y-6">
        {list.map((c) => (
          <Card key={c.id} title={c.name} side={<span className="flex items-center gap-3"><Badge tone={c.open ? "good" : "plain"}>{c.open ? "Entries open" : "Closed"}</Badge><ActionForm action={toggleCompetition} submit={c.open ? "Close entries" : "Open again"} quiet className=""><input type="hidden" name="competitionId" value={c.id} /></ActionForm></span>}>
            <p className="mb-4 text-sm text-ink-faint">{c.stage}, {showDay(c.startsOn)} to {showDay(c.endsOn)}{c.feePerLearner > 0 && `, ${ugx(c.feePerLearner)} for each student`}</p>
            <Table head={["Category", "Student", "School", "State"]} empty="No entries yet" rows={c.entries.map((e) => ({ key: e.id, cells: [e.category, `${e.student.firstName} ${e.student.lastName}`, e.school.name, words(e.status)] }))} />
          </Card>
        ))}
      </div>
      <Card title="Add a competition" className="mt-8 max-w-2xl">
        <ActionForm action={addCompetition} submit="Add competition">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" name="name" required /><Field label="Stage" name="stage" placeholder="For example School round" required />
            <Field label="Starts" name="startsOn" type="date" required /><Field label="Ends" name="endsOn" type="date" required />
            <Field label="Fee for each student in UGX" name="fee" type="number" min={0} defaultValue={0} required />
          </div>
          <Area label="Categories, one on each line" name="categories" defaultValue={"Web design\nPython\nJavaScript\nData\nMobile app"} rows={5} required />
          <Area label="Details" name="details" rows={3} />
        </ActionForm>
      </Card>
    </>
  );
}
