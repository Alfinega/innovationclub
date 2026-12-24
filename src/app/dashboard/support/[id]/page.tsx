import Link from "next/link";
import { notFound } from "next/navigation";
import { mayUseSchool, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime, words } from "@/lib/format";
import { ActionForm, Area } from "@/components/form";
import { Card, PageHead, linkClass } from "@/components/ui";
import { close, reply } from "../actions";

export default async function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const r = await db.supportRequest.findUnique({ where: { id: (await params).id }, include: { user: { select: { name: true } }, messages: { orderBy: { createdAt: "asc" }, include: { user: { select: { name: true } } } } } });
  if (!r || (r.userId !== me.id && !mayUseSchool(me, r.schoolId))) notFound();
  return (
    <div className="max-w-2xl">
      <PageHead label={words(r.kind)} title={r.subject}>From {r.user.name}. <Link href="/dashboard/support" className={linkClass}>All questions</Link></PageHead>
      <ol className="space-y-3">
        {r.messages.map((m) => (
          <li key={m.id} className={`rounded-xl border p-4 ${m.userId === me.id ? "ml-6 border-brand/30 bg-brand/10" : "mr-6 border-line bg-surface"}`}>
            <p className="text-xs text-ink-faint">{m.userId === me.id ? "You" : m.user.name}, {showTime(m.createdAt)}</p>
            <p className="mt-1 whitespace-pre-line break-words text-sm">{m.body}</p>
          </li>
        ))}
      </ol>
      {r.status === "CLOSED" ? <p className="mt-6 text-sm text-ink-faint">This question is closed.</p> : (
        <Card className="mt-6">
          <ActionForm action={reply} submit="Send reply"><input type="hidden" name="requestId" value={r.id} /><Area label="Reply" name="body" required /></ActionForm>
          <div className="mt-4 border-t border-line pt-3"><ActionForm action={close} submit="Close this question" quiet className=""><input type="hidden" name="requestId" value={r.id} /></ActionForm></div>
        </Card>
      )}
    </div>
  );
}
