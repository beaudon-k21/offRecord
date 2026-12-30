"use client";

import { useState } from "react";
import { Doodle } from "./doodle";
import { PlayForm } from "./play-form";
import { Slip } from "./slip";

type Row = { id: string; category: string; body: string; author: string | null; line: string; hit: boolean };

/** Black bars that uncover at each person's own pace. The results wait underneath. */
export function Reveal({ rows, shown, children }: { rows: Row[]; shown: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const isOpen = (id: string) => shown || open[id];
  const done = rows.every((r) => isOpen(r.id));
  return (
    <>
      {!done && <p>Tap a black bar to uncover the name.</p>}
      <div className="grid items-start gap-5 md:grid-cols-2">
        {rows.map((r) => (
          <Slip key={r.id} category={r.category} body={r.body} small>
            Written by
            <span className="relative mt-3 max-w-full">
              <button type="button" disabled={isOpen(r.id)} onClick={() => setOpen((o) => ({ ...o, [r.id]: true }))}
              className={`relative inline-flex min-h-13 min-w-34 max-w-full wrap-anywhere items-center overflow-hidden rounded-xs bg-hi px-3 text-left font-display text-3xl font-extrabold leading-tight ${isOpen(r.id) ? "cursor-default" : ""}`}>
              {isOpen(r.id) ? r.author ?? "Deleted account" : <span className="sr-only">Uncover the author</span>}
              <span aria-hidden className={`absolute inset-0 origin-right bg-ink transition-transform duration-500 motion-reduce:transition-none ${isOpen(r.id) ? "scale-x-0" : ""}`} />
            </button>
              {isOpen(r.id) && r.author && <Doodle art="crown" className="absolute -top-4.5 -right-3.5 w-10 rotate-12" />}
            </span>
            {isOpen(r.id) && (
              <p className="basis-full">
                {r.hit && <span className="mr-1.5 rounded-xs bg-hi px-2 py-0.5 font-bold">You got it</span>}{r.line}
              </p>
            )}
            {shown && r.author && <PlayForm what="bring" entry={r.id} label="Bring it back" className="grid basis-full justify-items-start gap-2" buttonClass="btn-text" />}
          </Slip>
        ))}
      </div>
      {done ? children : (
        <button type="button" className="btn justify-self-start" onClick={() => setOpen(Object.fromEntries(rows.map((r) => [r.id, true])))}>
          Uncover all
        </button>
      )}
    </>
  );
}
