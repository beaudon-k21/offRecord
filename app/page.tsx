import Link from "next/link";
import { redirect } from "next/navigation";
import { Doodle } from "@/components/doodle";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect("/groups");
  return (
    <main className="mx-auto grid max-w-md gap-6 px-5 py-9 md:max-w-5xl md:grid-cols-2 md:gap-x-16 md:gap-y-4 md:py-24">
      <div className="grid gap-4 self-end">
        <div className="flex items-start justify-between gap-4">
          <h1 className="max-w-60 text-[64px]! leading-[0.92]! md:max-w-72 md:text-[80px]!">Off Record</h1>
          <Doodle art="disguise" className="mt-1 w-28 rotate-9 md:w-32" />
        </div>
        <p className="text-lg">Your friends confess anonymously. You all argue about who wrote it. Then the names come out.</p>
      </div>
      <figure className="relative mt-9 mr-2 md:row-span-2 md:mt-0 md:self-center">
        <Doodle art="eyes" className="absolute right-9 bottom-full w-23 translate-y-0.5 -rotate-1 md:w-32" />
        <div className="slip -rotate-[1.5deg]">
          <p className="font-semibold text-mute">Confession</p>
          <blockquote className="font-display text-[28px] font-extrabold leading-[1.12] md:text-4xl">
            I told everyone I was sick. I was at the other party.
          </blockquote>
          <figcaption className="flex items-center gap-3">
            Written by <span role="img" aria-label="hidden author" className="h-8 w-32 rounded-xs bg-ink" />
          </figcaption>
        </div>
      </figure>
      <div className="self-start">
        {/* The penguin stands on the button. */}
        <div className="flex items-end justify-between pr-1 pl-5">
          <Doodle art="penguin" className="-mb-0.5 w-24" />
          <Doodle art="star" className="mb-14 w-10 rotate-12" />
          <Doodle art="zip" className="mb-6 w-32 -rotate-8" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/guest" className="btn btn-go col-span-2 min-h-14">Play as a guest</Link>
          <Link href="/signup" className="btn min-h-14 px-2">Create an account</Link>
          <Link href="/login" className="btn min-h-14 px-2">Log in</Link>
        </div>
      </div>
    </main>
  );
}
