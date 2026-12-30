import type { Metadata } from "next";
import { Ranks } from "@/components/ranks";
import { Doodle } from "@/components/doodle";
import { getGroup, read, type Score } from "@/lib/group";

export const metadata: Metadata = { title: "Rankings" };

export default async function Page({ params }: PageProps<"/groups/[id]/rankings">) {
  const { id } = await params;
  const { supabase, userId } = await getGroup(id);
  const [scores, members] = await Promise.all([
    read<Score[]>(supabase.rpc("group_scores", { g: id })),
    read<{ user_id: string; profiles: { display_name: string } }[]>(
      supabase.from("group_members").select("user_id, profiles(display_name)").eq("group_id", id)),
  ]);
  const names = Object.fromEntries(members.map((m) => [m.user_id, m.profiles.display_name]));
  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <section className="panel">
        <div className="flex items-end justify-between gap-4">
        <h2>All games</h2>
        <Doodle art="crown" className="w-14 rotate-10" />
      </div>
        {scores.length ? <Ranks scores={scores} names={names} me={userId} /> : <p>Rankings appear after your first reveal.</p>}
      </section>
      <section className="grid gap-3">
        <h2>How points work</h2>
        <p>A right guess earns 100 points. Each person who guesses wrong on your entry earns you 50.</p>
      </section>
    </div>
  );
}
