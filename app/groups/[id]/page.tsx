import type { Metadata } from "next";
import Link from "next/link";
import { PlayForm } from "@/components/play-form";
import { getGroup, plural, read, type Entry } from "@/lib/group";

export const metadata: Metadata = { title: "Play" };

export default async function Page({ params }: PageProps<"/groups/[id]">) {
  const { id } = await params;
  const { supabase, userId, group, isAdmin } = await getGroup(id);
  const [mine, count, members, games] = await Promise.all([
    read<Entry[]>(supabase.rpc("my_entries", { g: id })),
    read<number>(supabase.rpc("entry_count", { g: id })),
    read<{ user_id: string; profiles: { display_name: string } }[]>(
      supabase.from("group_members").select("user_id, profiles(display_name)").eq("group_id", id).is("left_at", null)),
    read<{ id: string; game_players: { playing: boolean }[] }[]>(
      supabase.from("games").select("id, game_players(playing)").eq("group_id", id).in("status", ["live", "ready"]).eq("game_players.user_id", userId)),
  ]);
  const game = games[0];
  const inGame = game?.game_players[0]?.playing;
  const admin = members.find((m) => m.user_id === group.admin_id)?.profiles.display_name;
  const own = mine.filter((e) => !e.throwback).length;
  const needs = [
    members.length < 4 && `${plural(4 - members.length, "more member")}`,
    count < 3 && `${plural(3 - count, "more entry", "more entries")}`,
  ].filter(Boolean).join(" and ");
  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <section className="panel">
        {game ? (
          <>
            <h2>A game is on</h2>
            {inGame ? <Link href={`/games/${game.id}`} className="btn btn-go">Go to the game</Link>
              : <p>You joined after it started, so you’ll play in the next one.</p>}
            {isAdmin && !inGame && <PlayForm what="end" id={game.id} label="End the game without a reveal" buttonClass="btn-text" />}
          </>
        ) : (
          <>
            <h2>{plural(count, "entry", "entries")} in for the next game</h2>
            <p>Nobody can see who wrote what, or who has written anything yet.</p>
            {needs ? (
              <>
                <p>You need {needs} to play.</p>
                {members.length < 4 && <Link href={`/groups/${id}/members`} className="btn">Invite friends</Link>}
              </>
            ) : isAdmin ? (
              <details>
                <summary className="btn btn-go w-full cursor-pointer">Start the game</summary>
                <div className="mt-4 grid gap-4">
                  <p>Starting locks every entry. Nobody can edit or delete after that.</p>
                  <PlayForm what="start" id={id} label="Lock entries and start" />
                </div>
              </details>
            ) : <p>{admin} starts the game when everyone is ready.</p>}
          </>
        )}
      </section>
      <section className="panel">
        <h2>Your entries</h2>
        {game && <p>These are for the next game.</p>}
        {mine.length > 0 ? (
          <ul className="grid divide-y divide-ink/20">
            {mine.map((e) => (
              <li key={e.id} className="grid gap-1 py-3">
                <span className="text-mute">{e.throwback ? "Throwback, brought back from a past game" : e.category}</span>
                <span className="whitespace-pre-line break-words">{e.body}</span>
                <span className="flex gap-5">
                  {!e.throwback && <Link href={`/groups/${id}/write?entry=${e.id}`} className="btn-text">Edit</Link>}
                  <PlayForm what="delete" entry={e.id} label="Delete" buttonClass="btn-text" />
                </span>
              </li>
            ))}
          </ul>
        ) : <p>You haven’t written one yet.</p>}
        {own < 3 ? <Link href={`/groups/${id}/write`} className="btn btn-go">Write an entry</Link>
          : <p>That’s your limit of 3 for this game.</p>}
      </section>
    </div>
  );
}
