/** Browsers offer a list of earlier entries under a field, which covers the form, so that is off unless a page asks for it. */
export function Field({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="grid gap-1.5 font-bold">
      {label}
      <input className="field" required autoComplete="off" {...input} />
    </label>
  );
}
