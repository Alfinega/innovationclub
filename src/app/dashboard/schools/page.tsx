import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { showDay } from "@/lib/format";
import { ActionForm, Field, Pick } from "@/components/form";
import { Badge, Card, Empty, PageHead, linkClass } from "@/components/ui";
import { addSchool, checkSchool, editSchool, mergeSchool } from "./actions";

export const metadata: Metadata = { title: "Schools" };

export default async function SchoolsPage() {
  await requireUser("ADMIN");
  const all = await db.school.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { students: true, users: { where: { role: { in: ["PATRON", "OPERATOR"] }, active: true } } } } } });
  const waiting = all.filter((s) => !s.checkedAt);
  return (
    <>
      <PageHead title="Schools" add="Add a school">A school also joins by itself when a student registers with a new name. You then confirm the name here.</PageHead>
      {waiting.length > 0 && (
        <Card title="New names to check" className="mb-6">
          <ul className="divide-y divide-line">
            {waiting.map((s) => (
              <li key={s.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div><p className="font-medium">{s.name}</p><p className="text-sm text-ink-faint">{s._count.students} registered, first on {showDay(s.createdAt)}</p></div>
                <div className="flex flex-wrap gap-6">
                  <ActionForm action={checkSchool} submit="Name is right" quiet className=""><input type="hidden" name="schoolId" value={s.id} /></ActionForm>
                  {all.length > 1 && <ActionForm action={mergeSchool} submit="Move students, remove name" quiet className="max-w-60" confirm={`Move everyone from "${s.name}" and remove that name?`}><input type="hidden" name="schoolId" value={s.id} /><Pick label="Same as" name="intoId" blank="Choose a school" options={all.filter((x) => x.id !== s.id).map((x) => [x.id, x.name])} required /></ActionForm>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {!all.length && <Empty title="No school yet">Add the first one below, then add its patron on the People page.</Empty>}
      <div className="space-y-3">
        {all.map((s) => (
          <details key={s.id} className="rounded-xl border border-line bg-surface p-4">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3"><span className="flex-1 font-medium">{s.name}</span><span className="text-ink-faint">{s._count.students} students, {s._count.users} staff</span>{!s._count.users && <Badge tone="bad">No patron</Badge>}</summary>
            <p className="mt-3"><Link href={`/dashboard/students?school=${s.id}`} className={linkClass}>See its students</Link></p>
            <div className="mt-4 max-w-lg"><ActionForm action={editSchool} submit="Save" keep><input type="hidden" name="schoolId" value={s.id} /><div className="grid gap-4 sm:grid-cols-2"><Field label="Name" name="name" defaultValue={s.name} required /><Field label="District" name="district" defaultValue={s.district ?? ""} /></div></ActionForm></div>
          </details>
        ))}
      </div>
      <Card id="new" title="Add a school" className="mt-8 max-w-2xl"><ActionForm action={addSchool} submit="Add school"><div className="grid gap-4 sm:grid-cols-2"><Field label="Name" name="name" required /><Field label="District" name="district" /></div></ActionForm></Card>
    </>
  );
}
