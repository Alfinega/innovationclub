import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLES, showDay } from "@/lib/format";
import { ActionForm, Field, Pick } from "@/components/form";
import { Badge, Card, PageHead, Table } from "@/components/ui";
import { addPerson, newCode, setActive } from "./actions";

export const metadata: Metadata = { title: "People" };

export default async function PeoplePage() {
  const me = await requireUser("ADMIN", "OPERATOR");
  const admin = me.role === "ADMIN";
  const [people, schools] = await Promise.all([
    db.user.findMany({ where: admin ? { role: { not: "STUDENT" } } : { role: "PATRON", schoolId: me.schoolId ?? "" }, include: { school: { select: { name: true } } }, orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }] }),
    admin ? db.school.findMany({ where: { approvedAt: { not: null } }, orderBy: { name: "asc" }, select: { id: true, name: true } }) : [],
  ]);
  return (
    <>
      <PageHead label="People" title={admin ? "Admins, operators and patrons" : "Patrons at your school"}>Accounts are switched off, never deleted, so the record of who did what stays whole. Students are on their own page.</PageHead>
      <Table head={["Name", "Username", "Role", "School", "Last sign-in", ""]} empty="Nobody yet" rows={people.map((p) => ({
        key: p.id,
        cells: [<span key="n" className={p.active ? "" : "text-ink-faint line-through"}>{p.name}</span>, <span key="u" className="font-mono text-xs">{p.username}</span>, ROLES[p.role], p.school?.name ?? "All", p.lastLoginAt ? showDay(p.lastLoginAt) : <Badge key="l">{p.passwordHash ? "Never" : "Code not used"}</Badge>,
          <div key="a" className="flex flex-wrap gap-4">
            {p.active && <ActionForm action={newCode} submit="New code" quiet className="" confirm={p.passwordHash ? `Make a new code for ${p.name}? They can use it to choose a new password.` : undefined}><input type="hidden" name="userId" value={p.id} /></ActionForm>}
            {p.id !== me.id && <ActionForm action={setActive} submit={p.active ? "Switch off" : "Switch on"} quiet className="" confirm={p.active ? `Switch off ${p.name}'s account? They are signed out at once.` : undefined}><input type="hidden" name="userId" value={p.id} /></ActionForm>}
          </div>],
      }))} />
      <Card title={admin ? "Add a person" : "Add a patron"} className="mt-8 max-w-2xl">
        <ActionForm action={addPerson} submit="Add and make a code">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="name" minLength={3} required />
            <Field label="Email" name="email" type="email" hint="Optional. They can sign in with it too." />
            {admin && <Pick label="Role" name="role" options={[["PATRON", "Patron, runs one school's club"], ["OPERATOR", "School operator, also manages its patrons"], ["ADMIN", "Admin, every school"]]} required />}
            {admin && <Pick label="School" name="schoolId" blank="None, for an admin" options={schools.map((s) => [s.id, s.name])} />}
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
