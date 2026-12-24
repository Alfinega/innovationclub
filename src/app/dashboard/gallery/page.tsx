import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ActionForm, Area, Field, Pick } from "@/components/form";
import { Card, PageHead, Table, linkClass } from "@/components/ui";
import { addProject, removeProject } from "./actions";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage() {
  await requireUser("ADMIN");
  const [projects, schools] = await Promise.all([
    db.galleryProject.findMany({ orderBy: { createdAt: "desc" }, include: { school: { select: { name: true } } } }),
    db.school.findMany({ where: { approvedAt: { not: null } }, orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <PageHead label="Gallery" title="Student projects">Projects you add here show on the public Projects page. Use a first name and one initial for each student.</PageHead>
      <Table head={["Project", "Students", "Trimester", "School", ""]} empty="No projects yet" rows={projects.map((p) => ({ key: p.id, cells: [<a key="a" href={p.url} target="_blank" rel="noopener noreferrer" className={linkClass}>{p.title}</a>, p.studentNames, p.trimester, p.school.name, <ActionForm key="r" action={removeProject} submit="Remove" quiet className="" confirm={`Remove "${p.title}" from the public page?`}><input type="hidden" name="projectId" value={p.id} /></ActionForm>] }))} />
      <Card title="Add a project" className="mt-8 max-w-2xl">
        <ActionForm action={addProject} submit="Add project">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" name="title" required /><Field label="Link" name="url" type="url" placeholder="https://" required />
            <Field label="Students" name="studentNames" placeholder="Nakato B., Okello J." required /><Pick label="Trimester" name="trimester" options={["1", "2", "3", "4", "5", "6"].map((n) => [n, n])} required />
            <Pick label="School" name="schoolId" options={schools.map((s) => [s.id, s.name])} required />
          </div>
          <Area label="Description" name="description" rows={2} maxLength={400} />
        </ActionForm>
      </Card>
    </>
  );
}
