import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/field";
import { PrivacyNote } from "@/components/privacy-note";
import { Card } from "@/components/shell";
import { playAsGuest } from "@/lib/actions";
import { safeNext } from "@/lib/site";

export const metadata: Metadata = { title: "Play as a guest", referrer: "no-referrer" };

export default async function Page({ searchParams }: PageProps<"/guest">) {
  const next = safeNext((await searchParams).next);
  const invited = next.startsWith("/join/");
  return (
    <Card title={invited ? "You’re invited" : "Play as a guest"}>
      <p>{invited ? "A friend sent you a group code. Add your name to join." : "No email or password needed."} Your place is saved in this browser only.</p>
      <ActionForm action={playAsGuest} label={invited ? "Join the group" : "Start playing"}>
        <input type="hidden" name="next" value={next} />
        <Field label="Name your friends know you by" name="name" maxLength={20} autoComplete="nickname" />
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="adult" required className="size-6 accent-ink" /> I’m 18 or older
        </label>
      </ActionForm>
      <PrivacyNote />
      <div className="flex flex-wrap gap-x-5">
        <Link href={`/login?next=${next}`} className="btn-text">Log in</Link>
        <Link href={`/signup?next=${next}`} className="btn-text">Create an account</Link>
      </div>
    </Card>
  );
}
