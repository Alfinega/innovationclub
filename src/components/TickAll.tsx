"use client";

/** Ticks or clears every box of one name in the same form. */
export default function TickAll({ name, label }: { name: string; label: string }) {
  return (
    <label className="flex min-h-11 items-center gap-3 font-medium">
      <input type="checkbox" className="size-5 accent-brand" onChange={(e) => {
        const on = e.target.checked;
        e.target.form?.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name="${name}"]`).forEach((box) => { box.checked = on; });
      }} />
      {label}
    </label>
  );
}
