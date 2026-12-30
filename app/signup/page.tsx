import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/field";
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
        <Field label="Name your friends know you by" name="name" maxLength={20} autoComplete="nickname" />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password, at least 8 characters" name="password" type="password" minLength={8} autoComplete="new-password" />
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="adult" required className="size-6 accent-ink" /> I’m 18 or older
        </label>
      </ActionForm>
      <p className="rounded-2xl bg-soft p-4">
        No player or group administrator can see who wrote an entry before the reveal. The person who runs this site’s
        database could look it up, so don’t share anything that would cause real harm.
      </p>
      <p>Already have an account? <Link href={`/login?next=${next}`} className="btn-text">Log in</Link></p>
    </Card>
  );
}
