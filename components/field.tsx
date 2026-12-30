export function Field({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="grid gap-1.5 font-bold">
      {label}
      <input className="field" required {...input} />
    </label>
  );
}
