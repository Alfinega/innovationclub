import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { readiness } from "@/lib/progress";
import Readiness from "@/components/Readiness";
import { Empty, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "My progress" };

export default async function ProgressPage() {
  const me = await requireUser("STUDENT");
  if (!me.student) return <Empty title="Your account isn't linked to a student record">Ask your patron to fix it.</Empty>;
  return (
    <div className="max-w-3xl">
      <PageHead label="My progress" title="How far you've come">Your patron gives the certificate once all three bars reach their mark.</PageHead>
      <Readiness data={await readiness(me.student)} />
    </div>
  );
}
