import type { readiness } from "@/lib/progress";
import { Badge, Bar, Card, Table } from "./ui";
import { showDay, words } from "@/lib/format";

export default function Readiness({ data }: { data: Awaited<ReturnType<typeof readiness>> }) {
  return (
    <div className="space-y-6">
      <Card title="Certificate progress" side={<Badge tone={data.ready ? "good" : "plain"}>{data.ready ? "Ready" : "In progress"}</Badge>}>
        <ul className="space-y-4">
          {data.checks.map((c) => (
            <li key={c.name}>
              <p className="mb-1.5 flex justify-between text-sm"><span>{c.name}</span><span className={(c.value ?? 0) >= c.need ? "text-good" : "text-ink-faint"}>{c.value === null ? "Nothing yet" : `${c.value}%`}, needs {c.need}%</span></p>
              <Bar value={c.value ?? 0} label={c.name} />
            </li>
          ))}
        </ul>
      </Card>
      <div><h2 className="mb-3 font-display font-bold">Marks</h2><Table head={["Work", "Mark"]} empty="No marked work yet" rows={data.work.map((w) => ({ key: w.id, cells: [w.assignment.title, `${w.mark} of ${w.assignment.maxMarks}`] }))} /></div>
      <div><h2 className="mb-3 font-display font-bold">Attendance</h2><Table head={["Session", "Day", "Marked"]} empty="No sessions marked yet" rows={data.attendance.map((a) => ({ key: a.sessionId, cells: [a.session.title, showDay(a.session.startsAt), words(a.status)] }))} /></div>
    </div>
  );
}
