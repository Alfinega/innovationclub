import Link from "next/link";
import type { Me } from "@/lib/auth";
import { Empty, PageHead, buttonClass } from "./ui";

/** For a page about one school while there is none to show. */
export default function NoSchool({ me, title }: { me: Me; title: string }) {
  return (
    <>
      <PageHead title={title} />
      {me.role === "ADMIN"
        ? <Empty title="Add a school first"><p>{title} belong to a school, and there is none yet.</p><Link href="/dashboard/schools#new" className={`${buttonClass} mt-4`}>Add a school</Link></Empty>
        : <Empty title="Your account has no school yet">Ask the club admin to add you to your school.</Empty>}
    </>
  );
}
