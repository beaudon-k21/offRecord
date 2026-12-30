import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect("/groups");
  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-2 md:items-center md:gap-14 md:py-24">
      <div className="grid gap-6">
        <h1>Off Record</h1>
        <p className="text-lg">Your friends confess anonymously. You all argue about who wrote it. Then the names come out.</p>
        <div className="grid gap-3">
          <Link href="/guest" className="btn btn-go">Play as a guest</Link>
          <Link href="/signup" className="btn">Create an account</Link>
          <Link href="/login" className="btn">Log in</Link>
        </div>
      </div>
      <figure className="slip">
        <p className="font-semibold text-mute">Confession</p>
        <blockquote className="font-display text-2xl font-bold leading-tight sm:text-3xl">
          I said I was stuck in traffic. I was in the parking lot finishing a burger I didn’t want to share.
        </blockquote>
        <figcaption className="flex items-center gap-3">
          Written by <span role="img" aria-label="hidden author" className="h-8 w-32 rounded-xs bg-ink" />
        </figcaption>
      </figure>
    </main>
  );
}
