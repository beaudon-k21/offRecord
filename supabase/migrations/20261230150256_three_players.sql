-- Games can start with 3 members instead of 4. Nothing else changes.
create or replace function public.start_game(g uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare gm uuid; last_start timestamptz;
begin
  perform private.lock_group(g, true);
  if exists (select 1 from public.games where group_id = g and status in ('live', 'ready')) then
    raise exception 'A game is already running.';
  end if;
  if (select count(*) from public.group_members where group_id = g and left_at is null) < 3 then
    raise exception 'You need at least 3 members to play.';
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
