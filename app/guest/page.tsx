import type { Metadata } from "next";
import Link from "next/link";
import { GuestForm } from "@/components/guest-form";
import { PrivacyNote } from "@/components/privacy-note";
import { Card } from "@/components/shell";
import { safeNext } from "@/lib/site";

export const metadata: Metadata = { title: "Play as a guest", referrer: "no-referrer" };

export default async function Page({ searchParams }: PageProps<"/guest">) {
  const next = safeNext((await searchParams).next);
  const invited = next.startsWith("/join/");
  return (
    <Card title={invited ? "You’re invited" : "Play as a guest"}>
      <p>{invited ? "A friend sent you a group code. Add your name to join." : "No email or password needed."} Your place is saved in this browser only.</p>
      <GuestForm next={next} label={invited ? "Join the group" : "Start playing"} />
      <PrivacyNote />
      <div className="flex flex-wrap gap-x-5">
        <Link href={`/login?next=${next}`} className="btn-text">Log in</Link>
        <Link href={`/signup?next=${next}`} className="btn-text">Create an account</Link>
      </div>
    </Card>
  );
}
