import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Doodle } from "@/components/doodle";
import { GroupLive } from "@/components/group-live";
import { GuessPicker } from "@/components/guess-picker";
import { PlayForm } from "@/components/play-form";
import { Ranks } from "@/components/ranks";
import { Reveal } from "@/components/reveal";
import { Shell } from "@/components/shell";
import { Slip } from "@/components/slip";
import { getGroup, list, plural, read, type Score } from "@/lib/group";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Game" };

type State = {
  status: "live" | "ready" | "revealed" | "ended";
  number: number; total: number; index: number; players: number;
  entry: { id: string; category: string; body: string; throwback: boolean; mine: boolean; guessed: number; my_guess: string | null } | null;
};
type Result = {
  id: string; category: string; body: string; author: string | null; my_guess: string | null;
  right_guesses: number | null; wrong_guesses: number | null;
};

export default async function Page({ params, searchParams }: PageProps<"/games/[id]">) {
  const [{ id }, { names: show }] = await Promise.all([params, searchParams]);
  const { supabase, userId } = await requireUser();
  const { data: game } = await supabase.from("games").select("group_id").eq("id", id).maybeSingle();
  if (!game) redirect("/groups");
  const { group, isAdmin } = await getGroup(game.group_id);
  const { data, error } = await supabase.rpc("game_state", { gm: id });
  if (error) redirect(`/groups/${group.id}`);
  const s = data as State;
  const players = await read<{ user_id: string; playing: boolean; profiles: { display_name: string } }[]>(
    supabase.from("game_players").select("user_id, playing, profiles(display_name)").eq("game_id", id));
  const names = Object.fromEntries(players.map((p) => [p.user_id, p.profiles.display_name]));
  const back = <Link href={`/groups/${group.id}`} className="btn btn-go justify-self-start">Back to {group.name}</Link>;
  const over = s.status === "revealed" || s.status === "ended";
  const { data: boss } = await supabase.from("profiles").select("display_name").eq("id", group.admin_id).maybeSingle();
  const admin = boss?.display_name ?? "The administrator";

  let body: React.ReactNode;
  if (s.status === "live" && s.entry) {
    const e = s.entry;
    const last = s.index === s.total;
    const picks = players.filter((p) => p.user_id !== userId)
      .map((p) => ({ id: p.user_id, name: p.profiles.display_name + (p.playing ? "" : " (left)") }))
      .sort((a, b) => a.name.localeCompare(b.name));
    body = (
      <div className="grid items-start gap-6 md:grid-cols-2 md:gap-9">
        <div className="grid gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h1>Entry {s.index} of {s.total}</h1>
            <p>{e.guessed} of {s.players} have guessed</p>
          </div>
          <Slip category={e.category} body={e.body} throwback={e.throwback} />
        </div>
        <div className="grid gap-5">
          {e.mine ? (
            <section className="panel">
              <h2>This one is yours</h2>
              <p>Keep a straight face. Everyone else sees you as having guessed.</p>
            </section>
          ) : (
            <section className="grid gap-3">
              <div className="flex items-end justify-between">
                <h2>Who wrote it?</h2>
                <div className="flex items-end gap-5">
                  <Doodle art="bubble" className="w-16 -rotate-6" />
                  <Doodle art="question" className="w-9 rotate-14" />
                </div>
              </div>
              <GuessPicker key={e.id} entry={e.id} players={picks} picked={e.my_guess} />
            </section>
          )}
          {isAdmin ? (
            <section className="panel" key={e.id}>
              <PlayForm what="next" id={id} at={s.index} label={last ? "Finish guessing" : "Next entry"} />
              {s.index > 1 && <PlayForm what="back" id={id} at={s.index} label="Previous entry" buttonClass="btn-text" />}
              <details>
                <summary className="btn-text cursor-pointer">More</summary>
                <PlayForm what="skip" id={id} entry={e.id} label="Remove this entry from the game" buttonClass="btn-text" />
                <PlayForm what="end" id={id} label="End the game without a reveal" buttonClass="btn-text" />
              </details>
            </section>
          ) : <p>{admin} moves everyone to the next entry.</p>}
        </div>
      </div>
    );
  } else if (s.status === "ready") {
    body = (
      <div className="grid max-w-xl gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1>All guesses are in</h1>
          <Doodle art="zip" className="w-28 -rotate-8" />
        </div>
        <p>{plural(s.total, "entry", "entries")}, and every author is still hidden.</p>
        {isAdmin ? (
          <section className="panel">
            <PlayForm what="reveal" id={id} label="Start the reveal" />
            <PlayForm what="end" id={id} label="End without a reveal" buttonClass="btn-text" />
          </section>
        ) : <p>{admin} starts the reveal.</p>}
      </div>
    );
  } else {
    const results = await read<Result[]>(supabase.rpc("game_results", { gm: id }));
    if (s.status === "ended") {
      body = (
        <>
          <h1>Game {s.number}</h1>
          <p>This game ended without a reveal, so the authors stay hidden.</p>
          <div className="grid items-start gap-5 md:grid-cols-2">{results.map((r) => <Slip key={r.id} {...r} small />)}</div>
          {back}
        </>
      );
    } else {
      const scores = await read<Score[]>(supabase.rpc("game_scores", { gm: id }));
      const best = (key: "points" | "right_guesses" | "fooled") => {
        const top = Math.max(0, ...scores.map((x) => x[key]));
        return { top, who: top ? list(scores.filter((x) => x[key] === top).map((x) => names[x.user_id])) : "Nobody" };
      };
      const [win, detective, poker] = [best("points"), best("right_guesses"), best("fooled")];
      const obvious = [...results].filter((r) => r.author && r.right_guesses).sort((a, b) => b.right_guesses! - a.right_guesses!)[0];
      const rows = results.map((r) => ({
        id: r.id, category: r.category, body: r.body, author: r.author && names[r.author], hit: !!r.author && r.my_guess === r.author,
        line: !r.author ? "" : (r.author === userId ? "This one was yours. " : !r.my_guess ? "You didn’t guess. "
          : r.my_guess === r.author ? "" : `You guessed ${names[r.my_guess]}. `)
          + `${r.right_guesses} of ${plural(r.right_guesses! + r.wrong_guesses!, "guess", "guesses")} right.`,
      }));
      const award = (title: string, who: string, why: string) => (
        <div><p>{title}</p><p className="break-words font-display text-2xl font-bold leading-tight">{who}</p><p className="break-words">{why}</p></div>
      );
      body = (
        <>
          <h1>{show ? `Game ${s.number}` : "The reveal"}</h1>
          <Reveal rows={rows} shown={!!show}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-3xl!">{win.top ? `${win.who} ${win.who.includes(" and ") ? "win" : "wins"}` : "Nobody scored"}</h2>
              <div className="flex items-end gap-5">
                <Doodle art="cup" className="w-14 -rotate-10" />
                <Doodle art="heart" className="mb-9 w-9 rotate-8" />
                <Doodle art="star" className="w-13 -rotate-12" />
              </div>
            </div>
            <div className="grid items-start gap-6 md:grid-cols-2">
              <section className="panel"><h2>Points</h2><Ranks scores={scores} names={names} me={userId} /></section>
              <section className="panel">
                {award("Best detective", detective.who, plural(detective.top, "right guess", "right guesses"))}
                {award("Best poker face", poker.who, `${plural(poker.top, "wrong guess", "wrong guesses")} on their entries`)}
                {obvious && award("Most obvious", names[obvious.author!], `“${obvious.body}” was guessed by ${obvious.right_guesses}`)}
              </section>
            </div>
            {back}
          </Reveal>
        </>
      );
    }
  }
  return (
    <Shell>
      <GroupLive groupId={group.id} poll={!over} />
      {body}
    </Shell>
  );
}
