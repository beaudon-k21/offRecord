import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { Shell } from "@/components/shell";
import { deleteAccount, setName, setPassword } from "@/lib/actions";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account" };

export default async function Page() {
  const { supabase, userId, email, isGuest } = await requireUser();
  const { data } = await supabase.from("profiles").select("display_name").eq("id", userId).single();
  return (
    <Shell>
      <h1>Account</h1>
      <p className="break-words">
        {isGuest ? "You’re playing as a guest. Your place is saved in this browser only, so you can’t get back in from another device or after clearing it." : `Signed in as ${email}`}
      </p>
      <div className="grid items-start gap-6 md:grid-cols-2">
        <section className="panel">
          <h2>Name</h2>
          <ActionForm action={setName} label="Save name">
            <Field label="Name your friends see" name="name" maxLength={20} defaultValue={data?.display_name} />
          </ActionForm>
        </section>
        {!isGuest && (
          <section className="panel">
            <h2>Password</h2>
            <ActionForm action={setPassword} label="Change password">
              <PasswordField label="New password, at least 8 characters" minLength={8} autoComplete="new-password" />
            </ActionForm>
          </section>
        )}
        <section className="panel">
          <h2>{isGuest ? "Leave guest play" : "Delete account"}</h2>
          <p>
            This can’t be undone. Entries you haven’t played yet are deleted. Entries from past games stay, without your
            name. If you run a group, its longest-standing member takes over.
          </p>
          <ActionForm action={deleteAccount} label={isGuest ? "Delete my guest profile" : "Delete my account"} buttonClass="btn">
            <Field label="Type DELETE to confirm" name="confirm" />
          </ActionForm>
        </section>
      </div>
    </Shell>
  );
}
