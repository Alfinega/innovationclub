import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime, words } from "@/lib/format";
import { PageHead, Table } from "@/components/ui";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage() {
  await requireUser("ADMIN");
  const list = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { user: { select: { name: true } } } });
  return (
    <>
      <PageHead label="Activity" title="Who changed what">The last 200 changes to accounts, marks, money and teams.</PageHead>
      <Table head={["When", "Who", "What", "Details"]} empty="Nothing recorded yet" rows={list.map((a) => ({ key: a.id, cells: [<span key="t" className="whitespace-nowrap">{showTime(a.createdAt)}</span>, a.user?.name ?? "The system", words(a.action), <span key="d" className="break-all font-mono text-xs text-ink-faint">{a.detail ? Object.entries(a.detail as object).map(([k, v]) => `${k}: ${v}`).join(", ") : ""}</span>] }))} />
    </>
  );
}
