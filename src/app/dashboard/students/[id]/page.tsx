import Link from "next/link";
import { notFound } from "next/navigation";
import { mayUseSchool, requireUser, STAFF } from "@/lib/auth";
import { db } from "@/lib/db";
import { showDay, words } from "@/lib/format";
import { readiness } from "@/lib/progress";
import Readiness from "@/components/Readiness";
import { ActionForm } from "@/components/form";
import { Badge, Card, PageHead, linkClass } from "@/components/ui";
import StudentFields from "../StudentFields";
import { editStudent, markLeft, newStudentCode } from "../actions";

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser(...STAFF);
  const s = await db.student.findUnique({ where: { id: (await params).id }, include: { user: { select: { username: true, passwordHash: true } } } });
  if (!s || !mayUseSchool(me, s.schoolId)) notFound();
  const id = <input type="hidden" name="studentId" value={s.id} />;
  return (
    <>
      <PageHead label={s.className} title={`${s.firstName} ${s.lastName}`} side={<Badge tone={s.status === "ACTIVE" ? "good" : "gold"}>{s.status === "PENDING" ? "Waiting" : words(s.status)}</Badge>}>Registered {showDay(s.createdAt)}. <Link href="/dashboard/students" className={linkClass}>All students</Link>, <Link href={`/dashboard/fees?student=${s.id}`} className={linkClass}>fees</Link></PageHead>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Card title="Sign-in">
            <p className="mb-4 text-sm text-ink-muted">{s.user ? <>Username <span className="font-mono">{s.user.username}</span>. {s.user.passwordHash ? "They have set a password." : "They haven't used their code yet."}</> : "No account yet."}</p>
            <ActionForm action={newStudentCode} submit={s.user ? "Make a new code" : "Accept and make a code"} confirm={s.user?.passwordHash ? "Make a new code? They can use it to choose a new password. The old password works until they do." : undefined}>{id}</ActionForm>
            {s.status !== "LEFT" && <div className="mt-5 border-t border-line pt-4"><ActionForm action={markLeft} submit="Mark as left the club" quiet className="" confirm={`Mark ${s.firstName} as left? Their sign-in stops now. Their record stays.`}>{id}</ActionForm></div>}
          </Card>
          <Card title="Details"><ActionForm action={editStudent} submit="Save details" keep>{id}<StudentFields v={s} /></ActionForm></Card>
        </div>
        <Readiness data={await readiness(s)} />
      </div>
    </>
  );
}
