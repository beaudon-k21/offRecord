import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { PrivacyNote } from "@/components/privacy-note";
import { Card } from "@/components/shell";
import { signUp } from "@/lib/actions";
import { safeNext } from "@/lib/site";

export const metadata: Metadata = { title: "Create an account" };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const next = safeNext((await searchParams).next);
  return (
    <Card title="Create an account">
      <ActionForm action={signUp} label="Create account">
        <input type="hidden" name="next" value={next} />
        <Field label="Name your friends know you by" name="name" maxLength={20} />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <PasswordField label="Password, at least 8 characters" minLength={8} autoComplete="new-password" />
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="adult" required className="size-6 accent-ink" /> I’m 18 or older
        </label>
      </ActionForm>
      <PrivacyNote />
      <p>Already have an account? <Link href={`/login?next=${next}`} className="btn-text">Log in</Link></p>
    </Card>
  );
}
