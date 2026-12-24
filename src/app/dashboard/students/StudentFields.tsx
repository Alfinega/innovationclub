import type { Student } from "@prisma/client";
import { Check, Field, Pick } from "@/components/form";
import { CLASSES } from "@/lib/format";

export default function StudentFields({ v }: { v?: Student }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" name="firstName" defaultValue={v?.firstName} minLength={2} required />
        <Field label="Last name" name="lastName" defaultValue={v?.lastName} minLength={2} required />
        <Field label="Other names" name="otherNames" defaultValue={v?.otherNames ?? ""} />
        <Pick label="Class" name="className" options={CLASSES.map((c) => [c, c])} defaultValue={v?.className} required />
        <Field label="Stream" name="stream" defaultValue={v?.stream ?? ""} />
        <Pick label="Gender" name="gender" blank="Not given" options={[["Female", "Female"], ["Male", "Male"]]} defaultValue={v?.gender ?? ""} />
        <Field label="Phone" name="phone" type="tel" maxLength={20} defaultValue={v?.phone ?? ""} />
        <Field label="Email" name="email" type="email" defaultValue={v?.email ?? ""} />
      </div>
      <div className="flex gap-6"><Check label="Innovation Club" name="innovation" defaultChecked={v?.innovation ?? true} /><Check label="AI Club" name="ai" defaultChecked={v?.ai} /></div>
    </>
  );
}
