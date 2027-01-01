import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { PasswordField } from "@/components/password-field";
import { Card } from "@/components/shell";
import { setPassword } from "@/lib/actions";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Set a new password" };

export default async function Page() {
  await requireUser();
  return (
    <Card title="Set a new password">
      <ActionForm action={setPassword} label="Save password">
        <PasswordField label="New password, at least 8 characters" minLength={8} autoComplete="new-password" />
      </ActionForm>
      <Link href="/groups" className="btn-text justify-self-start">Go to your groups</Link>
    </Card>
  );
}
