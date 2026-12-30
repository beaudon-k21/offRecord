// Runs against a local Supabase (`npx supabase start`). Every call goes through
// the public API as a signed-in member, the way a curious player would try it.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Client } from "pg";
import { afterAll, beforeAll, expect, test } from "vitest";

const url = process.env.SUPABASE_URL!;
const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error("These tests only run against a local Supabase.");
const db = new Client({ connectionString: process.env.SUPABASE_DB_URL });

type Member = { id: string; name: string; api: SupabaseClient };
const run = Math.random().toString(36).slice(2, 8);

async function signUp(name: string): Promise<Member> {
  const api = createClient(url, key, { auth: { persistSession: false } });
  const email = `${name}-${run}-${Math.random().toString(36).slice(2)}@example.com`.toLowerCase();
  const { data, error } = await api.auth.signUp({ email, password: "correct horse", options: { data: { display_name: name } } });
  if (error) throw error;
  await db.query("update auth.users set email_confirmed_at = now() where id = $1", [data.user!.id]);
  const login = await api.auth.signInWithPassword({ email, password: "correct horse" });
  if (login.error) throw login.error;
  return { id: data.user!.id, name, api };
}
async function ok<T = unknown>(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error((error as { message: string }).message);
  return data as T;
}
const call = <T = unknown>(m: Member, fn: string, args = {}) => ok<T>(m.api.rpc(fn, args));
type State = { status: string; index: number; total: number; players: number; entry: { id: string; body: string; mine: boolean; guessed: number } | null };

async function newGroup(names: string[]) {
  const members = await Promise.all(names.map(signUp));
  const g = await call<string>(members[0], "create_group", { group_name: "Friday" });
  const [{ invite_code }] = await ok<{ invite_code: string }[]>(members[0].api.from("groups").select("invite_code"));
  for (const m of members.slice(1)) expect(await call(m, "join_group", { code: invite_code.toLowerCase() })).toBe(g);
  return { g, members, code: invite_code };
}
const add = (m: Member, g: string, body: string) => call<string>(m, "submit_entry", { g, category: "Secret", body });

beforeAll(() => db.connect());
afterAll(() => db.end());

test("nobody can read authors, guesses or raw entries directly", async () => {
  const { g, members } = await newGroup(["Ana", "Ben"]);
  await add(members[1], g, "ben wrote this");
  const anon = { id: "", name: "", api: createClient(url, key) };
  for (const m of [...members, anon]) {
    for (const t of ["entries", "entry_authors", "guesses", "join_failures"]) {
      expect((await m.api.from(t).select("*")).error, t).toBeTruthy();
      expect((await m.api.schema("private").from(t).select("*")).error, t).toBeTruthy();
    }
    expect((await m.api.rpc("scores", { gms: [] })).error).toBeTruthy();
    expect((await m.api.schema("private").rpc("scores", { gms: [] })).error).toBeTruthy();
  }
  // Signed out: no function works and no table opens.
  const { rows } = await db.query("select proname from pg_proc where pronamespace = 'public'::regnamespace and has_function_privilege('anon', oid, 'execute')");
  expect(rows).toEqual([]);
  for (const t of ["profiles", "groups", "group_members", "games", "game_players"])
    expect((await anon.api.from(t).select("*")).error, t).toBeTruthy();
});

test("members cannot write to any table directly", async () => {
  const { g, members: [ana, ben] } = await newGroup(["Ana", "Ben"]);
  expect((await ben.api.from("groups").update({ admin_id: ben.id }).eq("id", g).select()).error).toBeTruthy();
  expect((await ben.api.from("group_members").insert({ group_id: g, user_id: ben.id })).error).toBeTruthy();
  expect((await ben.api.from("games").insert({ group_id: g, number: 1 })).error).toBeTruthy();
  expect((await ana.api.from("profiles").update({ display_name: "x" }).eq("id", ben.id).select()).error).toBeTruthy();
});

test("a full game hides authors from everyone, admin included, until the reveal", async () => {
  const { g, members } = await newGroup(["Ana", "Ben", "Cat", "Dan"]);
  const [ana, ben, cat, dan] = members;
  await expect(call(ana, "start_game", { g })).rejects.toThrow(/at least 3 entries/);
  const author: Record<string, Member> = { a1: ana, b1: ben, b2: ben, c1: cat };
  for (const [body, m] of Object.entries(author)) await add(m, g, body);
  await add(ben, g, "b3");
  await expect(add(ben, g, "b4")).rejects.toThrow(/up to 3/);
  await call(ben, "delete_entry", { e: (await call<{ id: string; body: string }[]>(ben, "my_entries", { g })).find((x) => x.body === "b3")!.id });

  // The admin's moderation list has text only, and members can't open it.
  const pending = await call<Record<string, unknown>[]>(ana, "pending_entries", { g });
  expect(pending).toHaveLength(4);
  for (const p of pending) expect(Object.keys(p).sort()).toEqual(["body", "category", "id", "throwback"]);
  await expect(call(dan, "pending_entries", { g })).rejects.toThrow(/Only the administrator/);
  const benEntry = pending.find((p) => p.body === "b1")!.id;
  await expect(call(ana, "edit_entry", { e: benEntry, category: "Secret", body: "x" })).rejects.toThrow(/can't change/);
  await expect(call(ana, "delete_entry", { e: benEntry })).rejects.toThrow(/can't change/);

  await expect(call(ben, "start_game", { g })).rejects.toThrow(/Only the administrator/);
  const gm = await call<string>(ana, "start_game", { g });
  await expect(call(ben, "edit_entry", { e: benEntry, category: "Secret", body: "x" })).rejects.toThrow(/locked/);

  const secrets = members.map((m) => m.id);
  for (let i = 1; i <= 4; i++) {
    for (const m of members) {
      const s = await call<State>(m, "game_state", { gm });
      expect(s).toMatchObject({ status: "live", index: i, total: 4, players: 4 });
      const writer = author[s.entry!.body];
      expect(s.entry!.mine).toBe(writer === m);
      // Before a guess of their own, the reply names nobody.
      expect(secrets.filter((id) => JSON.stringify(s).includes(id))).toEqual([]);
      if (writer === m) await expect(call(m, "guess", { e: s.entry!.id, who: dan === m ? ana.id : dan.id })).rejects.toThrow(/wrote this/);
      else await call(m, "guess", { e: s.entry!.id, who: m === ben ? cat.id : ben.id });
    }
    expect((await call<State>(dan, "game_state", { gm })).entry!.guessed).toBe(4);
    for (const m of members) for (const fn of ["game_results", "game_scores"])
      await expect(call(m, fn, { gm })).rejects.toThrow(/reveal hasn't started/);
    await expect(call(ana, "reveal_game", { gm })).rejects.toThrow(/every entry/);
    await expect(call(ben, "move_game", { gm, at: i, step: 1 })).rejects.toThrow(/Only the administrator/);
    await call(ana, "move_game", { gm, at: i, step: 1 });
    if (i < 4) await call(ana, "move_game", { gm, at: i, step: 1 }); // a double tap changes nothing
  }
  await expect(call(ana, "game_results", { gm })).rejects.toThrow(/reveal hasn't started/);
  await expect(call(ben, "reveal_game", { gm })).rejects.toThrow(/Only the administrator/);
  await call(ana, "reveal_game", { gm });

  const results = await call<{ id: string; body: string; author: string }[]>(dan, "game_results", { gm });
  expect(Object.fromEntries(results.map((r) => [r.body, r.author]))).toEqual({ a1: ana.id, b1: ben.id, b2: ben.id, c1: cat.id });
  // Worked out by hand. Ben is named by everyone else; Ben names Cat each time.
  // a1: Ben, Cat, Dan wrong: Ana +150. b1 and b2: Ana, Cat, Dan right: +100 each, twice.
  // c1: Ana, Dan wrong: Cat +100. Ben right: Ben +100.
  const scores = await call<{ user_id: string; points: number }[]>(dan, "game_scores", { gm });
  expect(Object.fromEntries(scores.map((s) => [s.user_id, s.points]))).toEqual({ [ana.id]: 350, [ben.id]: 100, [cat.id]: 300, [dan.id]: 200 });

  // A throwback returns once, keeping its author hidden again.
  await call(dan, "bring_back", { e: results[0].id });
  await call(cat, "bring_back", { e: results[0].id });
  expect(await call(dan, "entry_count", { g })).toBe(1);
});

test("three guests can play, and authors stay hidden from them too", async () => {
  const guests = await Promise.all(["Gia", "Hal", "Ivy"].map(async (name) => {
    const api = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await api.auth.signInAnonymously({ options: { data: { display_name: name } } });
    if (error) throw error;
    return { id: data.user!.id, name, api };
  }));
  const [gia, hal, ivy] = guests;
  const g = await call<string>(gia, "create_group", { group_name: "Guests" });
  const [{ invite_code: code }] = await ok<{ invite_code: string }[]>(gia.api.from("groups").select("invite_code"));
  await call(hal, "join_group", { code });
  for (const m of [gia, hal, hal]) await add(m, g, "by " + m.name);
  await expect(call(gia, "start_game", { g })).rejects.toThrow(/at least 3 members/);
  await call(ivy, "join_group", { code });
  expect(await ok(ivy.api.from("profiles").select("display_name").order("display_name"))).toEqual(guests.map((m) => ({ display_name: m.name })));
  const gm = await call<string>(gia, "start_game", { g });
  for (const m of guests) {
    expect((await m.api.schema("private").from("entry_authors").select("*")).error).toBeTruthy();
    expect(JSON.stringify(await call(m, "game_state", { gm }))).not.toMatch(new RegExp(guests.map((x) => x.id).join("|")));
    await expect(call(m, "game_results", { gm })).rejects.toThrow(/reveal hasn't started/);
  }
  await expect(call(hal, "pending_entries", { g })).rejects.toThrow(/Only the administrator/);
  for (let at = 1; at <= 3; at++) await call(gia, "move_game", { gm, at, step: 1 });
  await call(gia, "reveal_game", { gm });
  const names = Object.fromEntries(guests.map((m) => [m.id, "by " + m.name]));
  for (const r of await call<{ body: string; author: string }[]>(ivy, "game_results", { gm })) expect(names[r.author]).toBe(r.body);
});

test("a game that ends early never gives up its authors", async () => {
  const { g, members } = await newGroup(["Ana", "Ben", "Cat", "Dan"]);
  for (const m of members.slice(0, 3)) await add(m, g, "by " + m.name);
  const gm = await call<string>(members[0], "start_game", { g });
  await call(members[0], "end_game", { gm });
  const r = await call<{ author: null }[]>(members[0], "game_results", { gm });
  expect(r).toHaveLength(1);
  expect(r[0].author).toBeNull();
  await expect(call(members[0], "reveal_game", { gm })).rejects.toThrow();
  await expect(call(members[0], "bring_back", { e: (r[0] as unknown as { id: string }).id })).rejects.toThrow();
});

test("removing an entry mid-game moves on without naming anyone", async () => {
  const { g, members } = await newGroup(["Ana", "Ben", "Cat", "Dan"]);
  for (const m of members.slice(0, 3)) await add(m, g, "by " + m.name);
  const gm = await call<string>(members[0], "start_game", { g });
  const e = (await call<State>(members[0], "game_state", { gm })).entry!.id;
  await expect(call(members[1], "remove_live_entry", { gm, e })).rejects.toThrow(/Only the administrator/);
  await call(members[0], "remove_live_entry", { gm, e });
  const s = await call<State>(members[3], "game_state", { gm });
  expect(s).toMatchObject({ index: 1, total: 2 });
  expect(s.entry!.id).not.toBe(e);
});

test("outsiders and people who left are shut out", async () => {
  const { g, members, code } = await newGroup(["Ana", "Ben", "Cat", "Dan", "Eve"]);
  const [ana, , , , eve] = members;
  const out = await signUp("Out");
  for (const m of members.slice(0, 3)) await add(m, g, "by " + m.name);
  const gm = await call<string>(ana, "start_game", { g });
  await expect(call(out, "game_state", { gm })).rejects.toThrow();
  await expect(call(out, "submit_entry", { g, category: "Secret", body: "x" })).rejects.toThrow(/not in this group/);
  for (const t of ["groups", "group_members", "games", "game_players"]) expect(await ok(out.api.from(t).select("*")), t).toEqual([]);
  expect(await ok(out.api.from("profiles").select("id"))).toEqual([{ id: out.id }]);

  await call(ana, "remove_member", { g, member: eve.id });
  await expect(call(eve, "game_state", { gm })).rejects.toThrow();
  expect(await ok(eve.api.from("groups").select("*"))).toEqual([]);
  expect(await call(eve, "join_group", { code })).toBeNull(); // removing someone changes the code
  // Still on the list of possible authors, so their exit says nothing.
  expect(await ok(ana.api.from("game_players").select("user_id").eq("game_id", gm).eq("playing", false))).toEqual([{ user_id: eve.id }]);
});

test("guessing invite codes is cut off after 10 tries", async () => {
  const { code } = await newGroup(["Ana"]);
  const m = await signUp("Guesser");
  for (let i = 0; i < 10; i++) expect(await call(m, "join_group", { code: "XXXXX0" })).toBeNull();
  await expect(call(m, "join_group", { code })).rejects.toThrow(/Too many/);
});

test("the group carries on when its administrator deletes their account", async () => {
  const { g, members: [ana, ben] } = await newGroup(["Ana", "Ben"]);
  await add(ana, g, "gone");
  await call(ana, "delete_account");
  expect(await ok(ben.api.from("groups").select("admin_id"))).toEqual([{ admin_id: ben.id }]);
  expect(await call(ben, "entry_count", { g })).toBe(0);
  await call(ben, "leave_group", { g });
  expect((await db.query("select 1 from public.groups where id = $1", [g])).rows).toEqual([]);
});

test("live updates reach members only and carry no content", async () => {
  const { g, members: [ana, ben] } = await newGroup(["Ana", "Ben"]);
  const out = await signUp("Out");
  const listen = async (m: Member) => {
    await m.api.realtime.setAuth();
    const got: unknown[] = [];
    const status = await new Promise<string>((done) =>
      m.api.channel(`group:${g}`, { config: { private: true } }).on("broadcast", { event: "changed" }, (x) => got.push(x.payload))
        .subscribe((s) => s !== "CLOSED" && done(s)));
    return { got, status };
  };
  const inside = await listen(ben);
  const outside = await listen(out);
  expect(inside.status).toBe("SUBSCRIBED");
  expect(outside.status).toBe("CHANNEL_ERROR");
  await call(ana, "new_invite_code", { g });
  await expect.poll(() => inside.got.length, { timeout: 8000 }).toBe(1);
  expect(JSON.stringify(inside.got)).not.toMatch(new RegExp(`${ana.id}|${ben.id}`));
  await Promise.all([ben.api.removeAllChannels(), out.api.removeAllChannels()]);
}, 20000);
