import { db } from "@/lib/db";
import type { Me } from "@/lib/auth";
import { AutoPick } from "./form";

/** Lets an admin choose which school a staff page shows. Nobody else sees it. */
export default async function SchoolPick({ me, schoolId }: { me: Me; schoolId?: string }) {
  if (me.role !== "ADMIN") return null;
  const schools = await db.school.findMany({ where: { approvedAt: { not: null } }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  return <AutoPick key={schoolId} name="school" label="School" value={schoolId ?? ""} options={schools.map((s) => [s.id, s.name])} />;
}
