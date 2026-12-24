import Link from "next/link";
import { Empty, linkClass } from "@/components/ui";

export default function DeniedPage() {
  return <Empty as="h1" title="This page isn't part of your account">If you think it should be, ask your patron or the club admin. <Link href="/dashboard" className={linkClass}>Go to your home page</Link></Empty>;
}
