"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/actions";

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  label: string;
  className?: string;
  buttonClass?: string;
  children?: React.ReactNode;
};

/** A form that shows its own error or success message and blocks double taps. */
export function ActionForm({ action, label, children, className = "grid gap-4", buttonClass = "btn btn-go" }: Props) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form action={run} className={className}>
      {children}
      <div aria-live="polite" className="empty:hidden">
        {state.error && <p className="rounded-xl bg-ink px-4 py-3 text-white">{state.error}</p>}
        {state.message && <p className="rounded-xl bg-hi px-4 py-3 font-semibold">{state.message}</p>}
      </div>
      <button className={buttonClass} disabled={pending}>{label}</button>
    </form>
  );
}
