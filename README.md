# offRecord
Off Record is a private, interactive social web application designed for groups of friends to anonymously share their hot takes, unpopular opinions, embarrassing experiences and personal confessions.


## What works so far

- Guest play: join or run a group with just a name, no email. Needs anonymous sign-ins switched on in Supabase
- Accounts: sign-up with email confirmation, log in, password reset, change name, delete account
- Groups: create, join by code or link, live member list, remove members, hand over the administrator role
- Entries: write, edit and delete before a game; the administrator can remove one without seeing its author
- Live games: every phone stays on the same entry, guesses are private, and the administrator sets the pace
- Reveal, points, awards, group rankings, past games and throwbacks

A game needs at least 3 members and 3 entries.

Not built yet: reporting an entry, a privacy page, and real email delivery.

## How authors stay hidden

Authors and guesses are stored in a database schema that the app cannot read. The only function that returns authors
is `game_results`, and only after the administrator starts the reveal. The administrator gets no early look.
Whoever owns the Supabase project can still open the database directly.

The rules are in `supabase/migrations`, and `tests/privacy.test.ts` tries to break them as a member, an administrator
and an outsider.

## Run it on a computer

You need Node 22 and Docker.

```bash
npm install
npx supabase start        # prints the local address and publishable key
cp .env.example .env.local   # paste those two values in
npm run dev
```

Emails sent locally show up at http://127.0.0.1:54324.

On Windows, `start-windows.cmd` does all of this except the database: it fetches Node.js into this folder, installs
the app and opens it. It needs a filled-in `.env.local`.

`npm run practice` adds three pretend friends to your group, so one person can try a full game.

Vercel builds the live site from `main`. It runs in London, next to the database, and reads `.env.production`.

To run the tests, set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_DB_URL` to the values printed by
`npx supabase status`, then run `npm test`. The tests refuse to run against anything but a local Supabase.
