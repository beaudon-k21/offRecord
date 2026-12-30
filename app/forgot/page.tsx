import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/field";
import { Card } from "@/components/shell";
import { forgotPassword } from "@/lib/actions";

export const metadata: Metadata = { title: "Forgot password" };

export default function Page() {
  return (
    <Card title="Forgot password">
      <ActionForm action={forgotPassword} label="Email me a link">
        <Field label="Email" name="email" type="email" autoComplete="email" />
      </ActionForm>
    </Card>
  );
}
