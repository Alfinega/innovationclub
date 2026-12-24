import { Area, Check, Field } from "@/components/form";
import { CLASSES, kampalaField } from "@/lib/format";

type Values = {
  title: string; startsAt: Date; minutes: number; place: string | null; online: boolean; recordingUrl: string | null;
  classes: string[]; staffOnly: boolean; agenda: string | null; waitingRoom: boolean;
};

const choice = "flex min-h-11 items-center gap-3 text-ink-muted";

/** Who a session is for. The classes show only once "Some classes" is chosen. */
export function ForWhom({ v }: { v?: Pick<Values, "classes" | "staffOnly"> }) {
  const now = v?.staffOnly ? "staff" : v?.classes.length ? "classes" : "school";
  return (
    <fieldset className="group">
      <legend className="font-medium text-ink-muted">Who it&apos;s for</legend>
      {[["school", "Every student in the school"], ["classes", "Some classes"], ["staff", "Staff meeting, which students can't see"]].map(([value, label]) => (
        <label key={value} className={choice}><input type="radio" name="audience" value={value} defaultChecked={value === now} className="size-5 shrink-0 accent-brand" />{label}</label>
      ))}
      <div className="ml-8 hidden flex-wrap gap-x-6 group-has-[[value=classes]:checked]:flex">
        {CLASSES.map((c) => <label key={c} className={choice}><input type="checkbox" name="classes" value={c} defaultChecked={v?.classes.includes(c)} className="size-5 shrink-0 accent-brand" />{c}</label>)}
      </div>
    </fieldset>
  );
}

const waiting = "Let people in one by one, from a waiting room";

export default function SessionFields({ v }: { v?: Values }) {
  return (
    <>
      <Field label="Title" name="title" maxLength={120} defaultValue={v?.title} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts" name="startsAt" type="datetime-local" defaultValue={v && kampalaField(v.startsAt)} required />
        <Field label="Minutes" name="minutes" type="number" min={10} max={600} defaultValue={v?.minutes ?? 90} required />
        <Field label="Place" name="place" placeholder="For example Computer lab 1" defaultValue={v?.place ?? ""} />
      </div>
      <ForWhom v={v} />
      <Area label="What to prepare" name="agenda" maxLength={2000} rows={3} defaultValue={v?.agenda ?? ""} hint="Shown to everyone it's for, before it starts." />
      <div>
        <Check label="Hold it as a live class on this site, with video" name="online" defaultChecked={v?.online} />
        <Check label={waiting} name="waitingRoom" defaultChecked={v?.waitingRoom} />
      </div>
      <Field label="Recording link" name="recordingUrl" type="url" placeholder="https://" defaultValue={v?.recordingUrl ?? ""} hint="Add it after the session so absent students can catch up." />
    </>
  );
}

export function NowFields() {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" name="title" maxLength={120} required />
        <Field label="Minutes" name="minutes" type="number" min={10} max={600} defaultValue={60} required />
      </div>
      <ForWhom />
      <Check label={waiting} name="waitingRoom" />
    </>
  );
}
