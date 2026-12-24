import type { Metadata } from "next";
import Link from "next/link";
import type { StudentStatus } from "@prisma/client";
import { requireUser, schoolInScope, STAFF } from "@/lib/auth";
import { db } from "@/lib/db";
import { showDay } from "@/lib/format";
import SchoolPick from "@/components/SchoolPick";
import { ActionForm, Field } from "@/components/form";
import { Badge, Card, Empty, PageHead, Pills, Table, linkClass } from "@/components/ui";
import StudentFields from "./StudentFields";
import { acceptStudents, addStudent } from "./actions";

export const metadata: Metadata = { title: "Students" };
const SHOW: [StudentStatus, string][] = [["ACTIVE", "Active"], ["PENDING", "Waiting"], ["LEFT", "Left"]];

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ school?: string; show?: string; q?: string }> }) {
  const me = await requireUser(...STAFF);
  const q = await searchParams;
  const school = await schoolInScope(me, q.school);
  if (!school) return <Empty title="No school to show yet" />;
  const status = SHOW.find(([s]) => s === q.show)?.[0] ?? "ACTIVE";
  const search = (q.q ?? "").trim().slice(0, 60);
  const has = { contains: search, mode: "insensitive" as const };
  const [list, counts] = await Promise.all([
    db.student.findMany({
      where: { schoolId: school.id, status, ...(search && { OR: [{ firstName: has }, { lastName: has }, { className: has }, { user: { username: has } }] }) },
      orderBy: [{ className: "asc" }, { firstName: "asc" }], take: 500, include: { user: { select: { username: true, passwordHash: true, lastLoginAt: true } } },
    }),
    db.student.groupBy({ by: ["status"], where: { schoolId: school.id }, _count: true }),
  ]);
  const count = (s: StudentStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  const inSchool = me.role === "ADMIN" ? `&school=${school.id}` : "";
  const name = (s: (typeof list)[number]) => <Link href={`/dashboard/students/${s.id}`} className={linkClass}>{s.firstName} {s.lastName}</Link>;

  return (
    <>
      <PageHead label="Students" title={school.name} side={<SchoolPick me={me} schoolId={school.id} />}>Students register at /register, or you can add them here. Each one gets their own username and one-time code.</PageHead>
      {!school.approvedAt && <p className="mb-5 rounded-lg border border-gold/40 bg-gold/10 p-3 text-sm text-gold">This school is waiting for the club admin to approve it.</p>}
      <Pills label="Show" items={SHOW.map(([s, text]) => ({ href: `/dashboard/students?show=${s}${inSchool}`, text: `${text} ${count(s)}`, on: s === status }))} />
      {status === "PENDING" ? (
        // The form stays in place when the list empties, so the one-time codes it shows are not lost.
          <Card title="New registrations">
            <ActionForm action={acceptStudents} submit="Accept and make codes" empty={!list.length}>
              {!list.length && <p className="text-sm text-ink-faint">No registrations are waiting.</p>}
              <ul className="divide-y divide-line">
                {list.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                    <input type="checkbox" name="id" value={s.id} aria-label={`Accept ${s.firstName} ${s.lastName}`} className="size-4 accent-brand" />
                    <span className="flex-1">{name(s)}<span className="block text-xs text-ink-faint">{s.className}{s.stream && `, ${s.stream}`}{s.phone && `, ${s.phone}`}</span></span>
                    <span className="text-xs text-ink-faint">{showDay(s.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </ActionForm>
          </Card>
      ) : (
        <>
          <form method="get" role="search" className="mb-4 flex max-w-md items-end gap-2">
            <input type="hidden" name="show" value={status} />{me.role === "ADMIN" && <input type="hidden" name="school" value={school.id} />}
            <div className="flex-1"><Field label="Find by name, class or username" name="q" type="search" defaultValue={search} /></div>
            <button className="rounded-lg border border-line px-4 py-2 text-sm hover:border-ink-faint">Find</button>
          </form>
          <Table head={["Name", "Class", "Username", "Clubs", "Last sign-in"]} empty={search ? "Nobody matches" : "No students here yet"} rows={list.map((s) => ({
            key: s.id,
            cells: [name(s), `${s.className}${s.stream ? `, ${s.stream}` : ""}`, <span key="u" className="font-mono text-xs">{s.user?.username ?? "None"}</span>, <span key="c" className="flex gap-1">{s.innovation && <Badge tone="brand">Innovation</Badge>}{s.ai && <Badge tone="gold">AI</Badge>}</span>, s.user?.lastLoginAt ? showDay(s.user.lastLoginAt) : <Badge key="l">{s.user?.passwordHash ? "Never" : "Code not used"}</Badge>],
          }))} />
        </>
      )}
      <Card title="Add a student" className="mt-8 max-w-2xl"><ActionForm action={addStudent} submit="Add student"><input type="hidden" name="schoolId" value={school.id} /><StudentFields /></ActionForm></Card>
    </>
  );
}
