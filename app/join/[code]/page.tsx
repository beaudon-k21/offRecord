import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Shell } from "@/components/shell";
import { joinGroup } from "@/lib/actions";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Join a group", robots: { index: false } };

// Joining needs a tap, so a link preview or a page load alone never does it.
export default async function Page({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  await requireUser();
  return (
    <Shell>
      <h1>You’re invited</h1>
      <p>A friend sent you the group code {code.slice(0, 6).toUpperCase()}.</p>
      <ActionForm action={joinGroup} label="Join the group" className="grid max-w-md gap-4">
        <input type="hidden" name="code" value={code} />
      </ActionForm>
    </Shell>
  );
}
