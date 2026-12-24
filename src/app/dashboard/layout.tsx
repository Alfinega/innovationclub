import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import Shell, { type NavItem } from "@/components/Shell";
import { endSession, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLES } from "@/lib/format";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s — Innovation Club" }, robots: { index: false } };

const link = (text: NavItem["text"], path = text.toLowerCase().replaceAll(" ", "-")): NavItem => ({ text, href: `/dashboard/${path}` });
const learn = [link("Lessons"), link("Practice"), link("Leaderboard"), link("Assignments"), link("Sessions"), link("Library")];
const staff = [link("Students"), ...learn, link("Teams"), link("Fees")];
const NAV: Record<Role, NavItem[]> = {
  STUDENT: [...learn, link("My progress", "progress")],
  PATRON: staff,
  OPERATOR: [...staff, link("People")],
  ADMIN: [link("Schools"), link("People"), ...staff, link("Content"), link("Competitions"), link("Gallery"), link("Activity")],
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const unread = await db.notification.count({ where: { userId: me.id, readAt: null } });
  const light = (await cookies()).get("look")?.value === "light";

  async function signOut() {
    "use server";
    await endSession();
    redirect("/login");
  }

  const nav: NavItem[] = [
    { href: "/dashboard", text: "Home" }, ...NAV[me.role], link("Support"), { ...link("Notifications"), count: unread }, link("Account"),
  ];
  return (
    <div id="app" className={`bg-bg text-ink ${light ? "light" : ""}`} suppressHydrationWarning>
      <Shell name={me.name} role={ROLES[me.role]} school={me.school?.name} nav={nav} signOut={signOut}>{children}</Shell>
    </div>
  );
}
