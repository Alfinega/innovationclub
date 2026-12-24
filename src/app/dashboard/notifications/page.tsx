import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime } from "@/lib/format";
import { ActionForm } from "@/components/form";
import { Empty, PageHead, linkClass } from "@/components/ui";
import { readAll } from "./actions";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const me = await requireUser();
  const list = await db.notification.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="max-w-2xl">
      <PageHead label="Notifications" title="What's new" side={list.some((n) => !n.readAt) && <ActionForm action={readAll} submit="Mark all as read" quiet className="" />} />
      {list.length ? (
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
          {list.map((n) => (
            <li key={n.id} className="flex gap-3 p-4 text-sm">
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.readAt ? "" : "bg-brand"}`} aria-label={n.readAt ? undefined : "New"} />
              <span className="flex-1">{n.href ? <Link href={n.href} className={linkClass}>{n.title}</Link> : n.title}{n.body && <span className="block text-ink-faint">{n.body}</span>}</span>
              <span className="shrink-0 text-xs text-ink-faint">{showTime(n.createdAt)}</span>
            </li>
          ))}
        </ul>
      ) : <Empty title="Nothing new">News about your sessions, work and questions shows here.</Empty>}
    </div>
  );
}
