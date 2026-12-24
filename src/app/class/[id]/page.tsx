import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { showTime } from "@/lib/format";
import { placeIn } from "@/lib/live";
import Room from "./Room";

export const metadata: Metadata = { title: "Live class", robots: { index: false } };

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const session = await db.clubSession.findUnique({ where: { id: (await params).id } });
  const place = session && placeIn(me, session);
  if (!session || !place || !session.online) notFound();
  const light = (await cookies()).get("look")?.value === "light";
  return (
    <div id="app" className={`min-h-screen bg-bg text-ink ${light ? "light" : ""}`}>
      <main id="main" className="mx-auto max-w-7xl px-4 py-5 sm:px-6"><Room id={session.id} host={place === "host"} title={session.title} when={`${showTime(session.startsAt)}, ${session.minutes} minutes`} /></main>
    </div>
  );
}
