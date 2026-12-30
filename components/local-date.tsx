"use client";

/** A date in the reader's own time zone. */
export const LocalDate = ({ iso }: { iso: string }) => (
  <time dateTime={iso} suppressHydrationWarning>
    {new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}
  </time>
);
