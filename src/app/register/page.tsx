import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { ActionForm, Check, Field, Pick } from "@/components/form";
import { linkClass } from "@/components/ui";
import { db } from "@/lib/db";
import { CLASSES } from "@/lib/format";
import { register } from "./actions";

export const metadata: Metadata = { title: "Register" };
export const dynamic = "force-dynamic";

const pairs = (list: string[]): [string, string][] => list.map((x) => [x, x]);

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ school?: string | string[] }> }) {
  // A patron's link names their school.
  const { school } = await searchParams;
  const schools = await db.school
    .findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } })
    .catch(() => []);
  return (
    <>
      <Navbar />
      <main id="main" className="mx-auto max-w-3xl px-5 pt-10 sm:px-6 sm:pt-16">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Join Innovation Club</h1>
        <p className="mb-8 mt-4 max-w-2xl text-lg text-ink-muted">Fill in your details. Your patron checks them, then gives you a username and a one-time code to sign in. Only the boxes with a star have to be filled in.</p>

        <ActionForm action={register} submit="Send my registration" keep className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="First name" name="firstName" autoComplete="given-name" minLength={2} required />
            <Field label="Last name" name="lastName" autoComplete="family-name" minLength={2} required />
            <Field label="Other names" name="otherNames" />
            <Pick label="Gender" name="gender" blank="Prefer not to say" options={pairs(["Female", "Male"])} />
            <div>
              <Field label="School" name="school" defaultValue={typeof school === "string" ? school.slice(0, 120) : undefined} list="schools" autoComplete="off" minLength={3} hint="Pick your school as you type, or write its full name if it isn't listed." required />
              <datalist id="schools">{schools.map((s) => <option key={s.id} value={s.name} />)}</datalist>
            </div>
            <Pick label="Class" name="className" blank="Choose your class" options={pairs(CLASSES)} required />
            <Field label="Stream" name="stream" />
            <Pick label="Day or boarding" name="boarding" blank="Choose one" options={[["no", "Day scholar"], ["yes", "Boarding scholar"]]} />
            <Pick label="Term joined" name="termJoined" blank="Choose a term" options={pairs(["Term 1", "Term 2", "Term 3"])} />
            <Field label="Phone" name="phone" type="tel" autoComplete="tel" />
            <Field label="Email" name="email" type="email" autoComplete="email" />
          </div>
          <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          <Check label="My details are correct and I agree to the terms of participation" name="agree" required />
          <p className="text-ink-faint">Read the <Link href="/terms" className={linkClass}>terms of participation</Link>.</p>
        </ActionForm>
      </main>
      <Footer />
    </>
  );
}
