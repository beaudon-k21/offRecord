import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/field";
import { Card } from "@/components/shell";
import { setPassword } from "@/lib/actions";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Set a new password" };

export default async function Page() {
  await requireUser();
  return (
    <Card title="Set a new password">
      <ActionForm action={setPassword} label="Save password">
        <Field label="New password, at least 8 characters" name="password" type="password" minLength={8} autoComplete="new-password" />
      </ActionForm>
      <Link href="/groups" className="btn-text justify-self-start">Go to your groups</Link>
    </Card>
  );
}
