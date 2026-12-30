-- Off Record: accounts, groups, entries and games.
--
-- Anonymity rule: who wrote an entry, and who guessed whom, live only in the
-- `private` schema. That schema is not served by the API and no API role has
-- rights on its tables. The app can reach it only through the functions below,
-- and only game_results() returns authors, after the administrator's reveal.
-- Nobody gets an exception, including the administrator.

create schema private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Tables the app may read ---------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 20)
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  invite_code text not null unique,
  admin_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (group_id, user_id)
);
create index on public.group_members (user_id);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  number int not null,
  -- live: guessing. ready: guessing is over. revealed / ended: finished.
  status text not null default 'live' check (status in ('live', 'ready', 'revealed', 'ended')),
  position int not null default 1,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (group_id, number)
);
create unique index one_open_game_per_group on public.games (group_id) where status in ('live', 'ready');

-- Everyone who can be picked as an author. playing = false means they left the
-- group since the last game. They stay on the list whether or not they wrote
-- anything, so leaving does not give an author away.
create table public.game_players (
  game_id uuid not null references public.games (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  playing boolean not null default true,
  primary key (game_id, user_id)
);
create index on public.game_players (user_id);

-- Tables the app may never read ---------------------------------------------

create table private.entries (
  -- Random ids double as a sort key that says nothing about when it was written.
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  category text not null check (category in ('Confession', 'Hot take', 'Secret', 'Unpopular opinion')),
  body text not null check (char_length(btrim(body)) between 1 and 280),
  game_id uuid references public.games (id) on delete cascade,
  position int,
  removed boolean not null default false,
  throwback_of uuid references private.entries (id) on delete set null,
  unique (game_id, position)
);
create index on private.entries (group_id) where game_id is null;
create unique index on private.entries (throwback_of) where game_id is null;

create table private.entry_authors (
  entry_id uuid primary key references private.entries (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade
);
create index on private.entry_authors (user_id);

create table private.guesses (
  entry_id uuid not null references private.entries (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  guessed_id uuid not null references public.profiles (id) on delete cascade,
  primary key (entry_id, user_id)
);

create table private.join_failures (
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index on private.join_failures (user_id, at);

revoke all on all tables in schema private from public, anon, authenticated;
alter table private.entries enable row level security;
alter table private.entry_authors enable row level security;
alter table private.guesses enable row level security;
alter table private.join_failures enable row level security;

-- Helpers -------------------------------------------------------------------

create function private.is_member(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members m
    where m.group_id = g and m.user_id = (select auth.uid()) and m.left_at is null);
$$;

create function private.shares_group(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select u = (select auth.uid())
    or exists (select 1 from public.group_members a join public.group_members b using (group_id)
      where a.user_id = (select auth.uid()) and a.left_at is null and b.user_id = u)
    or exists (select 1 from public.game_players a join public.game_players b using (game_id)
      where a.user_id = (select auth.uid()) and b.user_id = u);
$$;

create function private.in_game(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.game_players p
    where p.game_id = g and p.user_id = (select auth.uid()) and p.playing);
$$;

-- Locks the group so that submitting, starting and leaving cannot overlap.
create function private.lock_group(g uuid, need_admin boolean) returns public.groups
language plpgsql security definer set search_path = '' as $$
declare r public.groups;
begin
  select * into r from public.groups where id = g for update;
  if r.id is null or not private.is_member(g) then
    raise exception 'You are not in this group.' using errcode = 'P0001';
  end if;
  if need_admin and r.admin_id is distinct from auth.uid() then
    raise exception 'Only the administrator can do that.' using errcode = 'P0001';
  end if;
  return r;
end $$;

create function private.lock_game(g uuid, need_admin boolean) returns public.games
language plpgsql security definer set search_path = '' as $$
declare r public.games; grp uuid;
begin
  select group_id into grp from public.games where id = g;
  perform private.lock_group(grp, need_admin);
  select * into r from public.games where id = g for update;
  return r;
end $$;

create function private.new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  -- 32 characters, so a random byte maps to one without bias. No 0/O or 1/I.
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text; b bytea;
begin
  loop
    b := extensions.gen_random_bytes(6);
    select string_agg(substr(chars, get_byte(b, i) % 32 + 1, 1), '') into code from generate_series(0, 5) i;
    exit when not exists (select 1 from public.groups where invite_code = code);
  end loop;
  return code;
end $$;

-- Tells open phones to fetch again. Carries no content, so it can leak nothing.
create function private.ping(g uuid) returns void
language sql security definer set search_path = '' as $$
  select realtime.send('{}'::jsonb, 'changed', 'group:' || g::text, true);
$$;

-- Someone who leaves mid-game is out of that game too.
create function private.drop_member(g uuid, member uuid) returns void
language sql security definer set search_path = '' as $$
  update public.group_members set left_at = now() where group_id = g and user_id = member and left_at is null;
  update public.game_players p set playing = false from public.games m
    where m.id = p.game_id and m.group_id = g and m.status in ('live', 'ready') and p.user_id = member;
$$;

-- Hands the group on when its administrator goes, or deletes it when empty.
create function private.settle_group(g uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare next_admin uuid;
begin
  select user_id into next_admin from public.group_members
    where group_id = g and left_at is null order by joined_at, user_id limit 1;
  if next_admin is null then
    delete from public.groups where id = g;
    return;
  end if;
  update public.groups set admin_id = next_admin where id = g and (admin_id is null
    or not exists (select 1 from public.group_members m
      where m.group_id = g and m.user_id = admin_id and m.left_at is null));
  perform private.ping(g);
end $$;

create function private.on_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'display_name'), 20), ''), 'Player'));
  return new;
end $$;
create trigger on_signup after insert on auth.users
  for each row execute function private.on_signup();

-- Accounts ------------------------------------------------------------------

create function public.set_display_name(new_name text) returns void
language sql security definer set search_path = '' as $$
  update public.profiles set display_name = btrim(new_name) where id = auth.uid();
$$;

-- Unplayed entries go with the account. Played ones stay without an author.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); mine uuid[];
begin
  if me is null then raise exception 'You are not signed in.'; end if;
  select array_agg(group_id order by group_id) into mine from public.group_members where user_id = me;
  perform 1 from public.groups where id = any (mine) order by id for update;
  delete from private.entries e using private.entry_authors a
    where a.entry_id = e.id and a.user_id = me and e.game_id is null;
  delete from auth.users where id = me;
  perform private.settle_group(g) from unnest(mine) g;
end $$;

-- Groups --------------------------------------------------------------------

create function public.create_group(group_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'You are not signed in.'; end if;
  insert into public.groups (name, invite_code, admin_id)
    values (btrim(group_name), private.new_code(), auth.uid()) returning id into g;
  insert into public.group_members (group_id, user_id) values (g, auth.uid());
  return g;
end $$;

-- Returns null for a wrong code instead of raising, because raising would also
-- undo the record of the failed try that the limit depends on.
create function public.join_group(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'You are not signed in.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('join' || me::text, 0));
  if (select count(*) from private.join_failures where user_id = me and at > now() - interval '15 minutes') >= 10 then
    raise exception 'Too many wrong codes. Try again in 15 minutes.' using errcode = 'P0001';
  end if;
  select id into g from public.groups where invite_code = upper(btrim(code)) for update;
  if g is null then
    delete from private.join_failures where user_id = me and at < now() - interval '1 day';
    insert into private.join_failures (user_id) values (me);
    return null;
  end if;
  insert into public.group_members (group_id, user_id) values (g, me)
    on conflict (group_id, user_id) do update set left_at = null, joined_at = now()
    where public.group_members.left_at is not null;
  perform private.ping(g);
  return g;
end $$;

create function public.leave_group(g uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_group(g, false);
  perform private.drop_member(g, auth.uid());
  perform private.settle_group(g);
end $$;

create function public.remove_member(g uuid, member uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_group(g, true);
  if member = auth.uid() then raise exception 'Use Leave group instead.'; end if;
  perform private.drop_member(g, member);
  -- The old code would let them straight back in.
  update public.groups set invite_code = private.new_code() where id = g;
  perform private.ping(g);
end $$;

create function public.make_admin(g uuid, member uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_group(g, true);
  if not exists (select 1 from public.group_members where group_id = g and user_id = member and left_at is null) then
    raise exception 'That person is not in this group.';
  end if;
  update public.groups set admin_id = member where id = g;
  perform private.ping(g);
end $$;

create function public.new_invite_code(g uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare c text := private.new_code();
begin
  perform private.lock_group(g, true);
  update public.groups set invite_code = c where id = g;
  perform private.ping(g);
  return c;
end $$;

-- Entries -------------------------------------------------------------------

-- Finds one of the caller's own unplayed entries. "Not yours" and "does not
-- exist" give the same answer, so this can't be used to test who wrote what.
create function private.own_entry(e uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  select x.group_id into g from private.entries x join private.entry_authors a on a.entry_id = x.id
    where x.id = e and a.user_id = auth.uid();
  if g is null then raise exception 'You can''t change that entry.'; end if;
  perform private.lock_group(g, false);
  if not exists (select 1 from private.entries where id = e and game_id is null) then
    raise exception 'The game has started, so entries are locked.';
  end if;
  return g;
end $$;

create function public.submit_entry(g uuid, category text, body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e uuid;
begin
  perform private.lock_group(g, false);
  if (select count(*) from private.entries x join private.entry_authors a on a.entry_id = x.id
      where x.group_id = g and x.game_id is null and x.throwback_of is null and a.user_id = auth.uid()) >= 3 then
    raise exception 'You can add up to 3 entries for each game.';
  end if;
  insert into private.entries (group_id, category, body)
    values (g, submit_entry.category, btrim(submit_entry.body)) returning id into e;
  insert into private.entry_authors (entry_id, user_id) values (e, auth.uid());
  return e;
end $$;

create function public.edit_entry(e uuid, category text, body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.own_entry(e);
  update private.entries x set category = edit_entry.category, body = btrim(edit_entry.body) where x.id = e;
end $$;

create function public.delete_entry(e uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.own_entry(e);
  delete from private.entries where id = e;
end $$;

create function public.my_entries(g uuid) returns table (id uuid, category text, body text, throwback boolean)
language sql stable security definer set search_path = '' as $$
  select x.id, x.category, x.body, x.throwback_of is not null
  from private.entries x join private.entry_authors a on a.entry_id = x.id
  where x.group_id = g and x.game_id is null and a.user_id = auth.uid() and private.is_member(g)
  order by x.id;
$$;

create function public.entry_count(g uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from private.entries where group_id = g and game_id is null and private.is_member(g);
$$;

-- For moderation. Order is random and there is no author or time.
create function public.pending_entries(g uuid) returns table (id uuid, category text, body text, throwback boolean)
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_group(g, true);
  return query select x.id, x.category, x.body, x.throwback_of is not null
    from private.entries x where x.group_id = g and x.game_id is null order by x.id;
end $$;

create function public.remove_entry(e uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  select group_id into g from private.entries where id = e and game_id is null;
  perform private.lock_group(g, true);
  delete from private.entries where id = e and game_id is null;
end $$;

-- Playing -------------------------------------------------------------------

create function public.start_game(g uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare gm uuid; last_start timestamptz;
begin
  perform private.lock_group(g, true);
  if exists (select 1 from public.games where group_id = g and status in ('live', 'ready')) then
    raise exception 'A game is already running.';
  end if;
  if (select count(*) from public.group_members where group_id = g and left_at is null) < 4 then
    raise exception 'You need at least 4 members to play.';
  end if;
  if (select count(*) from private.entries where group_id = g and game_id is null) < 3 then
    raise exception 'You need at least 3 entries to play.';
  end if;
  select max(started_at) into last_start from public.games where group_id = g;
  insert into public.games (group_id, number)
    select g, coalesce(max(number), 0) + 1 from public.games where group_id = g returning id into gm;
  insert into public.game_players (game_id, user_id, playing)
    select gm, m.user_id, m.left_at is null from public.group_members m
    where m.group_id = g and (m.left_at is null or m.left_at > coalesce(last_start, '-infinity'));
  -- A throwback's author was already revealed, so listing them gives nothing away.
  insert into public.game_players (game_id, user_id, playing)
    select distinct gm, a.user_id, false from private.entries x join private.entry_authors a on a.entry_id = x.id
    where x.group_id = g and x.game_id is null and x.throwback_of is not null
    on conflict do nothing;
  update private.entries x set game_id = gm, position = s.n
    from (select id, row_number() over (order by gen_random_uuid()) n
          from private.entries where group_id = g and game_id is null) s
    where s.id = x.id;
  perform private.ping(g);
  return gm;
end $$;

-- Everything a phone needs to draw the current moment, and nothing more.
create function public.game_state(gm uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s public.games; e private.entries; me uuid := auth.uid(); author uuid; author_playing boolean; n int;
begin
  if not private.in_game(gm) then raise exception 'You are not in this game.'; end if;
  select * into s from public.games where id = gm;
  if s.status = 'live' then
    select * into e from private.entries x where x.game_id = gm and x.position = s.position;
    select user_id into author from private.entry_authors where entry_id = e.id;
    author_playing := exists (select 1 from public.game_players where game_id = gm and user_id = author and playing);
    -- The author counts as having guessed, so a missing guess can't point at them.
    -- Anyone who leaves drops out of the count, whether they guessed or wrote it.
    select count(*) into n from private.guesses q join public.game_players p on p.game_id = gm and p.user_id = q.user_id
      where q.entry_id = e.id and p.playing;
    n := n + author_playing::int;
  end if;
  return jsonb_build_object(
    'status', s.status, 'number', s.number,
    'total', (select count(*) from private.entries x where x.game_id = gm and not x.removed),
    'index', (select count(*) from private.entries x where x.game_id = gm and not x.removed and x.position <= s.position),
    'players', (select count(*) from public.game_players where game_id = gm and playing),
    'entry', case when e.id is not null then jsonb_build_object(
      'id', e.id, 'category', e.category, 'body', e.body, 'throwback', e.throwback_of is not null,
      'mine', coalesce(author = me, false), 'guessed', n,
      'my_guess', (select guessed_id from private.guesses where entry_id = e.id and user_id = me)) end);
end $$;

create function public.guess(e uuid, who uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare gm uuid; s public.games;
begin
  select game_id into gm from private.entries where id = e;
  if gm is null or not private.in_game(gm) then raise exception 'You are not in this game.'; end if;
  select * into s from public.games where id = gm for share;
  if s.status <> 'live' or not exists (select 1 from private.entries where id = e and position = s.position and not removed) then
    raise exception 'The group has moved on from that entry.';
  end if;
  if who = auth.uid() then raise exception 'You can''t pick yourself.'; end if;
  if exists (select 1 from private.entry_authors where entry_id = e and user_id = auth.uid()) then
    raise exception 'You wrote this one, so you can''t guess.';
  end if;
  if not exists (select 1 from public.game_players where game_id = gm and user_id = who) then
    raise exception 'That person is not in this game.';
  end if;
  insert into private.guesses (entry_id, user_id, guessed_id) values (e, auth.uid(), who)
    on conflict (entry_id, user_id) do update set guessed_id = excluded.guessed_id;
  perform private.ping(s.group_id);
end $$;

-- `at` is the position the administrator is looking at, so a double tap or a
-- second device can't skip an entry.
create function public.move_game(gm uuid, at int, step int) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.games; target int;
begin
  s := private.lock_game(gm, true);
  if s.status <> 'live' or step not in (-1, 1) then raise exception 'This game can''t move.'; end if;
  if (select count(*) from private.entries where game_id = gm and not removed and position <= s.position) <> at then return; end if;
  if step = 1 then
    select min(position) into target from private.entries where game_id = gm and not removed and position > s.position;
    if target is null then update public.games set status = 'ready' where id = gm; end if;
  else
    select max(position) into target from private.entries where game_id = gm and not removed and position < s.position;
  end if;
  if target is not null then update public.games set position = target where id = gm; end if;
  perform private.ping(s.group_id);
end $$;

create function public.remove_live_entry(gm uuid, e uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.games; target int;
begin
  s := private.lock_game(gm, true);
  if s.status <> 'live' or not exists (select 1 from private.entries where id = e and game_id = gm and position = s.position) then
    raise exception 'The group has moved on from that entry.';
  end if;
  update private.entries set removed = true where id = e;
  select min(position) into target from private.entries where game_id = gm and not removed and position > s.position;
  if target is not null then
    update public.games set position = target where id = gm;
  elsif exists (select 1 from private.entries where game_id = gm and not removed) then
    update public.games set status = 'ready' where id = gm;
  else
    update public.games set status = 'ended', finished_at = now() where id = gm;
  end if;
  perform private.ping(s.group_id);
end $$;

create function public.reveal_game(gm uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.games;
begin
  s := private.lock_game(gm, true);
  if s.status <> 'ready' then raise exception 'Play every entry before the reveal.'; end if;
  update public.games set status = 'revealed', finished_at = now() where id = gm;
  perform private.ping(s.group_id);
end $$;

create function public.end_game(gm uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.games;
begin
  s := private.lock_game(gm, true);
  if s.status not in ('live', 'ready') then raise exception 'This game is already over.'; end if;
  update public.games set status = 'ended', finished_at = now() where id = gm;
  perform private.ping(s.group_id);
end $$;

-- The only place authors come out. A game that ended without a reveal returns
-- its entries with no names. A deleted account shows as a null author.
create function public.game_results(gm uuid) returns table
  (id uuid, category text, body text, author uuid, my_guess uuid, right_guesses int, wrong_guesses int)
language plpgsql stable security definer set search_path = '' as $$
declare s public.games;
begin
  if not private.in_game(gm) then raise exception 'You are not in this game.'; end if;
  select * into s from public.games where games.id = gm;
  if s.status = 'revealed' then
    return query select x.id, x.category, x.body, a.user_id,
      (select q.guessed_id from private.guesses q where q.entry_id = x.id and q.user_id = auth.uid()),
      (select count(*)::int from private.guesses q where q.entry_id = x.id and q.guessed_id = a.user_id),
      (select count(*)::int from private.guesses q where q.entry_id = x.id and q.guessed_id <> a.user_id)
      from private.entries x left join private.entry_authors a on a.entry_id = x.id
      where x.game_id = gm and not x.removed order by x.position;
  elsif s.status = 'ended' then
    return query select x.id, x.category, x.body, null::uuid, null::uuid, null::int, null::int
      from private.entries x where x.game_id = gm and not x.removed
        -- Entries nobody got to see stay unseen.
        and x.position <= s.position order by x.position;
  else
    raise exception 'The reveal hasn''t started.';
  end if;
end $$;

-- 100 for a right guess, 50 to the author for each wrong one.
create function private.scores(gms uuid[]) returns table (user_id uuid, points int, right_guesses int, fooled int)
language sql stable security definer set search_path = '' as $$
  with q as (
    select g.user_id guesser, a.user_id author, g.guessed_id = a.user_id ok
    from private.guesses g join private.entries x on x.id = g.entry_id join private.entry_authors a on a.entry_id = x.id
      join public.games m on m.id = x.game_id
    where x.game_id = any (gms) and m.status = 'revealed' and not x.removed),
  p as (select distinct user_id from public.game_players where game_id = any (gms)),
  t as (select p.user_id,
      (select count(*)::int from q where q.guesser = p.user_id and q.ok) r,
      (select count(*)::int from q where q.author = p.user_id and not q.ok) f from p)
  select user_id, r * 100 + f * 50, r, f from t;
$$;

create function public.game_scores(gm uuid) returns table (user_id uuid, points int, right_guesses int, fooled int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.in_game(gm) or not exists (select 1 from public.games where id = gm and status = 'revealed') then
    raise exception 'The reveal hasn''t started.';
  end if;
  return query select * from private.scores(array[gm]) s order by s.points desc;
end $$;

create function public.group_scores(g uuid) returns table (user_id uuid, points int, right_guesses int, fooled int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_member(g) then raise exception 'You are not in this group.'; end if;
  return query select s.* from private.scores(array(select id from public.games where group_id = g and status = 'revealed')) s
    join public.group_members m on m.group_id = g and m.user_id = s.user_id and m.left_at is null
    order by s.points desc;
end $$;

create function public.bring_back(e uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare x private.entries; author uuid;
begin
  select * into x from private.entries where id = e and not removed;
  if x.game_id is null or not private.in_game(x.game_id)
    or not exists (select 1 from public.games where id = x.game_id and status = 'revealed') then
    raise exception 'Only revealed entries can come back.';
  end if;
  perform private.lock_group(x.group_id, false);
  select user_id into author from private.entry_authors where entry_id = e;
  if author is null then raise exception 'The author has deleted their account.'; end if;
  insert into private.entries (group_id, category, body, throwback_of)
    values (x.group_id, x.category, x.body, coalesce(x.throwback_of, x.id))
    on conflict do nothing returning id into e;
  if e is not null then insert into private.entry_authors (entry_id, user_id) values (e, author); end if;
end $$;

-- Access --------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.games enable row level security;
alter table public.game_players enable row level security;

revoke all on public.profiles, public.groups, public.group_members, public.games, public.game_players from anon, authenticated;
grant select on public.profiles, public.groups, public.group_members, public.games, public.game_players to authenticated;

create policy "see people you play with" on public.profiles for select to authenticated using (private.shares_group(id));
create policy "see your groups" on public.groups for select to authenticated using (private.is_member(id));
create policy "see members of your groups" on public.group_members for select to authenticated using (private.is_member(group_id));
create policy "see games you played" on public.games for select to authenticated
  using (private.in_game(id) or private.is_member(group_id));
create policy "see who played with you" on public.game_players for select to authenticated using (private.in_game(game_id));

create policy "listen to your groups" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and exists (select 1 from public.group_members m
    where m.user_id = (select auth.uid()) and m.left_at is null and 'group:' || m.group_id::text = (select realtime.topic())));

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_member(uuid), private.shares_group(uuid), private.in_game(uuid) to authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
-- Future functions must be opened up on purpose.
alter default privileges in schema private revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from public, anon;
