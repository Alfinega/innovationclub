import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { CURRICULUM } from "@/lib/curriculum";
import { percent } from "@/lib/rules";
import { lessonProgress } from "@/lib/scores";
import { Bar, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Lessons" };

export default async function LessonsPage() {
  const me = await requireUser();
  const lessons = await lessonProgress(me.id);
  const current = lessons.find((l) => !l.done)?.trimester ?? 1;
  return (
    <>
      <PageHead label="Lessons" title="Six trimesters, step by step">Read a lesson, do its task, then mark it finished. Some practice challenges open when you finish their lesson.</PageHead>
      <div className="max-w-3xl space-y-3">
        {CURRICULUM.map((t) => {
          const n = Number(t.n);
          const list = lessons.filter((l) => l.trimester === n);
          const done = list.filter((l) => l.done).length;
          return (
            <details key={t.n} open={n === current} className="group rounded-xl border border-line bg-surface">
              <summary className="cursor-pointer list-none p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display font-bold"><span className="mr-3 font-mono text-sm font-normal text-brand-text">{t.n}</span>{t.title}</h2>
                  <span className="shrink-0 text-xs text-ink-faint">{done} of {list.length}</span>
                </div>
                <div className="mt-3"><Bar value={percent(done, list.length) ?? 0} label={`Trimester ${n} finished`} /></div>
              </summary>
              <ul className="border-t border-line p-2">
                {list.map((l) => (
                  <li key={l.id}>
                    <Link href={`/dashboard/lessons/${l.slug}`} className="flex items-start gap-3 rounded-lg p-3 hover:bg-surface-2">
                      {l.done ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-good" aria-label="Finished" /> : <Circle size={18} className="mt-0.5 shrink-0 text-ink-faint" aria-label="Not finished" />}
                      <span className="flex-1"><span className="font-medium">{l.title}</span><span className="block text-sm text-ink-faint">{l.summary}</span></span>
                      <span className="shrink-0 text-xs text-ink-faint">{l.minutes} min</span>
                    </Link>
                  </li>
                ))}
                {!list.length && <li className="p-3 text-sm text-ink-faint">Lessons for this trimester are still being written.</li>}
              </ul>
            </details>
          );
        })}
      </div>
    </>
  );
}
