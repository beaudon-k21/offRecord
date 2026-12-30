import type { Score } from "@/lib/group";

export function Ranks({ scores, names, me }: { scores: Score[]; names: Record<string, string>; me: string }) {
  const top = Math.max(1, ...scores.map((s) => s.points));
  return (
    <ol className="grid gap-3">
      {scores.map((s) => (
        <li key={s.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 font-bold">
          <span className="break-words">
            {1 + scores.filter((x) => x.points > s.points).length}. {names[s.user_id]}{s.user_id === me && " (you)"}
          </span>
          <span>{s.points} points</span>
          <span className="col-span-2 h-4 overflow-hidden rounded-xs bg-white">
            <span className={`block h-full ${s.user_id === me ? "bg-deep" : "bg-ink"}`} style={{ width: `${(s.points / top) * 100}%` }} />
          </span>
        </li>
      ))}
    </ol>
  );
}
