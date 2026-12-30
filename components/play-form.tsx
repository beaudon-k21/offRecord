import { play } from "@/lib/actions";
import { ActionForm } from "./action-form";

type Props = { what: string; label: string; id?: string; entry?: string; at?: number; className?: string; buttonClass?: string };

/** One game button: a small form that carries what it acts on. */
export function PlayForm({ what, label, id, entry, at, className, buttonClass }: Props) {
  return (
    <ActionForm action={play} label={label} className={className} buttonClass={buttonClass}>
      <input type="hidden" name="do" value={what} />
      {id && <input type="hidden" name="id" value={id} />}
      {entry && <input type="hidden" name="entry" value={entry} />}
      {at !== undefined && <input type="hidden" name="at" value={at} />}
    </ActionForm>
  );
}
