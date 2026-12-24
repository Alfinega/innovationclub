import Link from "next/link";
import { Check } from "lucide-react";
import type { streak, weeklyPoints } from "@/lib/rules";

const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" });
const short = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function Streak({ now, best, today, lastSeven }: ReturnType<typeof streak>) {
  return (
    <>
      <p className="flex items-baseline gap-3"><span className="text-3xl font-bold">{days(now)}</span><span className="text-ink-faint">Best: {days(best)}</span></p>
      <ol className="mt-4 grid grid-cols-7 gap-1.5 text-center text-sm text-ink-faint" aria-label="The last seven days">
        {lastSeven.map((d) => (
          <li key={d.day}>
            <span className={`mx-auto mb-1 flex size-9 items-center justify-center rounded-full border ${d.done ? "border-leaf bg-leaf text-white" : "border-line bg-surface-2"}`}>{d.done && <Check size={16} aria-hidden />}</span>
            {weekday.format(new Date(d.day))}<span className="sr-only">{d.done ? ", you learned" : ", nothing yet"}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-ink-muted">{today ? "Today counts. See you tomorrow." : now ? "Finish a lesson, try a challenge or hand in work today to carry it on." : "Finish a lesson, try a challenge or hand in work to start one."}</p>
    </>
  );
}

/** One bar for each week. Every bar can be focused or hovered for its number, and the same numbers are in a table. */
export function WeeklyPoints({ weeks }: { weeks: ReturnType<typeof weeklyPoints> }) {
  const top = Math.max(...weeks.map((w) => w.points));
  if (!top) return <p className="text-sm text-ink-faint">Your points for each week show here once you solve a challenge.</p>;
  const last = weeks.length - 1;
  const best = weeks.findLastIndex((w) => w.points === top);
  return (
    <>
      <div className="flex h-44 items-stretch gap-0.5 border-b border-line pt-6" role="group" aria-label="Points for each of the last 12 weeks">
        {weeks.map((w, i) => (
          <div key={w.start} tabIndex={0} role="img" aria-label={`Week of ${short.format(new Date(w.start))}: ${w.points} points`} className="group relative flex flex-1 flex-col items-center justify-end">
            <span className={`mb-1 text-xs text-ink-muted ${i === best || (i === last && w.points) ? "" : "invisible group-hover:visible group-focus:visible"}`} aria-hidden>{w.points}</span>
            <span className="w-full max-w-6 rounded-t bg-brand group-hover:bg-brand-text group-focus:bg-brand-text" style={{ height: `${(w.points / top) * 80}%` }} aria-hidden />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-ink-faint" aria-hidden><span>Week of {short.format(new Date(weeks[0].start))}</span><span>This week</span></div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-ink-faint">Show as a table</summary>
        <table className="mt-2 w-full max-w-xs">
          <thead><tr className="text-left text-ink-faint"><th className="py-1 font-medium">Week of</th><th className="py-1 text-right font-medium">Points</th></tr></thead>
          <tbody>{[...weeks].reverse().map((w) => <tr key={w.start} className="border-t border-line"><td className="py-1">{short.format(new Date(w.start))}</td><td className="py-1 text-right">{w.points}</td></tr>)}</tbody>
        </table>
      </details>
    </>
  );
}

/** The hill from the front page, as this student's own: one step for each trimester, filled as its lessons are finished. */
export function Climb({ steps }: { steps: { n: number; title: string; done: number; of: number }[] }) {
  const here = steps.find((s) => s.done < s.of)?.n;
  return (
    <ol className="flex items-end gap-1 sm:gap-2">
      {steps.map((s) => {
        const full = s.of > 0 && s.done === s.of;
        return (
          <li key={s.n} className="min-w-0 flex-1 text-center">
            {s.n === here && <span className="mb-1 block text-sm font-bold leading-tight text-brand-text">You are here</span>}
            <Link
              href={`/dashboard/lessons#trimester-${s.n}`} aria-label={`Trimester ${s.n}, ${s.title}: ${s.done} of ${s.of} lessons finished`} style={{ height: 48 + s.n * 13 }}
              className={`relative flex flex-col items-center justify-end overflow-hidden rounded-t-lg border-t-8 bg-surface-2 pb-2 ${s.done ? "border-leaf" : "border-edge/50"} ${s.n === here ? "outline-2 outline-brand-text" : ""}`}
            >
              <span aria-hidden className="absolute inset-x-0 bottom-0 bg-leaf/30" style={{ height: `${s.of ? (s.done / s.of) * 100 : 0}%` }} />
              <span className="relative flex items-center gap-1 text-lg font-bold">{full && <Check size={18} aria-hidden className="text-good" />}{s.n}</span>
            </Link>
            <span className="mt-1 block text-sm text-ink-faint" aria-hidden>{s.done} of {s.of}</span>
          </li>
        );
      })}
    </ol>
  );
}
