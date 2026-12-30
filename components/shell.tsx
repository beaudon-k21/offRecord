import Link from "next/link";
import { Doodle } from "@/components/doodle";
import { logOut } from "@/lib/actions";
import { requireUser } from "@/lib/supabase/server";

/** Page frame for signed-in pages. */
export async function Shell({ children, tabs }: { children: React.ReactNode; tabs?: React.ReactNode }) {
  const { isGuest } = await requireUser();
  return (
    <>
      <header className="bg-ink text-white">
        <nav className="mx-auto flex max-w-5xl items-center gap-5 px-4 [&_:focus-visible]:outline-hi">
          <Link href="/groups" className="mr-auto flex min-h-14 items-center font-display text-xl font-extrabold">Off Record</Link>
          <Link href="/account" className="btn-text">Account</Link>
          {/* Guests can't log back in, so leaving is on the Account page with a warning. */}
          {!isGuest && <form action={logOut}><button className="btn-text">Log out</button></form>}
        </nav>
      </header>
      {tabs}
      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-7 sm:py-10">{children}</main>
    </>
  );
}

/** Page frame for the short signed-out forms. */
export function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto grid max-w-md gap-6 px-4 py-8 sm:py-16">
      <div className="flex items-center justify-between">
        <Link href="/" className="btn-text">Off Record</Link>
        <Doodle art="disguise" className="w-20 rotate-9" />
      </div>
      <h1>{title}</h1>
      {children}
    </main>
  );
}
