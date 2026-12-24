import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import AuthPage from "@/components/site/AuthPage";
import { ActionForm, Field } from "@/components/form";
import { linkClass } from "@/components/ui";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentUser()) redirect("/dashboard");
  const { next } = await searchParams;
  return (
    <AuthPage
      title="Sign in"
      intro="For students, patrons and school operators."
      foot={<>
        <p>First time here? <Link href="/activate" className={linkClass}>Use your one-time code</Link></p>
        <p>Forgot your password? Ask your patron for a new code.</p>
      </>}
    >
      <ActionForm action={signIn} submit="Sign in" keep>
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Username or email" name="login" autoComplete="username" autoCapitalize="none" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      </ActionForm>
    </AuthPage>
  );
}
