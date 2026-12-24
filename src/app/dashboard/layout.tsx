import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import Shell, { type NavGroup, type NavItem } from "@/components/Shell";
import { endSession, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLES } from "@/lib/format";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s — Innovation Club" }, robots: { index: false } };

const link = (text: NavItem["text"], path = text.toLowerCase().replaceAll(" ", "-")): NavItem => ({ text, href: `/dashboard/${path}` });
const home: NavItem = { text: "Home", href: "/dashboard" };
const you = [link("Notifications"), link("Support"), link("Account")];
const teaching: NavGroup = { name: "Teaching", items: [link("Assignments"), link("Sessions"), link("Lessons"), link("Practice"), link("Library"), link("Leaderboard")] };
const school = (...more: NavItem[]): NavGroup => ({ name: "Your school", items: [link("Students"), link("Teams"), link("Fees"), ...more] });
const staffTabs = [home, link("Students"), link("Assignments"), link("Sessions")];

/** Each role's menu, and the four places its phone tab bar opens. */
const NAV: Record<Role, { groups: NavGroup[]; tabs: NavItem[] }> = {
  STUDENT: {
    groups: [
      { items: [home] },
      { name: "Learn", items: [link("Lessons"), link("Practice"), link("Assignments"), link("Sessions"), link("Library")] },
      { name: "You", items: [link("My progress", "progress"), link("Leaderboard"), ...you] },
    ],
    tabs: [home, link("Lessons"), link("Practice"), link("Assignments")],
  },
  PATRON: { groups: [{ items: [home] }, school(), teaching, { name: "You", items: you }], tabs: staffTabs },
  OPERATOR: { groups: [{ items: [home] }, school(link("People")), teaching, { name: "You", items: you }], tabs: staffTabs },
  ADMIN: {
    groups: [
      { items: [home] },
      { name: "Schools", items: [link("Schools"), link("People"), link("Students"), link("Teams"), link("Fees")] },
      teaching,
      { name: "The club", items: [link("Content"), link("Competitions"), link("Gallery"), link("Activity")] },
      { name: "You", items: you },
    ],
    tabs: [home, link("Schools"), link("Students"), link("Content")],
  },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const unread = await db.notification.count({ where: { userId: me.id, readAt: null } });

  async function signOut() {
    "use server";
    await endSession();
    redirect("/login");
  }

  return <Shell name={me.name} role={ROLES[me.role]} school={me.school?.name} {...NAV[me.role]} unread={unread} signOut={signOut}>{children}</Shell>;
}
