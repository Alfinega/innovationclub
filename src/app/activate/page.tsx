import type { Metadata } from "next";
import Link from "next/link";
import AuthPage from "@/components/site/AuthPage";
import { ActionForm, Field } from "@/components/form";
import { linkClass } from "@/components/ui";
import { activate } from "../login/actions";

export const metadata: Metadata = { title: "Set up your account" };

export default function ActivatePage() {
  return (
    <AuthPage
      title="Set up your account"
      intro="Enter the username and one-time code your patron gave you, then choose your own password."
      foot={<p>Already set up? <Link href="/login" className={linkClass}>Sign in</Link></p>}
    >
      <ActionForm action={activate} submit="Set password and sign in" keep>
        <Field label="Username" name="login" autoComplete="username" autoCapitalize="none" required />
        <Field label="One-time code" name="code" autoComplete="off" autoCapitalize="characters" placeholder="ABCDE-23456" required />
        <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={10} hint="At least 10 characters. A short sentence works well." required />
        <Field label="New password again" name="again" type="password" autoComplete="new-password" minLength={10} required />
      </ActionForm>
    </AuthPage>
  );
}
