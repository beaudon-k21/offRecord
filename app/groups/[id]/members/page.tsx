import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { CopyButton } from "@/components/group-live";
import { PlayForm } from "@/components/play-form";
import { manageGroup } from "@/lib/actions";
import { getGroup, read, type Entry } from "@/lib/group";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Members" };

export default async function Page({ params }: PageProps<"/groups/[id]/members">) {
  const { id } = await params;
  const { supabase, userId, group, isAdmin } = await getGroup(id);
  const [members, pending] = await Promise.all([
    read<{ user_id: string; profiles: { display_name: string } }[]>(
      supabase.from("group_members").select("user_id, profiles(display_name)").eq("group_id", id).is("left_at", null).order("joined_at")),
    isAdmin ? read<Entry[]>(supabase.rpc("pending_entries", { g: id })) : [],
  ]);
  const act = (what: string, label: string, member?: string, buttonClass = "btn-text") => (
    <ActionForm action={manageGroup} label={label} buttonClass={buttonClass}>
      <input type="hidden" name="group" value={id} />
      <input type="hidden" name="do" value={what} />
      {member && <input type="hidden" name="member" value={member} />}
    </ActionForm>
  );
  return (
    <>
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
      {isAdmin && (
        <section className="panel">
          <h2>Moderate entries</h2>
          <p>You can remove an entry before the next game. Nobody can see who wrote it, including you.</p>
          {pending.length ? (
            <ul className="grid divide-y divide-ink/20">
              {pending.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-4 py-2">
                  <span className="min-w-0 flex-[1_1_14rem] whitespace-pre-line break-words">{e.body}</span>
                  <PlayForm what="moderate" entry={e.id} label="Remove" buttonClass="btn-text" />
                </li>
              ))}
            </ul>
          ) : <p>No entries are waiting.</p>}
        </section>
      )}
      <details>
        <summary className="btn-text cursor-pointer">Leave this group</summary>
        <div className="panel mt-3 max-w-md">
          <p>{members.length === 1 ? "You’re the last member, so leaving deletes the group." : isAdmin ? "The longest-standing member becomes administrator." : "You’ll need the current code to come back."}</p>
          {act("leave", "Leave group", undefined, "btn")}
        </div>
      </details>
    </>
  );
}
