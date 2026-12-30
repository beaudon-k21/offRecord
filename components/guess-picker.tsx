"use client";

import { useOptimistic, useState, useTransition } from "react";
import { guess } from "@/lib/actions";

type Props = { entry: string; players: { id: string; name: string }[]; picked: string | null };

export function GuessPicker({ entry, players, picked }: Props) {
  const [choice, choose] = useOptimistic(picked);
  const [error, setError] = useState("");
  const [, start] = useTransition();
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-2">
        {players.map((p) => (
          <button key={p.id} type="button" aria-pressed={choice === p.id}
            className="btn min-w-0 justify-start bg-soft text-left aria-pressed:bg-hi"
            onClick={() => start(async () => {
              choose(p.id);
              const result = await guess(entry, p.id).catch(() => ({ error: "No connection. Tap again." }));
              setError(result.error ?? "");
            })}>
            <span className="min-w-0 break-words">{p.name}</span>
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {error || (choice ? `Your guess is ${players.find((p) => p.id === choice)?.name}. You can change it until the next entry.`
          : "Talk it over, then pick in private.")}
      </p>
    </div>
  );
}
