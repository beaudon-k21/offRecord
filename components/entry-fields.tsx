"use client";

import { useState } from "react";
import { CATEGORIES } from "@/lib/categories";

/** Keeps what was typed when saving fails, which a plain form would clear. */
export function EntryFields({ category, body }: { category?: string; body?: string }) {
  const [text, setText] = useState(body ?? "");
  const [kind, setKind] = useState(category ?? CATEGORIES[0]);
  return (
    <>
      <fieldset>
        <legend className="mb-1.5 font-bold">What kind is it?</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {CATEGORIES.map((c) => (
            <label key={c} className="btn justify-start bg-soft text-left has-checked:bg-hi has-focus-visible:outline-3 has-focus-visible:outline-offset-3">
              <input type="radio" name="category" value={c} checked={kind === c} onChange={() => setKind(c)} className="sr-only" />
              {c}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1.5 font-bold">
        Your entry
        <textarea name="body" required autoComplete="off" maxLength={280} rows={6} value={text} onChange={(e) => setText(e.target.value)} className="field" />
      </label>
      <p>{280 - text.length} characters left</p>
    </>
  );
}
