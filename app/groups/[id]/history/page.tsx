import type { Metadata } from "next";
import Link from "next/link";
import { LocalDate } from "@/components/local-date";
import { Doodle } from "@/components/doodle";
import { getGroup, read } from "@/lib/group";

export const metadata: Metadata = { title: "History" };

export default async function Page({ params }: PageProps<"/groups/[id]/history">) {
  const { id } = await params;
  const { supabase, userId } = await getGroup(id);
  const games = await read<{ id: string; number: number; status: string; started_at: string }[]>(
    supabase.from("games").select("id, number, status, started_at, game_players!inner(user_id)").eq("group_id", id)
      .eq("game_players.user_id", userId).eq("game_players.playing", true).in("status", ["revealed", "ended"]).order("number", { ascending: false }));
  return (
    <section className="grid gap-4">
      <div className="flex items-end justify-between gap-4">
        <h2>Past games</h2>
        <Doodle art="spiral" className="w-10" />
      </div>
      {games.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {games.map((g) => (
            <li key={g.id}>
              <Link href={`/games/${g.id}?names=shown`} className="grid gap-1 rounded bg-white p-5 shadow-[4px_4px_0_var(--color-deep)]">
                <span className="font-display text-2xl font-bold">Game {g.number}</span>
                <span><LocalDate iso={g.started_at} />{g.status === "ended" && ", ended without a reveal"}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p>Games you’ve played show up here, and any revealed entry can come back as a throwback.</p>}
    </section>
  );
}
