"use client";

import { enterAsGuest, type FormState } from "@/lib/actions";
import { createClient } from "@/lib/supabase/client";
import { ActionForm } from "./action-form";
import { Field } from "./field";

/**
 * Signs in from the visitor's own browser. Supabase limits new guests per network address, and signing in
 * through our server would make every guest share its address.
 */
async function play(state: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim();
  if (!name) return { error: "Use a name of 1 to 20 characters." };
  const supabase = createClient();
  // Already signed in, for example in another tab: keep that account.
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously({ options: { data: { display_name: name } } });
    if (error?.code === "anonymous_provider_disabled") return { error: "Guest play is switched off for this site." };
    if (error?.code === "over_request_rate_limit") return { error: "Too many guests joined from this network. Try again in an hour." };
    if (error) return { error: "Something went wrong. Please try again." };
  }
  return enterAsGuest(state, form);
}

export function GuestForm({ next, label }: { next: string; label: string }) {
  return (
    <ActionForm action={play} label={label}>
      <input type="hidden" name="next" value={next} />
      <Field label="Name your friends know you by" name="name" maxLength={20} />
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="adult" required className="size-6 accent-ink" /> I’m 18 or older
      </label>
    </ActionForm>
  );
}
