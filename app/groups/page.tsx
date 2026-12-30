import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Doodle } from "@/components/doodle";
import { Field } from "@/components/field";
import { Shell } from "@/components/shell";
import { createGroup, joinGroup } from "@/lib/actions";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your groups" };

export default async function Page() {
  const { supabase, userId } = await requireUser();
  const { data: groups, error } = await supabase.from("groups").select("id, name, admin_id").order("created_at");
  if (error) throw new Error(error.message);
  return (
    <Shell>
      <div className="flex items-end justify-between gap-4">
        <h1>Your groups</h1>
        <Doodle art="bubble" className="w-18 -rotate-6" />
      </div>
      {groups.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {groups.map((g) => (
            <li key={g.id}>
              <Link href={`/groups/${g.id}`} className="grid gap-1 rounded bg-white p-5 shadow-[4px_4px_0_var(--color-deep)]">
                <span className="break-words font-display text-2xl font-bold">{g.name}</span>
                <span>{g.admin_id === userId ? "You’re the administrator" : "Member"}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>You’re not in a group yet. Join one with a code from a friend, or start your own.</p>
      )}
      <div className="grid items-start gap-6 md:grid-cols-2">
        <section className="panel">
          <h2>Join a group</h2>
          <ActionForm action={joinGroup} label="Join group">
            <Field label="Six-character code" name="code" minLength={6} maxLength={6} autoComplete="off" autoCapitalize="characters" className="field uppercase" />
          </ActionForm>
        </section>
        <section className="panel">
          <h2>Create a group</h2>
          <ActionForm action={createGroup} label="Create group">
            <Field label="Group name" name="name" maxLength={40} autoComplete="off" />
          </ActionForm>
        </section>
      </div>
    </Shell>
  );
}
