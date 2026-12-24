import { buttonClass } from "./ui";

/** Shown first on Home and Sessions while a class is live. */
export default function LiveNow({ id, title, since }: { id: string; title: React.ReactNode; since?: string }) {
  return (
    <section aria-label="Live now" className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-good/50 bg-good/10 p-5 sm:p-6">
      <div>
        <p className="flex items-center gap-2 font-medium"><span aria-hidden className="size-2.5 rounded-full bg-good" />Live now</p>
        <h2 className="text-2xl font-bold">{title}</h2>
        {since && <p className="text-ink-muted">Started {since}</p>}
      </div>
      {/* A full page load: only the class page itself may use the camera. */}
      <a href={`/class/${id}`} className={buttonClass}>Join the class</a>
    </section>
  );
}
