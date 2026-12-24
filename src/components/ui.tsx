import Link from "next/link";
import type { ReactNode } from "react";

export function PageHead({ label, title, children, side }: { label: string; title: string; children?: ReactNode; side?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="font-mono text-xs uppercase tracking-wider text-ink-faint">{label}</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-sm text-ink-faint">{children}</div>}
      </div>
      {side}
    </div>
  );
}

export function Stats({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(([label, value], i) => (
        <div key={label} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <dd className={`font-display text-2xl font-bold sm:text-3xl ${i === 0 ? "text-brand-text" : ""}`}>{value}</dd>
          <dt className="mt-1 text-xs text-ink-faint">{label}</dt>
        </div>
      ))}
    </dl>
  );
}

export function Card({ title, side, children, className = "" }: { title?: string; side?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display font-bold">{title}</h2>
          {side}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ title, children, as: Tag = "p" }: { title: string; children?: ReactNode; as?: "p" | "h1" }) {
  return (
    <div className="rounded-xl border border-dashed border-line p-8 text-center">
      <Tag className="font-display font-bold">{title}</Tag>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-ink-faint">{children}</div>}
    </div>
  );
}

const TONES = {
  plain: "border-line text-ink-faint",
  brand: "border-brand/40 bg-brand/10 text-brand-text",
  good: "border-good/40 bg-good/10 text-good",
  bad: "border-bad/40 bg-bad/10 text-bad",
  gold: "border-gold/40 bg-gold/10 text-gold",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-xs ${TONES[tone]}`}>{children}</span>;
}

export function Table({ head, rows, empty }: { head: string[]; rows: { key: string; cells: ReactNode[] }[]; empty: string }) {
  if (!rows.length) return <Empty title={empty} />;
  return (
    <div className="relative overflow-x-auto rounded-xl border border-line bg-surface" tabIndex={0} role="region" aria-label="Table, scrolls sideways">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-line bg-surface-2 text-left text-ink-faint">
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
    <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, value)}%` }} />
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
          className={`rounded-lg border px-3 py-1.5 text-sm ${i.on ? "border-brand/50 bg-brand/10 text-brand-text" : "border-line text-ink-faint hover:text-ink"}`}
        >
          {i.text}
        </Link>
      ))}
    </nav>
  );
}

export const linkClass = "text-brand-text hover:underline";
export const buttonClass = "inline-block rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dim";
