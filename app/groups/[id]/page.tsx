import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { CopyButton, GroupLive } from "@/components/group-live";
import { Shell } from "@/components/shell";
import { manageGroup } from "@/lib/actions";
import { siteUrl } from "@/lib/site";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Group" };

export default async function Page({ params }: PageProps<"/groups/[id]">) {
  const { id } = await params;
  const { supabase, userId } = await requireUser();
  const [{ data: group }, { data: members }] = await Promise.all([
    supabase.from("groups").select("id, name, invite_code, admin_id").eq("id", id).maybeSingle(),
    supabase.from("group_members").select("user_id, profiles(display_name)").eq("group_id", id).is("left_at", null)
      .order("joined_at").overrideTypes<{ user_id: string; profiles: { display_name: string } }[], { merge: false }>(),
  ]);
  if (!group || !members) redirect("/groups");
  const isAdmin = group.admin_id === userId;
  const act = (what: string, label: string, member?: string, buttonClass = "btn-text") => (
    <ActionForm action={manageGroup} label={label} buttonClass={buttonClass}>
      <input type="hidden" name="group" value={id} />
      <input type="hidden" name="do" value={what} />
      {member && <input type="hidden" name="member" value={member} />}
    </ActionForm>
  );
  return (
    <Shell>
      <GroupLive groupId={id} />
      <h1 className="break-words">{group.name}</h1>
      <div className="grid items-start gap-6 md:grid-cols-2">
        <section className="panel">
          <h2>Invite friends</h2>
          <p className="font-display text-4xl font-extrabold tracking-widest">{group.invite_code}</p>
          <div className="flex flex-wrap gap-3">
            <CopyButton value={`${siteUrl()}/join/${group.invite_code}`} label="Copy invite link" />
            <CopyButton value={group.invite_code} label="Copy code" />
          </div>
          {isAdmin && (
            <>
              <p>A new code stops the old code and link from working.</p>
              {act("code", "Make a new code")}
            </>
          )}
        </section>
        <section className="panel">
          <h2>{members.length === 1 ? "1 member" : `${members.length} members`}</h2>
          <ul className="grid divide-y divide-ink/20">
            {members.map((m) => (
              <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-x-4 py-2">
                <span className="break-words font-bold">
                  {m.profiles.display_name}
                  {m.user_id === userId && " (you)"}
                </span>
                {m.user_id === group.admin_id ? <span className="py-2.5">Administrator</span> : isAdmin && (
                  <details className="text-right">
                    <summary className="btn-text cursor-pointer">Manage</summary>
                    {act("admin", `Make ${m.profiles.display_name} administrator`, m.user_id)}
                    {act("remove", `Remove ${m.profiles.display_name}`, m.user_id)}
                  </details>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <details>
        <summary className="btn-text cursor-pointer">Leave this group</summary>
        <div className="panel mt-3 max-w-md">
          <p>{members.length === 1 ? "You’re the last member, so leaving deletes the group." : isAdmin ? "The longest-standing member becomes administrator." : "You’ll need the current code to come back."}</p>
          {act("leave", "Leave group", undefined, "btn")}
        </div>
      </details>
    </Shell>
  );
}
