import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRACKS, words } from "@/lib/format";
import { Badge, PageHead, Pills, Table, buttonClass, linkClass } from "@/components/ui";

export const metadata: Metadata = { title: "Content" };

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireUser("ADMIN");
  const practice = (await searchParams).show === "challenges";
  const state = (on: boolean) => <Badge tone={on ? "good" : "plain"}>{on ? "Published" : "Hidden"}</Badge>;
  return (
    <>
      <PageHead label="Content" title="Lessons and challenges" side={<Link href={`/dashboard/content/${practice ? "challenges" : "lessons"}/new`} className={buttonClass}>{practice ? "New challenge" : "New lesson"}</Link>}>What every school sees. Hidden items stay with you until you publish them.</PageHead>
      <Pills label="Show" items={[{ href: "/dashboard/content", text: "Lessons", on: !practice }, { href: "/dashboard/content?show=challenges", text: "Challenges", on: practice }]} />
      {practice ? (
        <Table head={["Title", "Subject", "Level", "Kind", "Solved by", "State"]} empty="No challenges yet" rows={(await db.challenge.findMany({ orderBy: [{ track: "asc" }, { difficulty: "asc" }], include: { _count: { select: { solves: true } } } })).map((c) => ({ key: c.id, cells: [<Link key="t" href={`/dashboard/content/challenges/${c.id}`} className={linkClass}>{c.title}</Link>, TRACKS[c.track], words(c.difficulty), words(c.kind), c._count.solves, state(c.published)] }))} />
      ) : (
        <Table head={["Trimester", "Title", "Finished by", "State"]} empty="No lessons yet" rows={(await db.lesson.findMany({ orderBy: [{ trimester: "asc" }, { position: "asc" }], include: { _count: { select: { progress: true } } } })).map((l) => ({ key: l.id, cells: [`${l.trimester}.${l.position}`, <Link key="t" href={`/dashboard/content/lessons/${l.id}`} className={linkClass}>{l.title}</Link>, l._count.progress, state(l.published)] }))} />
      )}
    </>
  );
}
