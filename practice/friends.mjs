// Three pretend friends for trying a full game alone. They join your group,
// write entries and guess. Start with: npm run practice
// Needs PRACTICE_PASSWORD in .env.local and the three accounts in Supabase.
import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key, PRACTICE_PASSWORD: password } = process.env;
if (!url || !key || !password) {
  console.error("Missing settings. Check .env.local.");
  process.exit(1);
}
const ENTRIES = {
  Maya: [["Unpopular opinion", "Splitting the bill equally is a scam run by people who order steak."],
    ["Hot take", "Breakfast food is only good after 6 pm."]],
  Theo: [["Confession", "I waved back at a stranger who wasn’t waving at me, then followed them into a shop to make it look planned."],
    ["Confession", "I once returned a library book by posting it through a stranger’s door."]],
  Sam: [["Secret", "I have never watched the series we quote every weekend. I learned the lines from clips."],
    ["Unpopular opinion", "The best part of any party is getting home."]],
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const pick = (all) => all[Math.floor(Math.random() * all.length)];
async function ok(query) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

const friends = [];
for (const name of Object.keys(ENTRIES)) {
  const api = createClient(url, key, { auth: { persistSession: false } });
  const { user } = await ok(api.auth.signInWithPassword({ email: `practice-${name.toLowerCase()}@example.com`, password }));
  friends.push({ name, id: user.id, api, round: 0 });
}

const ask = createInterface({ input: process.stdin, output: process.stdout });
let code = process.argv[2];
let group;
while (!group) {
  code ??= await ask.question("\nType your group's six-character code, then press Enter: ");
  group = await ok(friends[0].api.rpc("join_group", { code }));
  if (!group) console.log("That code doesn't match a group. Try again.");
  if (group) for (const f of friends.slice(1)) await ok(f.api.rpc("join_group", { code }));
  code = undefined;
}
ask.close();
console.log("\nMaya, Theo and Sam have joined. Keep this window open while you play.");

async function turn(f) {
  const [game] = await ok(f.api.from("games").select("id").eq("group_id", group).in("status", ["live", "ready"]));
  if (!game) {
    if (f.game !== null) {
      // Before each game, everyone writes one entry.
      if (!(await ok(f.api.rpc("my_entries", { g: group }))).length) {
        const [category, body] = ENTRIES[f.name][f.round++ % 2];
        await ok(f.api.rpc("submit_entry", { g: group, category, body }));
        console.log(`${f.name} is ready for the next game.`);
      }
      f.game = null;
    }
    return;
  }
  f.game = game.id;
  const { entry } = await ok(f.api.rpc("game_state", { gm: game.id }));
  if (!entry || entry.mine || entry.my_guess) return;
  const players = await ok(f.api.from("game_players").select("user_id").eq("game_id", game.id).neq("user_id", f.id));
  await wait(Math.random() * 4000);
  await ok(f.api.rpc("guess", { e: entry.id, who: pick(players).user_id }));
}

for (;;) {
  // One slow or refused turn shouldn't end the game. Being removed should.
  await Promise.all(friends.map((f) => turn(f).catch(() => {})));
  const still = await ok(friends[0].api.from("groups").select("id").eq("id", group)).catch(() => [1]);
  if (!still.length) break;
  await wait(2500);
}
console.log("The practice friends are no longer in the group.");
process.exit(0);
