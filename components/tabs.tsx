"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Tabs({ groupId }: { groupId: string }) {
  const path = usePathname();
  const base = `/groups/${groupId}`;
  return (
    <nav aria-label="Group" className="flex border-b-2 border-ink bg-white">
      <div className="mx-auto flex w-full max-w-5xl">
        {[["Play", base], ["Rankings", `${base}/rankings`], ["History", `${base}/history`], ["Members", `${base}/members`]].map(([label, href]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className="flex min-h-13 flex-1 items-center justify-center px-1 text-[15px] font-bold outline-offset-[-5px]! aria-[current]:bg-ink aria-[current]:text-white">
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
