import { Doodle } from "./doodle";

type Props = { category: string; body: string; throwback?: boolean; small?: boolean; children?: React.ReactNode };

/** An entry on its paper slip. Children sit where the author's name goes. */
export function Slip({ category, body, throwback, small, children }: Props) {
  return (
    <article className={small ? "grid content-start gap-3 rounded bg-white p-4 shadow-[4px_4px_0_var(--color-deep)]" : "slip relative mt-8 mr-2 -rotate-[1.5deg] md:min-h-80 md:content-between"}>
      {!small && <Doodle art="eyes" className="absolute bottom-full left-8 w-21 translate-y-0.5" />}
      <p className="font-semibold text-mute">{throwback ? `Throwback ${category.toLowerCase()}` : category}</p>
      <p className={`whitespace-pre-line break-words font-display font-bold leading-tight ${small ? "text-lg" : "text-2xl sm:text-3xl"}`}>{body}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">{children ?? <HiddenAuthor />}</div>
    </article>
  );
}

const HiddenAuthor = () => (
  <>Written by <span role="img" aria-label="hidden author" className="h-8 w-32 rounded-xs bg-ink" /></>
);
