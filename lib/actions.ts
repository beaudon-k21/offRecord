"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CATEGORIES } from "./categories";
import { safeNext, siteUrl } from "./site";
import { createClient, requireUser } from "./supabase/server";

export type FormState = { error?: string; message?: string };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const password = (form: FormData) => String(form.get("password") ?? "");
const badName = (name: string) => (name.length < 1 || name.length > 20 ? "Use a name of 1 to 20 characters." : null);
const BUSY = "Something went wrong. Please try again.";

// Our own database messages are written for people. Anything else stays in the log.
function explain(error: { code?: string; message: string }) {
  if (error.code === "P0001") return error.message;
  console.error(error);
  return BUSY;
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const bad = badName(name);
  if (bad) return { error: bad };
  if (password(form).length < 8) return { error: "Use a password of at least 8 characters." };
  if (!form.get("adult")) return { error: "Off Record is for people aged 18 and over." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: text(form, "email"),
    password: password(form),
    options: {
      data: { display_name: name },
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=${safeNext(form.get("next"))}`,
    },
  });
  if (error) {
    if (error.code === "over_email_send_rate_limit") return { error: "Too many emails sent. Try again in a while." };
    if (error.code === "email_address_invalid" || error.code === "validation_failed") return { error: "Check your email address." };
    if (error.code === "weak_password") return { error: "Choose a stronger password." };
    if (error.code === "user_already_exists") return { error: "That email already has an account. Log in instead." };
    console.error(error);
    return { error: BUSY };
  }
  // With email confirmation switched off in Supabase, they are already signed in.
  if (data.session) redirect(safeNext(form.get("next")));
  return { message: "Check your email and open the link in it to finish signing up." };
}

export async function playAsGuest(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const bad = badName(name);
  if (bad) return { error: bad };
  if (!form.get("adult")) return { error: "Off Record is for people aged 18 and over." };
  const next = safeNext(form.get("next"));
  const supabase = await createClient();
  // Already signed in, for example in another tab: keep that account.
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    const { error } = await supabase.auth.signInAnonymously({ options: { data: { display_name: name } } });
    if (error?.code === "anonymous_provider_disabled") return { error: "Guest play is switched off for this site." };
    if (error?.code === "over_request_rate_limit") return { error: "Too many guests joined from here. Try again in a while." };
    if (error) {
      console.error(error);
      return { error: BUSY };
    }
  }
  const code = /^\/join\/(\w{6})$/.exec(next)?.[1];
  if (code) {
    const { data: group } = await supabase.rpc("join_group", { code });
    if (group) redirect(`/groups/${group}`);
  }
  redirect(next);
}

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: text(form, "email"), password: password(form) });
  if (error?.code === "email_not_confirmed") return { error: "Open the link we emailed you first, then log in." };
  if (error?.code === "over_request_rate_limit") return { error: "Too many tries. Wait a few minutes." };
  if (error) return { error: "That email and password don’t match." };
  redirect(safeNext(form.get("next")));
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

export async function forgotPassword(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(text(form, "email"), {
    redirectTo: `${siteUrl()}/auth/confirm?next=/auth/new-password`,
  });
  if (error) console.error(error);
  // The same reply either way, so nobody can test which emails have accounts.
  return { message: "If that email has an account, a link to set a new password is on its way." };
}

export async function setPassword(_: FormState, form: FormData): Promise<FormState> {
  if (password(form).length < 8) return { error: "Use a password of at least 8 characters." };
  const { supabase } = await requireUser();
  const { error } = await supabase.auth.updateUser({ password: password(form) });
  if (error?.code === "same_password") return { error: "That is already your password." };
  if (error?.code === "weak_password") return { error: "Choose a stronger password." };
  if (error) {
    console.error(error);
    return { error: BUSY };
  }
  return { message: "Password changed." };
}

export async function setName(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const bad = badName(name);
  if (bad) return { error: bad };
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_display_name", { new_name: name });
  if (error) return { error: explain(error) };
  revalidatePath("/", "layout");
  return { message: "Name saved." };
}

export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  if (text(form, "confirm").toUpperCase() !== "DELETE") return { error: "Type DELETE to confirm." };
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("delete_account");
  if (error) return { error: explain(error) };
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

export async function createGroup(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  if (name.length < 1 || name.length > 40) return { error: "Use a group name of 1 to 40 characters." };
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("create_group", { group_name: name });
  if (error) return { error: explain(error) };
  redirect(`/groups/${data}`);
}

export async function joinGroup(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("join_group", { code: text(form, "code") });
  if (error) return { error: explain(error) };
  if (!data) return { error: "That code doesn’t match a group. Ask for the latest one." };
  redirect(`/groups/${data}`);
}

export async function manageGroup(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const g = text(form, "group");
  const member = text(form, "member");
  const what = text(form, "do");
  const { error } =
    what === "remove" ? await supabase.rpc("remove_member", { g, member })
    : what === "admin" ? await supabase.rpc("make_admin", { g, member })
    : what === "code" ? await supabase.rpc("new_invite_code", { g })
    : what === "leave" ? await supabase.rpc("leave_group", { g })
    : { error: { message: `Unknown action: ${what}` } };
  if (error) return { error: explain(error) };
  if (what === "leave") redirect("/groups");
  revalidatePath(`/groups/${g}`);
  return {};
}

export async function saveEntry(_: FormState, form: FormData): Promise<FormState> {
  const body = text(form, "body").replace(/\r\n/g, "\n");
  const category = text(form, "category");
  if (!body) return { error: "Write something first." };
  if (body.length > 280) return { error: "Keep it to 280 characters." };
  if (!CATEGORIES.includes(category)) return { error: "Choose what kind of entry it is." };
  const { supabase } = await requireUser();
  const g = text(form, "group");
  const e = text(form, "entry");
  const { error } = e
    ? await supabase.rpc("edit_entry", { e, category, body })
    : await supabase.rpc("submit_entry", { g, category, body });
  if (error) return { error: explain(error) };
  redirect(`/groups/${g}`);
}

export async function play(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const what = text(form, "do");
  const id = text(form, "id");
  const e = text(form, "entry");
  const move = (step: number) => supabase.rpc("move_game", { gm: id, at: Number(form.get("at")), step });
  const { data, error } =
    what === "start" ? await supabase.rpc("start_game", { g: id })
    : what === "next" ? await move(1)
    : what === "back" ? await move(-1)
    : what === "skip" ? await supabase.rpc("remove_live_entry", { gm: id, e })
    : what === "reveal" ? await supabase.rpc("reveal_game", { gm: id })
    : what === "end" ? await supabase.rpc("end_game", { gm: id })
    : what === "delete" ? await supabase.rpc("delete_entry", { e })
    : what === "moderate" ? await supabase.rpc("remove_entry", { e })
    : what === "bring" ? await supabase.rpc("bring_back", { e })
    : { data: null, error: { message: `Unknown action: ${what}` } };
  if (error) return { error: explain(error) };
  if (what === "start") redirect(`/games/${data}`);
  revalidatePath("/", "layout");
  return what === "bring" ? { message: "It’s in the next game." } : {};
}

export async function guess(entry: string, who: string): Promise<FormState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("guess", { e: entry, who });
  revalidatePath("/games/[id]", "page");
  return error ? { error: explain(error) } : {};
}
