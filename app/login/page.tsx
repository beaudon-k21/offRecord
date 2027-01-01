import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { Card } from "@/components/shell";
import { logIn } from "@/lib/actions";
import { safeNext } from "@/lib/site";

export const metadata: Metadata = { title: "Log in" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  const q = await searchParams;
  const next = safeNext(q.next);
  return (
    <Card title="Log in">
      {q.link === "used" && (
        <p className="rounded-2xl bg-soft p-4">
          That link didn’t sign you in. If you were confirming your email, try logging in. Otherwise, ask for a new link.
        </p>
      )}
      <ActionForm action={logIn} label="Log in">
        <input type="hidden" name="next" value={next} />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <PasswordField label="Password" autoComplete="current-password" />
      </ActionForm>
      <div className="flex flex-wrap gap-x-5">
        <Link href={`/signup?next=${next}`} className="btn-text">Create an account</Link>
        <Link href={`/guest?next=${next}`} className="btn-text">Play as a guest</Link>
        <Link href="/forgot" className="btn-text">Forgot password</Link>
      </div>
    </Card>
  );
}
