import type { Metadata } from "next";
import { requireUser, schoolInScope, STAFF } from "@/lib/auth";
import { db } from "@/lib/db";
import { kampalaField, showDay, ugx, words } from "@/lib/format";
import { feeBalance } from "@/lib/rules";
import NoSchool from "@/components/NoSchool";
import SchoolPick from "@/components/SchoolPick";
import { ActionForm, Field, Pick } from "@/components/form";
import { Badge, Card, Empty, PageHead, Pills, Stats } from "@/components/ui";
import { addFee, cancelPayment, recordPayment } from "./actions";

export const metadata: Metadata = { title: "Fees" };

export default async function FeesPage({ searchParams }: { searchParams: Promise<{ school?: string; student?: string; show?: string }> }) {
  const me = await requireUser(...STAFF);
  const q = await searchParams;
  const picked = q.student ? await db.student.findUnique({ where: { id: q.student } }) : null;
  const school = await schoolInScope(me, picked?.schoolId ?? q.school);
  if (!school) return <NoSchool me={me} title="Fees" />;
  const only = picked?.schoolId === school.id ? picked : null;
  const [fees, students] = await Promise.all([
    db.fee.findMany({ where: { student: { schoolId: school.id, ...(only && { id: only.id }) } }, orderBy: { dueOn: "asc" }, include: { student: true, payments: { orderBy: { paidOn: "asc" } } } }),
    db.student.findMany({ where: { schoolId: school.id, status: "ACTIVE" }, orderBy: { firstName: "asc" } }),
  ]);
  const today = kampalaField(new Date()).slice(0, 10);
  const rows = fees.map((fee) => ({ ...fee, left: feeBalance(fee) }));
  const owing = rows.filter((r) => r.left > 0);
  const late = owing.filter((r) => kampalaField(r.dueOn).slice(0, 10) < today);
  const charged = rows.reduce((s, r) => s + r.amount, 0);
  const left = owing.reduce((s, r) => s + r.left, 0);
  const all = q.show === "all" || Boolean(only);
  const inSchool = me.role === "ADMIN" ? `&school=${school.id}` : "";

  return (
    <>
      <PageHead title="Fees" add="Add a fee" label={only ? `${only.firstName} ${only.lastName}` : school.name} side={<SchoolPick me={me} schoolId={school.id} />}>A record only. No money moves through this page.</PageHead>
      <Stats items={[["Still to pay", ugx(left)], ["Received", ugx(charged - left)], ["Fees owing", owing.length], ["Past the due day", late.length]]} />
      {!only && <Pills label="Show" items={[{ href: `/dashboard/fees?show=owing${inSchool}`, text: "Still owing", on: !all }, { href: `/dashboard/fees?show=all${inSchool}`, text: "Everything", on: all }]} />}
      <div className="space-y-3">
        {(all ? rows : owing).map((r) => (
          <details key={r.id} className="rounded-xl border border-line bg-surface p-4">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3">
              <span className="basis-full font-medium sm:flex-1 sm:basis-0">{r.student.firstName} {r.student.lastName}<span className="block text-sm font-normal text-ink-faint">{r.title}, due {showDay(r.dueOn)}</span></span>
              <span>{r.left > 0 ? `${ugx(r.left)} left of ${ugx(r.amount)}` : ugx(r.amount)}</span>
              {r.left <= 0 ? <Badge tone="good">Paid</Badge> : late.includes(r) ? <Badge tone="bad">Late</Badge> : r.left < r.amount ? <Badge tone="gold">Part paid</Badge> : <Badge>Not paid</Badge>}
            </summary>
            {r.payments.length > 0 && (
              <ul className="mt-4 space-y-2 border-t border-line pt-3">
                {r.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3">
                    <span className={`flex-1 ${p.cancelledAt ? "text-ink-faint line-through" : ""}`}>{ugx(p.amount)}, {words(p.method).toLowerCase()}{p.reference && `, ${p.reference}`}, {showDay(p.paidOn)}</span>
                    {p.cancelledAt ? <Badge>Cancelled</Badge> : <ActionForm action={cancelPayment} submit="Cancel" quiet className="" confirm={`Cancel this record of ${ugx(p.amount)}? It stays on the page, crossed out.`}><input type="hidden" name="paymentId" value={p.id} /></ActionForm>}
                  </li>
                ))}
              </ul>
            )}
            {r.left > 0 && (
              <div className="mt-4 border-t border-line pt-4"><ActionForm action={recordPayment} submit="Record payment">
                <input type="hidden" name="feeId" value={r.id} />
                <div className="grid gap-4 sm:grid-cols-4">
                  <Field label="Amount received" name="amount" type="number" min={1} max={r.left} required />
                  <Pick label="Paid by" name="method" options={[["MOBILE_MONEY", "Mobile money"], ["CASH", "Cash"], ["BANK", "Bank"]]} required />
                  <Field label="Reference" name="reference" maxLength={80} />
                  <Field label="Day paid" name="paidOn" type="date" max={today} defaultValue={today} required />
                </div>
              </ActionForm></div>
            )}
          </details>
        ))}
        {!(all ? rows : owing).length && <Empty title={rows.length ? "Every fee is paid" : "No fees set yet"} />}
      </div>
      <Card id="new" title="Add a fee" className="mt-8 max-w-2xl">
        <ActionForm action={addFee} submit="Add fee">
          <input type="hidden" name="schoolId" value={school.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Pick label="Who pays" name="who" options={[["all", `All ${students.length} active students`], ...students.map((s): [string, string] => [s.id, `${s.firstName} ${s.lastName}`])]} defaultValue={only?.id ?? "all"} required />
            <Field label="What it's for" name="title" placeholder="For example Term 1 lessons" maxLength={100} required />
            <Field label="Amount in UGX, each" name="amount" type="number" min={500} required />
            <Field label="Due day" name="dueOn" type="date" required />
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
