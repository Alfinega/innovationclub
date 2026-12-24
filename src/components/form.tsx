"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { Result } from "@/lib/actions";
import { buttonClass } from "@/components/ui";

type Action = (prev: Result, data: FormData) => Promise<Result>;

export function Feedback({ state }: { state: Result }) {
  return (
    <div aria-live="polite">
      {state.error && <p className="rounded-lg border border-bad/40 bg-bad/10 px-3 py-2 text-bad">{state.error}</p>}
      {state.ok && <p className="rounded-lg border border-good/40 bg-good/10 px-3 py-2 text-good">{state.ok}</p>}
      {state.code && (
        <div className="mt-2 rounded-lg border border-gold/40 bg-gold-fill/15 p-3">
          <p className="mb-2 text-ink-muted">Shown once. Give each person their own line: they enter it at /activate and choose a password.</p>
          <ul className="space-y-1 font-mono">
            {state.code.map((c) => <li key={c.username}>{c.username} <span className="text-gold">{c.code}</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ActionForm({
  action, children, submit, confirm, keep = false, quiet = false, empty = false, className = "space-y-4",
}: {
  action: Action; children?: ReactNode; submit: string; confirm?: string;
  /** Leaves what was typed in place after saving, for edit forms. */
  keep?: boolean;
  /** A small text button, for table rows. */
  quiet?: boolean;
  /** Nothing to send: hides the button and keeps the last message. */
  empty?: boolean;
  className?: string;
}) {
  const [state, run, pending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && !keep) form.current?.reset();
  }, [state, keep]);

  return (
    <form
      ref={form}
      className={className}
      // Used only if the page's script has not loaded yet; it keeps the form a POST.
      action={run}
      // Sent by hand so that a refused form keeps what the person typed.
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {children}
      {!empty && <button
        disabled={pending}
        className={quiet ? "min-h-11 shrink-0 whitespace-nowrap font-medium text-brand-text underline decoration-brand-text/40 underline-offset-4 hover:decoration-current disabled:opacity-60 md:min-h-8" : buttonClass}
      >
        {pending ? "Saving…" : submit}
      </button>}
      <Feedback state={state} />
    </form>
  );
}

const labelClass = "block font-medium text-ink-muted";

export function Field({ label, hint, ...input }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={labelClass}>
      {label}{input.required && <span className="text-ink-faint"> *</span>}
      <input {...input} className="field" />
      {hint && <span className="mt-1 block text-sm font-normal text-ink-faint">{hint}</span>}
    </label>
  );
}

export function Area({ label, hint, ...input }: { label: string; hint?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={labelClass}>
      {label}{input.required && <span className="text-ink-faint"> *</span>}
      <textarea rows={4} {...input} className="field" />
      {hint && <span className="mt-1 block text-sm font-normal text-ink-faint">{hint}</span>}
    </label>
  );
}

export function Pick({ label, options, blank, ...input }: { label: string; options: [value: string, text: string][]; blank?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className={labelClass}>
      {label}{input.required && <span className="text-ink-faint"> *</span>}
      <select {...input} className="field">
        {blank !== undefined && <option value="">{blank}</option>}
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );
}

export function Check({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-ink-muted">
      <input type="checkbox" {...input} className="size-5 shrink-0 accent-brand" /> {label}
    </label>
  );
}

/** Changes the page address as soon as something is chosen, for school and filter pickers. */
export function AutoPick(props: { name: string; label: string; value: string; options: [string, string][]; blank?: string }) {
  return (
    <form method="get">
      <label className="text-ink-faint">
        {props.label}
        <select name={props.name} defaultValue={props.value} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="field !w-auto ml-2">
          {props.blank !== undefined && <option value="">{props.blank}</option>}
          {props.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </label>
      <noscript><button className="ml-2 underline">Show</button></noscript>
    </form>
  );
}
