import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { showDay, words } from "@/lib/format";
import { ActionForm, Area, Field, Pick } from "@/components/form";
import { Badge, Card, PageHead, Table, linkClass, type Tone } from "@/components/ui";
import { ask } from "./actions";

export const metadata: Metadata = { title: "Support" };
const TONE: Record<string, Tone> = { OPEN: "gold", ANSWERED: "good", CLOSED: "plain" };

export default async function SupportPage() {
  const me = await requireUser();
  const student = me.role === "STUDENT";
  const list = await db.supportRequest.findMany({
    where: me.role === "ADMIN" ? {} : student || !me.schoolId ? { userId: me.id } : { schoolId: me.schoolId },
    include: { user: { select: { name: true } } }, orderBy: [{ status: "asc" }, { updatedAt: "desc" }], take: 100,
  });
  return (
    <>
      <PageHead title="Support" add={student ? "Ask" : undefined}>{student ? "Ask your patron about a lesson, book time with them, report a problem or share an idea." : "Questions from students, with the ones that still wait for an answer first."}</PageHead>
      <Table head={["Subject", ...(student ? [] : ["From"]), "About", "Last change", "State"]} empty={student ? "You haven't asked anything yet" : "No questions yet"} rows={list.map((r) => ({ key: r.id, cells: [<Link key="s" href={`/dashboard/support/${r.id}`} className={linkClass}>{r.subject}</Link>, ...(student ? [] : [r.user.name]), words(r.kind), showDay(r.updatedAt), <Badge key="b" tone={TONE[r.status]}>{r.status === "OPEN" ? "Waiting" : words(r.status)}</Badge>] }))} />
      <Card id="new" title="Ask something" className="mt-8 max-w-2xl">
        <ActionForm action={ask} submit="Send">
          <Pick label="What is it about?" name="kind" options={[["QUESTION", "A lesson or challenge"], ["SESSION", "Book time with my patron"], ["PROBLEM", "Something isn't working"], ["IDEA", "An idea for the club"]]} required />
          <Field label="Subject" name="subject" maxLength={120} required />
          <Area label="Message" name="body" rows={6} hint="Say what you tried and what happened. Leave out passwords." required />
        </ActionForm>
      </Card>
    </>
  );
}
