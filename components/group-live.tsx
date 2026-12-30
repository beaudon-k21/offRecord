"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Reloads the page's data whenever something in the group changes. */
export function GroupLive({ groupId }: { groupId: string }) {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let gone = false;
    const refresh = () => router.refresh();
    supabase.realtime.setAuth().then(() => {
      if (gone) return;
      channel = supabase.channel(`group:${groupId}`, { config: { private: true } })
        .on("broadcast", { event: "changed" }, refresh)
        .subscribe();
    });
    // A phone that was asleep may have missed something.
    const wake = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", refresh);
    return () => {
      gone = true;
      if (channel) supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", refresh);
    };
  }, [groupId, router]);
  return null;
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [said, setSaid] = useState("");
  return (
    <button type="button" className="btn" onClick={() =>
      navigator.clipboard.writeText(value).then(() => setSaid("Copied"), () => setSaid("Copying is blocked"))}>
      <span aria-live="polite">{said || label}</span>
    </button>
  );
}
