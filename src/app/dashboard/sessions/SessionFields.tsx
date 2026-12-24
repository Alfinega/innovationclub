import { Check, Field } from "@/components/form";
import { kampalaField } from "@/lib/format";

type Values = { title: string; startsAt: Date; minutes: number; place: string | null; online: boolean; recordingUrl: string | null };

export default function SessionFields({ v }: { v?: Values }) {
  return (
    <>
      <Field label="Title" name="title" maxLength={120} defaultValue={v?.title} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts" name="startsAt" type="datetime-local" defaultValue={v && kampalaField(v.startsAt)} required />
        <Field label="Minutes" name="minutes" type="number" min={10} max={600} defaultValue={v?.minutes ?? 90} required />
        <Field label="Place" name="place" placeholder="For example Computer lab 1" defaultValue={v?.place ?? ""} />
      </div>
      <Check label="Hold it as a live class on this site, with video" name="online" defaultChecked={v?.online} />
      <Field label="Recording link" name="recordingUrl" type="url" placeholder="https://" defaultValue={v?.recordingUrl ?? ""} hint="Add it after the session so absent students can catch up." />
    </>
  );
}
