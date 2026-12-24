import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/format";
import { ActionForm, Field } from "@/components/form";
import { Card, PageHead } from "@/components/ui";
import { changePassword } from "./actions";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const me = await requireUser();
  const rows: [string, string | undefined | null][] = [["Name", me.name], ["Username", me.username], ["Email", me.email], ["Role", ROLES[me.role]], ["School", me.school?.name], ["Class", me.student?.className]];
  return (
    <div className="max-w-xl space-y-6">
      <PageHead label="Account" title="Your details" />
      <Card>
        <dl className="divide-y divide-line text-sm">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-ink-faint">{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="mt-4 text-xs text-ink-faint">Something wrong here? Ask your patron or the club admin to change it.</p>
      </Card>
      <Card title="Change your password">
        <ActionForm action={changePassword} submit="Change password">
          <Field label="Current password" name="now" type="password" autoComplete="current-password" required />
          <Field label="New password" name="next" type="password" autoComplete="new-password" minLength={10} hint="At least 10 characters." required />
          <Field label="New password again" name="again" type="password" autoComplete="new-password" minLength={10} required />
        </ActionForm>
      </Card>
    </div>
  );
}
