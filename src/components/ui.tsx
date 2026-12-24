import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

/** The title is the word people pressed to get here. The label under it says whose page or what kind. */
export function PageHead({ label, title, children, side }: { label?: string; title: string; children?: ReactNode; side?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] font-bold sm:text-4xl">{title}</h1>
        {label && <p className="mt-1.5 font-medium text-ink-muted">{label}</p>}
        {children && <div className="mt-2 max-w-2xl text-ink-faint">{children}</div>}
      </div>
      {side}
    </div>
  );
}

/** Numbers to glance at, in one strip. */
export function Stats({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className={`mb-7 grid ${items.length === 3 ? "grid-cols-3" : "grid-cols-2"} gap-x-6 gap-y-4 border-y border-line py-4 sm:flex sm:flex-wrap sm:gap-x-12`}>
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="text-sm text-ink-faint">{label}</dt>
          <dd className="text-xl font-bold sm:text-2xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Card({ id, title, side, children, className = "" }: { id?: string; title?: string; side?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`rounded-xl border border-line bg-surface p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          {side}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ title, children, as: Tag = "p" }: { title: string; children?: ReactNode; as?: "p" | "h1" }) {
  return (
    <div className="rounded-xl border border-dashed border-edge p-8 text-center">
      <Tag className="text-lg font-bold">{title}</Tag>
      {children && <div className="mx-auto mt-2 max-w-md text-ink-faint">{children}</div>}
    </div>
  );
}

const TONES = {
  plain: "bg-surface-2 text-ink-muted",
  brand: "bg-brand/12 text-brand-text",
  good: "bg-good/12 text-good",
  bad: "bg-bad/12 text-bad",
  gold: "bg-gold-fill/20 text-gold",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-sm ${TONES[tone]}`}>{children}</span>;
}

export function Table({ head, rows, empty }: { head: string[]; rows: { key: string; cells: ReactNode[] }[]; empty: string }) {
  if (!rows.length) return <Empty title={empty} />;
  return (
    <div className="relative overflow-x-auto rounded-xl border border-line bg-surface" tabIndex={0} role="region" aria-label={`Table of ${head.filter(Boolean).join(", ").toLowerCase()}, scrolls sideways`}>
      <table className="w-full border-collapse text-[0.95rem]">
        <thead>
          <tr className="border-b border-line bg-surface-2 text-left text-ink-muted">
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-4 py-3 font-medium">{h || <span className="sr-only">Actions</span>}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-line align-top last:border-0">
              {r.cells.map((c, i) => <td key={i} className="px-4 py-3">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-leaf" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  );
}

export function Pills({ label, items }: { label: string; items: { href: string; text: string; on: boolean }[] }) {
  return (
    <nav aria-label={label} className="mb-5 flex flex-wrap gap-2">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.on ? "page" : undefined}
          className={`flex min-h-11 items-center rounded-lg border px-4 ${i.on ? "border-brand bg-brand font-medium text-white" : "border-edge text-ink-muted hover:bg-surface-2"}`}
        >
          {i.text}
        </Link>
      ))}
    </nav>
  );
}

/** What needs someone, as big rows to press. */
export function ToDo({ items, none }: { items: { count: number; text: string; href: string }[]; none: string }) {
  if (!items.length) return <p className="text-ink-muted">{none}</p>;
  return (
    <ul className="-mx-2">
      {items.map((i) => (
        <li key={i.href}>
          <Link href={i.href} className="flex min-h-14 items-center gap-4 rounded-lg px-2 hover:bg-surface-2">
            <span className="flex h-10 min-w-10 items-center justify-center rounded-lg bg-gold-fill/25 px-2 text-xl font-bold text-gold">{i.count}</span>
            <span className="flex-1 text-lg font-medium">{i.text}</span>
            <ChevronRight size={20} aria-hidden className="text-ink-faint" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The padding makes a link in a line of text easier to hit without moving the lines apart. */
export const linkClass = "py-2.5 font-medium text-brand-text underline decoration-brand-text/40 underline-offset-4 hover:decoration-current";
export const buttonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand px-5 font-medium text-white hover:bg-brand-dim disabled:opacity-60";
export const secondButtonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-edge px-5 font-medium text-ink hover:bg-surface-2 disabled:opacity-60";
