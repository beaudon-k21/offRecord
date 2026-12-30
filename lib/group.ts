import { redirect } from "next/navigation";
import { cache } from "react";
import { requireUser } from "./supabase/server";

/** The group and the caller's place in it. Sends people who aren't members away. */
export const getGroup = cache(async (id: string) => {
  const { supabase, userId } = await requireUser();
  const { data: group } = await supabase.from("groups").select("id, name, invite_code, admin_id").eq("id", id).maybeSingle();
  if (!group) redirect("/groups");
  return { supabase, userId, group, isAdmin: group.admin_id === userId };
});

/** Unwraps a database reply. A failed read shows the error page, never an empty list. */
export async function read<T>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as T;
}

export type Entry = { id: string; category: string; body: string; throwback: boolean };
export type Score = { user_id: string; points: number; right_guesses: number; fooled: number };

export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const list = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
