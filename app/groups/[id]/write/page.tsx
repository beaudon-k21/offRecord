import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { EntryFields } from "@/components/entry-fields";
import { saveEntry } from "@/lib/actions";
import { Doodle } from "@/components/doodle";
import { getGroup, read, type Entry } from "@/lib/group";

export const metadata: Metadata = { title: "Write an entry" };

export default async function Page({ params, searchParams }: PageProps<"/groups/[id]/write">) {
  const [{ id }, { entry }] = await Promise.all([params, searchParams]);
  const { supabase } = await getGroup(id);
  const old = entry ? (await read<Entry[]>(supabase.rpc("my_entries", { g: id }))).find((e) => e.id === entry && !e.throwback) : undefined;
  if (entry && !old) redirect(`/groups/${id}`);
  return (
    <section className="grid max-w-xl gap-4">
      <div className="flex items-end justify-between gap-4">
        <h2>{old ? "Edit your entry" : "Write an entry"}</h2>
        <Doodle art="zip" className="w-26 -rotate-8" />
      </div>
      <p>Leave out names and details that point straight at you. You can change it until the game starts.</p>
      <ActionForm action={saveEntry} label={old ? "Save changes" : "Submit anonymously"}>
        <input type="hidden" name="group" value={id} />
        {old && <input type="hidden" name="entry" value={old.id} />}
        <EntryFields category={old?.category} body={old?.body} />
      </ActionForm>
      <Link href={`/groups/${id}`} className="btn-text justify-self-start">Cancel</Link>
    </section>
  );
}
