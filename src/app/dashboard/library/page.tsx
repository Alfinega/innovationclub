import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ActionForm, Area, Field } from "@/components/form";
import { Badge, Card, Empty, PageHead, Pills, linkClass } from "@/components/ui";
import { addResource, removeResource, toggleSaved } from "./actions";

export const metadata: Metadata = { title: "Library" };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ q?: string; subject?: string }> }) {
  const me = await requireUser();
  const { q = "", subject = "" } = await searchParams;
  const all = await db.resource.findMany({ orderBy: { title: "asc" }, include: { saved: { where: { userId: me.id } } } });
  const subjects = [...new Set(all.map((r) => r.category))].sort();
  const needle = q.trim().toLowerCase();
  const list = all.filter((r) => (subject === "saved" ? r.saved.length : !subject || r.category === subject) && `${r.title} ${r.author ?? ""} ${r.summary}`.toLowerCase().includes(needle));
  const href = (s: string) => `/dashboard/library?${new URLSearchParams({ ...(s && { subject: s }), ...(q && { q }) })}`;
  return (
    <>
      <PageHead label="Library" title="Books and guides">Free to read online. Each one opens on its own site.</PageHead>
      <form method="get" role="search" className="mb-5 flex max-w-md items-end gap-2">
        {subject && <input type="hidden" name="subject" value={subject} />}
        <div className="flex-1"><Field label="Search the library" name="q" type="search" defaultValue={q} /></div>
        <button className="rounded-lg border border-line px-4 py-2 text-sm hover:border-ink-faint">Search</button>
      </form>
      <Pills label="Subject" items={[{ href: href(""), text: "All", on: !subject }, { href: href("saved"), text: "Saved", on: subject === "saved" }, ...subjects.map((s) => ({ href: href(s), text: s, on: subject === s }))]} />
      {list.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((r) => (
            <li key={r.id} className="flex flex-col rounded-xl border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-3"><a href={r.url} target="_blank" rel="noopener noreferrer" className={`font-medium ${linkClass}`}>{r.title}</a><Badge>{r.category}</Badge></div>
              {r.author && <p className="mt-1 text-xs text-ink-faint">{r.author}</p>}
              <p className="mb-3 mt-2 flex-1 text-sm text-ink-muted">{r.summary}</p>
              <div className="flex gap-4">
                <ActionForm action={toggleSaved} submit={r.saved.length ? "Saved, remove" : "Save for later"} quiet className=""><input type="hidden" name="resourceId" value={r.id} /></ActionForm>
                {me.role === "ADMIN" && <ActionForm action={removeResource} submit="Delete" quiet className="" confirm={`Delete "${r.title}" from the library?`}><input type="hidden" name="resourceId" value={r.id} /></ActionForm>}
              </div>
            </li>
          ))}
        </ul>
      ) : <Empty title={all.length ? "Nothing matches" : "The library is empty"} />}
      {me.role === "ADMIN" && (
        <Card title="Add to the library" className="mt-8 max-w-2xl">
          <ActionForm action={addResource} submit="Add">
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Title" name="title" required /><Field label="Author" name="author" /><Field label="Subject" name="category" list="subjects" required /><Field label="Link" name="url" type="url" placeholder="https://" required /></div>
            <datalist id="subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
            <Area label="Summary" name="summary" rows={2} maxLength={400} required />
          </ActionForm>
        </Card>
      )}
    </>
  );
}
