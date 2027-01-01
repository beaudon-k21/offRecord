"use client";

import { useId, useState } from "react";

/** A password box with a button to check what was typed. It starts hidden. */
export function PasswordField({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-bold">{label}</label>
      <div className="relative">
        <input id={id} className="field pr-20" name="password" required autoCapitalize="none" autoCorrect="off" spellCheck={false}
          {...input} type={shown ? "text" : "password"} />
        <button type="button" aria-label={shown ? "Hide password" : "Show password"} aria-controls={id} onClick={() => setShown(!shown)}
          className="absolute inset-y-0 right-0 min-w-18 rounded-xl px-4 font-bold underline underline-offset-4">
          {shown ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
