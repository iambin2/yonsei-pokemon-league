-- 도전의 탑 비로그인(닉네임) 도전 지원 (2026-12-20). tower_cups_host_and_code.sql 및 tower_history.sql 뒤에 실행한다. 두 번 실행해도 안전하다.
-- 누구든지 기기별 게스트 토큰 + 닉네임(1~20자)으로 월간 도전의 탑에 오르고, 순위표(streak_board)와 내 도전(streak_my_runs)을 볼 수 있다.
-- 승인된 Google 계정은 기존처럼 계정 소유(auth_user_id)로 기록되며, 원하면 닉네임을 지정해 도전할 수 있다.

begin;

-- 1. streak_runs 소유 제약 완화: cup_id 없이도(월간 도전의 탑) guest_token_hash 기반 비로그인 도전을 허용한다.
alter table public.streak_runs drop constraint if exists streak_runs_owner;
alter table public.streak_runs add constraint streak_runs_owner check (
  (auth_user_id is not null and cup_id is null and guest_token_hash is null)
  or (auth_user_id is null and guest_token_hash is not null and daily is null)
);

-- 2. 비로그인 월간 도전의 탑 인덱스 (기기당 진행 중인 열린 도전 1개, 내 도전 조회용).
create unique index if not exists streak_runs_one_active_guest_open
  on public.streak_runs (guest_token_hash)
  where status = 'active' and guest_token_hash is not null and cup_id is null and daily is null;
create index if not exists streak_runs_guest_started
  on public.streak_runs (guest_token_hash, started_at desc)
  where guest_token_hash is not null;

-- 3. 승인된 Google 계정 도전 시작: 선택적 닉네임(p_nickname) 지원. 비어 있으면 계정의 승인된 이름을 사용한다.
drop function if exists public.streak_begin(uuid, text, jsonb, boolean);
create or replace function public.streak_begin(
  p_user uuid, p_format_id text, p_offer jsonb, p_daily boolean default false, p_nickname text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account_name text;
  v_name text;
  v_run uuid;
  v_day date := case when p_daily then (now() at time zone 'Asia/Seoul')::date end;
  v_stale record;
  v_keep_from timestamptz := (date_trunc('month', now() at time zone 'Asia/Seoul') - interval '1 month') at time zone 'Asia/Seoul';
begin
  select a.requested_name into v_account_name from public.player_accounts a where a.auth_user_id = p_user and a.status = 'approved';
  if v_account_name is null then
    raise exception using errcode = '42501', message = '이름이 승인된 Google 계정만 도전의 탑에 오를 수 있습니다.';
  end if;
  v_name := coalesce(nullif(btrim(coalesce(p_nickname, '')), ''), btrim(v_account_name));
  if char_length(v_name) not between 1 and 20 then
    raise exception using errcode = '22023', message = '닉네임은 1자에서 20자입니다.';
  end if;
  perform pg_advisory_xact_lock(hashtext('streak_start'));
  if (select count(*) from public.streak_runs r where r.started_at > now() - interval '1 day') >= 300 then
    raise exception using errcode = 'P0001', message = '오늘의 도전의 탑이 모두 찼습니다. 내일 다시 도전해 주세요.';
  end if;
  if p_daily and exists (select 1 from public.streak_runs r where r.auth_user_id = p_user and r.daily = v_day) then
    raise exception using errcode = 'P0001', message = '오늘의 탑은 하루에 한 번 오를 수 있습니다.';
  end if;

  for v_stale in
    select r.id as run_id, r.battle_id from public.streak_runs r
     where r.auth_user_id = p_user and r.status = 'active' and (r.daily is null) = (not p_daily) for update
  loop
    update public.battles b
       set status = 'ended', winner = 'p2', ended_by = 'forfeit', log = b.spectator_log, input_log = '', version = b.version + 1, updated_at = now()
     where b.id = v_stale.battle_id and b.status = 'active';
    if v_stale.battle_id is not null then perform public.streak_clear_secret(v_stale.battle_id); end if;
    update public.streak_runs r set status = 'ended', ended_at = now(), offer = null where r.id = v_stale.run_id;
  end loop;

  for v_stale in
    select b.id, b.run_id from public.battles b
     where b.kind = 'streak' and b.status = 'active' and b.deadline_at < now() - interval '1 minute'
     order by b.deadline_at limit 20 for update skip locked
  loop
    update public.battles b
       set status = 'ended', winner = 'p2', ended_by = 'timeout', log = b.spectator_log, input_log = '', version = b.version + 1, updated_at = now()
     where b.id = v_stale.id;
  end loop;

  delete from public.battles b
   where b.id in (select o.id from public.battles o where o.kind = 'streak' and o.status = 'ended' and o.created_at < v_keep_from limit 200);

  insert into public.streak_runs (auth_user_id, trainer_name, format_id, month, offer, daily)
  values (p_user, v_name, p_format_id, (date_trunc('month', now() at time zone 'Asia/Seoul'))::date, p_offer, v_day)
  returning id into v_run;
  return jsonb_build_object('run_id', v_run, 'trainer_name', v_name, 'wins', 0, 'lives', 2, 'daily', v_day);
end;
$$;
revoke all on function public.streak_begin(uuid, text, jsonb, boolean, text) from public, anon, authenticated;
grant execute on function public.streak_begin(uuid, text, jsonb, boolean, text) to service_role;

-- 4. 비로그인(닉네임) 월간 도전의 탑 시작 (service_role 전용, 배틀 함수만 부른다).
create or replace function public.streak_begin_open_guest(
  p_guest_token text, p_nickname text, p_format_id text, p_offer jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text := btrim(coalesce(p_guest_token, ''));
  v_name text := btrim(coalesce(p_nickname, ''));
  v_hash text;
  v_run uuid;
  v_stale record;
  v_keep_from timestamptz := (date_trunc('month', now() at time zone 'Asia/Seoul') - interval '1 month') at time zone 'Asia/Seoul';
begin
  if char_length(v_token) < 16 then
    raise exception using errcode = '42501', message = '참가 정보를 확인하지 못했습니다. 다시 시도해 주세요.';
  end if;
  if char_length(v_name) not between 1 and 20 then
    raise exception using errcode = '22023', message = '닉네임은 1자에서 20자입니다.';
  end if;
  v_hash := public.tower_cup_guest_hash(v_token);

  perform pg_advisory_xact_lock(hashtext('streak_start'));
  if (select count(*) from public.streak_runs r where r.started_at > now() - interval '1 day') >= 300 then
    raise exception using errcode = 'P0001', message = '오늘의 도전의 탑이 모두 찼습니다. 내일 다시 도전해 주세요.';
  end if;

  for v_stale in
    select r.id as run_id, r.battle_id from public.streak_runs r
     where r.cup_id is null and r.guest_token_hash = v_hash and r.status = 'active' for update
  loop
    update public.battles b
       set status = 'ended', winner = 'p2', ended_by = 'forfeit', log = b.spectator_log, input_log = '', version = b.version + 1, updated_at = now()
     where b.id = v_stale.battle_id and b.status = 'active';
    if v_stale.battle_id is not null then perform public.streak_clear_secret(v_stale.battle_id); end if;
    update public.streak_runs r set status = 'ended', ended_at = now(), offer = null where r.id = v_stale.run_id;
  end loop;

  for v_stale in
    select b.id, b.run_id from public.battles b
     where b.kind = 'streak' and b.status = 'active' and b.deadline_at < now() - interval '1 minute'
     order by b.deadline_at limit 20 for update skip locked
  loop
    update public.battles b
       set status = 'ended', winner = 'p2', ended_by = 'timeout', log = b.spectator_log, input_log = '', version = b.version + 1, updated_at = now()
     where b.id = v_stale.id;
  end loop;

  delete from public.battles b
   where b.id in (select o.id from public.battles o where o.kind = 'streak' and o.status = 'ended' and o.created_at < v_keep_from limit 200);

  insert into public.streak_runs (auth_user_id, cup_id, guest_token_hash, trainer_name, format_id, month, offer, daily)
  values (null, null, v_hash, v_name, p_format_id, (date_trunc('month', now() at time zone 'Asia/Seoul'))::date, p_offer, null)
  returning id into v_run;
  return jsonb_build_object('run_id', v_run, 'trainer_name', v_name, 'wins', 0, 'lives', 2);
end;
$$;
revoke all on function public.streak_begin_open_guest(text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.streak_begin_open_guest(text, text, text, jsonb) to service_role;

-- 5. 비로그인(닉네임) 진행 중인 월간 도전 조회 (service_role 전용).
create or replace function public.streak_active_run_open_guest(p_guest_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('run_id', r.id, 'trainer_name', r.trainer_name, 'wins', r.wins, 'lives', r.lives, 'battle_id', r.battle_id,
         'offer', r.offer, 'daily', r.daily, 'games', (select count(*) from public.battles g where g.run_id = r.id))
    from public.streak_runs r
   where r.cup_id is null
     and r.daily is null
     and r.guest_token_hash = public.tower_cup_guest_hash(btrim(coalesce(p_guest_token, '')))
     and r.status = 'active';
$$;
revoke all on function public.streak_active_run_open_guest(text) from public, anon, authenticated;
grant execute on function public.streak_active_run_open_guest(text) to service_role;

-- 6. 월간 순위(streak_board): 승인된 계정과 비로그인 월간 도전(cup_id is null)을 함께 세고, 게스트 토큰으로 본인 줄을 표시한다.
drop function if exists public.streak_board(date);
create or replace function public.streak_board(p_month date default null, p_guest_token text default null)
returns table (place integer, trainer_name text, wins integer, live boolean, battle_id text, reached_at timestamptz, mine boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select (select auth.uid()) as uid,
           case when nullif(btrim(coalesce(p_guest_token, '')), '') is not null
                then public.tower_cup_guest_hash(btrim(p_guest_token)) end as g_hash
  ), month_runs as (
    select r.*,
           case when r.auth_user_id is not null then 'u:' || r.auth_user_id else 'g:' || r.guest_token_hash end as player_key,
           coalesce(r.last_win_at, r.started_at) as reached,
           (r.status = 'active' and b.status = 'active' and b.deadline_at > now()) as is_live
      from public.streak_runs r
      left join public.battles b on b.id = r.battle_id
     where r.month = coalesce(p_month, (date_trunc('month', now() at time zone 'Asia/Seoul'))::date)
       and r.daily is null
       and r.cup_id is null
  ), best as (
    select distinct on (m.player_key) m.*
      from month_runs m
     where m.wins > 0 or m.is_live
     order by m.player_key, m.wins desc, m.reached, m.is_live desc
  )
  select (row_number() over (order by b.wins desc, b.reached))::integer, b.trainer_name, b.wins, coalesce(b.is_live, false),
         case when b.is_live then b.battle_id end, b.reached,
         ((b.auth_user_id is not null and b.auth_user_id = me.uid)
          or (b.guest_token_hash is not null and me.g_hash is not null and b.guest_token_hash = me.g_hash))
    from best b, me
   order by b.wins desc, b.reached
   limit 100;
$$;
revoke all on function public.streak_board(date, text) from public;
grant execute on function public.streak_board(date, text) to anon, authenticated, service_role;

-- 7. 내 도전(streak_my_runs): 로그인 계정 또는 게스트 토큰이 자신의 도전 목록만 읽는다.
drop function if exists public.streak_my_runs(integer, integer);
create or replace function public.streak_my_runs(p_limit integer default 30, p_offset integer default 0, p_guest_token text default null)
returns table (run_id uuid, month date, daily date, wins integer, lives integer, status text, started_at timestamptz, ended_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select (select auth.uid()) as uid,
           case when nullif(btrim(coalesce(p_guest_token, '')), '') is not null
                then public.tower_cup_guest_hash(btrim(p_guest_token)) end as g_hash
  )
  select r.id, r.month, r.daily, r.wins, r.lives, r.status, r.started_at, r.ended_at
    from public.streak_runs r, me
   where (me.uid is not null and r.auth_user_id = me.uid)
      or (me.g_hash is not null and r.guest_token_hash = me.g_hash)
   order by r.started_at desc
   limit least(greatest(coalesce(p_limit, 30), 1), 100) offset greatest(coalesce(p_offset, 0), 0);
$$;
revoke all on function public.streak_my_runs(integer, integer, text) from public;
grant execute on function public.streak_my_runs(integer, integer, text) to anon, authenticated;

-- 8. 지난 달 상위 3위와 아카이브, 등반전 자동 집계, 순위 추월 알림도 비로그인 월간 도전(cup_id is null)을 함께 다룬다.
do $$ begin
  if to_regprocedure('public.streak_month_tops()') is not null then
    execute $fn$
      create or replace function public.streak_month_tops()
      returns table (month date, place integer, trainer_name text, wins integer, run_id uuid, reached_at timestamptz)
      language sql stable security definer set search_path = ''
      as $body$
        with best as (
          select distinct on (r.month, case when r.auth_user_id is not null then 'u:' || r.auth_user_id else 'g:' || r.guest_token_hash end)
                 r.month, r.trainer_name, r.wins, r.id, coalesce(r.last_win_at, r.started_at) as reached
            from public.streak_runs r
           where r.daily is null and r.cup_id is null and r.wins > 0
             and r.month < (date_trunc('month', now() at time zone 'Asia/Seoul'))::date
           order by r.month, case when r.auth_user_id is not null then 'u:' || r.auth_user_id else 'g:' || r.guest_token_hash end,
                    r.wins desc, coalesce(r.last_win_at, r.started_at)
        ), ranked as (
          select b.*, (row_number() over (partition by b.month order by b.wins desc, b.reached))::integer as place from best b
        )
        select k.month, k.place, k.trainer_name, k.wins, k.id, k.reached from ranked k where k.place <= 3 order by k.month desc, k.place;
      $body$;
    $fn$;
  end if;

  if to_regclass('public.tower_archive') is not null then
    execute $fn$
      create or replace function public.tower_archive_keep()
      returns trigger language plpgsql security definer set search_path = ''
      as $body$
      declare v_run public.streak_runs%rowtype;
      begin
        if old.kind <> 'streak' or old.run_id is null or old.status <> 'ended' then return old; end if;
        select * into v_run from public.streak_runs r where r.id = old.run_id;
        if not found or v_run.daily is not null or v_run.cup_id is not null or v_run.wins <= 0 then return old; end if;
        if exists (
          select 1 from public.streak_runs r
           where r.month = v_run.month and r.daily is null and r.cup_id is null and r.wins > 0
             and (r.wins > v_run.wins or (r.wins = v_run.wins and coalesce(r.last_win_at, r.started_at) < coalesce(v_run.last_win_at, v_run.started_at)))
        ) then return old; end if;
        insert into public.tower_archive (battle_id, run_id, month, format_id, p1_name, p2_name, winner, ended_by, turn, spectator_log, input_log, created_at)
        values (old.id, old.run_id, v_run.month, old.format_id, old.p1_name, old.p2_name, old.winner, old.ended_by, old.turn, old.spectator_log, old.input_log, old.created_at)
        on conflict (battle_id) do nothing;
        return old;
      end;
      $body$;
    $fn$;
  end if;

  if to_regclass('public.tower_cups') is not null then
    execute $fn$
      create or replace function public.tower_cup_enter()
      returns trigger language plpgsql security definer set search_path = ''
      as $body$
      begin
        begin
          if new.auth_user_id is not null then
            insert into public.tower_cup_runs (cup_id, run_id, auth_user_id, player_key, nth, wins, reached_at)
            select c.id, new.id, new.auth_user_id, 'u:' || new.auth_user_id, n.done + 1, new.wins, new.started_at
              from public.tower_cups c
              join public.tower_cup_players p on p.cup_id = c.id and p.auth_user_id = new.auth_user_id
             cross join lateral (select count(*)::integer as done from public.tower_cup_runs r where r.cup_id = c.id and r.player_key = 'u:' || new.auth_user_id) n
             where new.started_at >= c.starts_at and new.started_at < c.ends_at
               and (c.run_limit is null or n.done < c.run_limit)
            on conflict do nothing;
          elsif new.guest_token_hash is not null then
            insert into public.tower_cup_runs (cup_id, run_id, auth_user_id, player_key, nth, wins, reached_at)
            select c.id, new.id, null, 'g:' || new.guest_token_hash, n.done + 1, new.wins, new.started_at
              from public.tower_cups c
              join public.tower_cup_players p on p.cup_id = c.id and p.guest_token_hash = new.guest_token_hash
             cross join lateral (select count(*)::integer as done from public.tower_cup_runs r where r.cup_id = c.id and r.player_key = 'g:' || new.guest_token_hash) n
             where (new.cup_id is null or c.id = new.cup_id)
               and new.started_at >= c.starts_at and new.started_at < c.ends_at
               and (c.run_limit is null or n.done < c.run_limit)
            on conflict do nothing;
          end if;
        exception when others then
          raise warning 'tower_cup_enter: %', sqlerrm;
        end;
        return null;
      end;
      $body$;
    $fn$;
  end if;

  if to_regprocedure('public.push_tower_passed()') is not null then
    execute $fn$
      create or replace function public.push_tower_passed()
      returns trigger language plpgsql security definer set search_path = ''
      as $body$
      declare
        v_prev_best integer;
        v_prev_reached timestamptz;
        v_actor_key text := case when new.auth_user_id is not null then 'u:' || new.auth_user_id else 'g:' || new.guest_token_hash end;
      begin
        begin
          if new.cup_id is not null then return null; end if;
          select max(r.wins) into v_prev_best
            from public.streak_runs r
           where (case when r.auth_user_id is not null then 'u:' || r.auth_user_id else 'g:' || r.guest_token_hash end) = v_actor_key
             and r.month = new.month and r.daily is null and r.cup_id is null and r.id <> new.id;
          if coalesce(v_prev_best, 0) > old.wins then return null; end if;
          select min(coalesce(r.last_win_at, r.started_at)) into v_prev_reached
            from public.streak_runs r
           where (case when r.auth_user_id is not null then 'u:' || r.auth_user_id else 'g:' || r.guest_token_hash end) = v_actor_key
             and r.month = new.month and r.daily is null and r.cup_id is null and r.id <> new.id and r.wins = old.wins;
          v_prev_reached := least(v_prev_reached, coalesce(old.last_win_at, old.started_at));

          insert into public.push_outbox (dedup, kind, auth_user_id, title, body, url)
          select 'pass:' || new.id || ':' || new.wins || ':' || b.auth_user_id, 'tower', b.auth_user_id, '도전의 탑',
                 left(new.trainer_name, 20) || ' 님이 ' || new.wins || '연승으로 이번 달 순위에서 앞섰습니다.', '?view=battle&tab=streak'
            from (select r.auth_user_id, max(r.wins) as best from public.streak_runs r
                   where r.month = new.month and r.daily is null and r.cup_id is null
                     and r.auth_user_id is not null and r.auth_user_id is distinct from new.auth_user_id
                   group by r.auth_user_id) b
           where b.best = old.wins
             and (select min(coalesce(r.last_win_at, r.started_at)) from public.streak_runs r
                   where r.auth_user_id = b.auth_user_id and r.month = new.month and r.daily is null and r.cup_id is null and r.wins = b.best) < v_prev_reached
          on conflict (dedup) do nothing;
        exception when others then
          raise warning 'push_tower_passed: %', sqlerrm;
        end;
        return null;
      end;
      $body$;
    $fn$;
  end if;
end $$;

-- 9. 등반전 주최(열기·수정·마감·삭제) 비로그인(닉네임 + 기기 게스트 토큰) 지원
alter table public.tower_cups alter column host_user drop not null;
alter table public.tower_cups add column if not exists host_guest_hash text;
alter table public.tower_cups drop constraint if exists tower_cups_host_owner;
alter table public.tower_cups add constraint tower_cups_host_owner check (
  (host_user is not null and host_guest_hash is null)
  or (host_user is null and host_guest_hash is not null)
);
create index if not exists tower_cups_host_guest on public.tower_cups (host_guest_hash, ends_at) where host_guest_hash is not null;

drop function if exists public.tower_cup_create(text, timestamptz, timestamptz, text, integer, text);
create or replace function public.tower_cup_create(
  p_title text, p_starts_at timestamptz, p_ends_at timestamptz, p_room text, p_limit integer default null, p_nickname text default null, p_guest_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_approved_name text;
  v_token text := btrim(coalesce(p_guest_token, ''));
  v_hash text;
  v_name text;
  v_key text;
  v_start timestamptz := greatest(coalesce(p_starts_at, now()), now());
  v_code text;
  v_id uuid;
begin
  if v_user is not null then
    select btrim(a.requested_name) into v_approved_name
      from public.player_accounts a where a.auth_user_id = v_user and a.status = 'approved';
  end if;
  if v_approved_name is not null then
    v_name := coalesce(nullif(btrim(coalesce(p_nickname, '')), ''), v_approved_name);
    v_key := 'u:' || v_user;
  else
    v_user := null;
    if char_length(v_token) < 16 then
      raise exception using errcode = '42501', message = '참가 정보를 확인하지 못했습니다. 다시 시도해 주세요.';
    end if;
    v_name := btrim(coalesce(p_nickname, ''));
    v_hash := public.tower_cup_guest_hash(v_token);
    v_key := 'g:' || v_hash;
  end if;
  if char_length(v_name) not between 1 and 20 then
    raise exception using errcode = '22023', message = '닉네임은 1자에서 20자입니다.';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 24 then
    raise exception using errcode = '22023', message = '등반전 이름은 1자에서 24자입니다.';
  end if;
  if p_room is null or p_room not in ('open', 'code') then
    raise exception using errcode = '22023', message = '입장 방식을 골라 주세요.';
  end if;
  if p_limit is not null and p_limit not between 1 and 20 then
    raise exception using errcode = '22023', message = '반영 횟수는 1번에서 20번입니다.';
  end if;
  if p_ends_at is null or p_ends_at <= v_start then
    raise exception using errcode = '22023', message = '마감은 시작보다 뒤여야 합니다.';
  end if;
  if p_ends_at > v_start + interval '31 days' then
    raise exception using errcode = '22023', message = '등반전은 31일까지 열 수 있습니다.';
  end if;
  perform pg_advisory_xact_lock(hashtext('tower_cup_create'));
  if (v_user is not null and exists (select 1 from public.tower_cups c where c.host_user = v_user and c.ends_at > now()))
     or (v_hash is not null and exists (select 1 from public.tower_cups c where c.host_guest_hash = v_hash and c.ends_at > now())) then
    raise exception using errcode = 'P0001', message = '이미 연 등반전이 있습니다. 그 등반전이 끝나면 새로 열 수 있습니다.';
  end if;
  if (select count(*) from public.tower_cups c where c.created_at > now() - interval '1 day') >= 50 then
    raise exception using errcode = 'P0001', message = '오늘 열 수 있는 등반전이 모두 찼습니다. 내일 다시 열어 주세요.';
  end if;
  if p_room = 'code' then v_code := (1000 + floor(random() * 9000))::integer::text; end if;
  insert into public.tower_cups (title, host_user, host_guest_hash, host_name, starts_at, ends_at, room, code, run_limit)
  values (btrim(p_title), v_user, v_hash, v_name, v_start, p_ends_at, p_room, v_code, p_limit)
  returning id into v_id;
  insert into public.tower_cup_players (cup_id, player_key, auth_user_id, guest_token_hash, trainer_name)
  values (v_id, v_key, v_user, v_hash, v_name);
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;
revoke all on function public.tower_cup_create(text, timestamptz, timestamptz, text, integer, text, text) from public;
grant execute on function public.tower_cup_create(text, timestamptz, timestamptz, text, integer, text, text) to anon, authenticated;

drop function if exists public.tower_cup_update(uuid, text, timestamptz, timestamptz, text, integer, text);
create or replace function public.tower_cup_update(
  p_id uuid, p_title text, p_starts_at timestamptz, p_ends_at timestamptz, p_room text, p_limit integer default null, p_nickname text default null, p_guest_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_token text := btrim(coalesce(p_guest_token, ''));
  v_hash text := case when char_length(v_token) >= 16 then public.tower_cup_guest_hash(v_token) end;
  v_cup public.tower_cups;
  v_host_key text;
  v_name text;
  v_start timestamptz;
  v_code text;
begin
  select * into v_cup from public.tower_cups c
   where c.id = p_id
     and ((c.host_user is not null and c.host_user = v_user)
       or (c.host_guest_hash is not null and v_hash is not null and c.host_guest_hash = v_hash))
   for update;
  if v_cup.id is null then
    raise exception using errcode = '42501', message = '연 사람만 수정할 수 있습니다.';
  end if;
  v_host_key := case when v_cup.host_user is not null then 'u:' || v_cup.host_user else 'g:' || v_cup.host_guest_hash end;
  v_name := coalesce(nullif(btrim(coalesce(p_nickname, '')), ''), v_cup.host_name);
  if char_length(v_name) not between 1 and 20 then
    raise exception using errcode = '22023', message = '닉네임은 1자에서 20자입니다.';
  end if;
  if exists (select 1 from public.tower_cup_players p where p.cup_id = p_id and lower(btrim(p.trainer_name)) = lower(v_name) and p.player_key <> v_host_key) then
    raise exception using errcode = 'P0001', message = '이미 사용 중인 닉네임입니다.';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 24 then
    raise exception using errcode = '22023', message = '등반전 이름은 1자에서 24자입니다.';
  end if;
  if p_room is null or p_room not in ('open', 'code') then
    raise exception using errcode = '22023', message = '입장 방식을 골라 주세요.';
  end if;
  if p_limit is not null and p_limit not between 1 and 20 then
    raise exception using errcode = '22023', message = '반영 횟수는 1번에서 20번입니다.';
  end if;
  v_start := case when v_cup.starts_at <= now() then v_cup.starts_at else greatest(coalesce(p_starts_at, now()), now()) end;
  if p_ends_at is null or p_ends_at <= v_start then
    raise exception using errcode = '22023', message = '마감은 시작보다 뒤여야 합니다.';
  end if;
  if p_ends_at > v_start + interval '31 days' then
    raise exception using errcode = '22023', message = '등반전은 31일까지 열 수 있습니다.';
  end if;
  v_code := case
    when p_room = 'open' then null
    when v_cup.code is not null then v_cup.code
    else (1000 + floor(random() * 9000))::integer::text
  end;
  update public.tower_cups c
     set title = btrim(p_title), host_name = v_name, starts_at = v_start, ends_at = p_ends_at, room = p_room, code = v_code, run_limit = p_limit
   where c.id = p_id;
  update public.tower_cup_players p
     set trainer_name = v_name
   where p.cup_id = p_id and p.player_key = v_host_key;
  return jsonb_build_object('id', p_id, 'code', v_code);
end;
$$;
revoke all on function public.tower_cup_update(uuid, text, timestamptz, timestamptz, text, integer, text, text) from public;
grant execute on function public.tower_cup_update(uuid, text, timestamptz, timestamptz, text, integer, text, text) to anon, authenticated;

drop function if exists public.tower_cup_close(uuid);
create or replace function public.tower_cup_close(p_id uuid, p_guest_token text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_token text := btrim(coalesce(p_guest_token, ''));
  v_hash text := case when char_length(v_token) >= 16 then public.tower_cup_guest_hash(v_token) end;
  v_cup public.tower_cups;
begin
  select * into v_cup from public.tower_cups c
   where c.id = p_id
     and ((c.host_user is not null and c.host_user = v_user)
       or (c.host_guest_hash is not null and v_hash is not null and c.host_guest_hash = v_hash))
   for update;
  if v_cup.id is null then
    raise exception using errcode = '42501', message = '연 사람만 마감할 수 있습니다.';
  end if;
  if v_cup.ends_at <= now() then return jsonb_build_object('id', p_id, 'gone', false); end if;
  if v_cup.starts_at >= now() then
    delete from public.tower_cups c where c.id = p_id;
    return jsonb_build_object('id', p_id, 'gone', true);
  end if;
  update public.tower_cups c set ends_at = now() where c.id = p_id;
  return jsonb_build_object('id', p_id, 'gone', false);
end;
$$;
revoke all on function public.tower_cup_close(uuid, text) from public;
grant execute on function public.tower_cup_close(uuid, text) to anon, authenticated;

drop function if exists public.tower_cup_delete(uuid);
create or replace function public.tower_cup_delete(p_id uuid, p_guest_token text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_token text := btrim(coalesce(p_guest_token, ''));
  v_hash text := case when char_length(v_token) >= 16 then public.tower_cup_guest_hash(v_token) end;
  v_cup public.tower_cups;
begin
  select * into v_cup from public.tower_cups c
   where c.id = p_id
     and ((c.host_user is not null and c.host_user = v_user)
       or (c.host_guest_hash is not null and v_hash is not null and c.host_guest_hash = v_hash))
   for update;
  if v_cup.id is null then
    raise exception using errcode = '42501', message = '연 사람만 삭제할 수 있습니다.';
  end if;
  delete from public.battles b
   where b.run_id in (select r.id from public.streak_runs r where r.cup_id = p_id);
  delete from public.tower_cups c where c.id = p_id;
  return jsonb_build_object('id', p_id, 'deleted', true);
end;
$$;
revoke all on function public.tower_cup_delete(uuid, text) from public;
grant execute on function public.tower_cup_delete(uuid, text) to anon, authenticated;

drop function if exists public.tower_cups(text);
create function public.tower_cups(p_guest_token text default null)
returns table (id uuid, title text, host_name text, starts_at timestamptz, ends_at timestamptz, room text, run_limit integer, players integer,
               joined boolean, hosting boolean, leader_name text, leader_wins integer)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select (select auth.uid()) as uid,
           case when (select auth.uid()) is not null then 'u:' || (select auth.uid()) end as u_key,
           case when nullif(btrim(coalesce(p_guest_token, '')), '') is not null then public.tower_cup_guest_hash(btrim(p_guest_token)) end as g_hash,
           case when nullif(btrim(coalesce(p_guest_token, '')), '') is not null then 'g:' || public.tower_cup_guest_hash(btrim(p_guest_token)) end as g_key
  )
  select c.id, c.title, c.host_name, c.starts_at, c.ends_at, c.room, c.run_limit,
         (select count(*)::integer from public.tower_cup_players p where p.cup_id = c.id),
         exists (select 1 from public.tower_cup_players p, me where p.cup_id = c.id and (p.player_key = me.u_key or p.player_key = me.g_key)),
         ((c.host_user is not null and c.host_user = (select uid from me))
          or (c.host_guest_hash is not null and (select g_hash from me) is not null and c.host_guest_hash = (select g_hash from me))),
         l.trainer_name, l.wins
    from public.tower_cups c
    left join lateral (select p.trainer_name, r.wins
                         from public.tower_cup_runs r
                         join public.tower_cup_players p on p.cup_id = r.cup_id and p.player_key = r.player_key
                        where r.cup_id = c.id and r.wins > 0
                        order by r.wins desc, r.reached_at
                        limit 1) l on true
   where c.ends_at > now() - interval '7 days'
   order by (c.ends_at <= now()), (c.starts_at > now()), c.ends_at
   limit 30;
$$;
revoke all on function public.tower_cups(text) from public;
grant execute on function public.tower_cups(text) to anon, authenticated;

create or replace function public.tower_cup_board(p_id uuid, p_guest_token text default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with cup as (
    select c.*, (select auth.uid()) as me_uid,
           case when (select auth.uid()) is not null then 'u:' || (select auth.uid()) end as me_u_key,
           case when nullif(btrim(coalesce(p_guest_token, '')), '') is not null then public.tower_cup_guest_hash(btrim(p_guest_token)) end as me_g_hash,
           case when nullif(btrim(coalesce(p_guest_token, '')), '') is not null then 'g:' || public.tower_cup_guest_hash(btrim(p_guest_token)) end as me_g_key
      from public.tower_cups c where c.id = p_id
  ), best as (
    select p.player_key, p.trainer_name, p.joined_at, b.wins, b.reached_at, coalesce(u.used, 0) as used, l.battle_id as live_id
      from cup c
      join public.tower_cup_players p on p.cup_id = c.id
      left join lateral (select r.wins, r.reached_at from public.tower_cup_runs r
                          where r.cup_id = c.id and r.player_key = p.player_key
                          order by r.wins desc, r.reached_at limit 1) b on true
      left join lateral (select count(*)::integer as used from public.tower_cup_runs r where r.cup_id = c.id and r.player_key = p.player_key) u on true
      left join lateral (select s.battle_id from public.tower_cup_runs r
                           join public.streak_runs s on s.id = r.run_id and s.status = 'active'
                           join public.battles g on g.id = s.battle_id and g.status = 'active' and g.deadline_at > now()
                          where r.cup_id = c.id and r.player_key = p.player_key and now() < c.ends_at
                          limit 1) l on true
  )
  select case when not exists (select 1 from cup) then null else jsonb_build_object(
    'cup', (select jsonb_build_object('id', c.id, 'title', c.title, 'host_name', c.host_name, 'starts_at', c.starts_at, 'ends_at', c.ends_at,
                                      'room', c.room, 'run_limit', c.run_limit,
                                      'hosting', ((c.host_user is not null and c.host_user = c.me_uid)
                                        or (c.host_guest_hash is not null and c.me_g_hash is not null and c.host_guest_hash = c.me_g_hash)),
                                      'joined', exists (select 1 from public.tower_cup_players p where p.cup_id = c.id and (p.player_key = c.me_u_key or p.player_key = c.me_g_key)),
                                      'code', case when exists (select 1 from public.tower_cup_players p where p.cup_id = c.id and (p.player_key = c.me_u_key or p.player_key = c.me_g_key)) then c.code end,
                                      'players', (select count(*) from public.tower_cup_players p where p.cup_id = c.id))
              from cup c),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('place', x.place, 'trainer_name', x.trainer_name, 'wins', x.wins, 'live', x.live_id is not null,
                                                          'battle_id', x.live_id, 'reached_at', x.reached_at, 'runs', x.used, 'mine', x.mine) order by x.place)
                        from (select row_number() over (order by coalesce(b.wins, 0) desc, b.reached_at nulls last, b.joined_at)::integer as place,
                                     b.trainer_name, coalesce(b.wins, 0) as wins, b.live_id, b.reached_at, b.used,
                                     (b.player_key = (select c.me_u_key from cup c) or b.player_key = (select c.me_g_key from cup c)) as mine
                                from best b) x), '[]'::jsonb)
  ) end;
$$;
revoke all on function public.tower_cup_board(uuid, text) from public;
grant execute on function public.tower_cup_board(uuid, text) to anon, authenticated;

-- 10. 월드 토너먼트 서버 순위표 비로그인(닉네임 + 기기 게스트 토큰) 지원
create table if not exists public.world_tournament_runs (
  id uuid primary key default gen_random_uuid(),
  trainer_name text not null check (char_length(btrim(trainer_name)) between 1 and 24),
  total_turns integer not null check (total_turns >= 1 and total_turns <= 1000),
  team_species jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.world_tournament_runs add column if not exists auth_user_id uuid references auth.users (id) on delete set null;
alter table public.world_tournament_runs add column if not exists guest_token_hash text;
create index if not exists world_tournament_runs_board_idx on public.world_tournament_runs (trainer_name, total_turns asc, created_at asc);
create index if not exists world_tournament_runs_guest_idx on public.world_tournament_runs (guest_token_hash, created_at desc) where guest_token_hash is not null;
alter table public.world_tournament_runs enable row level security;
revoke all on table public.world_tournament_runs from public, anon, authenticated;

drop function if exists public.wt_record_champion(text, integer, jsonb);
create or replace function public.wt_record_champion(
  p_trainer_name text,
  p_total_turns integer,
  p_team_species jsonb default '[]'::jsonb,
  p_guest_token text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_token text := btrim(coalesce(p_guest_token, ''));
  v_hash text;
  v_name text := btrim(coalesce(p_trainer_name, ''));
  v_id uuid;
begin
  if char_length(v_name) < 1 or char_length(v_name) > 24 then
    raise exception using errcode = '22023', message = 'invalid trainer name';
  end if;
  if p_total_turns is null or p_total_turns < 1 or p_total_turns > 1000 then
    raise exception using errcode = '22023', message = 'invalid total turns';
  end if;
  if v_user is null then
    if char_length(v_token) < 16 then
      raise exception using errcode = '42501', message = '참가 정보를 확인하지 못했습니다. 다시 시도해 주세요.';
    end if;
    v_hash := public.tower_cup_guest_hash(v_token);
  end if;
  perform pg_advisory_xact_lock(hashtext('wt_record_champion'));
  if (select count(*) from public.world_tournament_runs r where r.created_at > now() - interval '1 day') >= 300 then
    raise exception using errcode = 'P0001', message = '오늘의 기록 한도를 넘었습니다.';
  end if;
  if (v_user is not null and (select count(*) from public.world_tournament_runs r where r.auth_user_id = v_user and r.created_at > now() - interval '1 day') >= 20)
     or (v_hash is not null and (select count(*) from public.world_tournament_runs r where r.guest_token_hash = v_hash and r.created_at > now() - interval '1 day') >= 20) then
    raise exception using errcode = 'P0001', message = '오늘의 기록 한도를 넘었습니다.';
  end if;
  insert into public.world_tournament_runs (trainer_name, total_turns, team_species, auth_user_id, guest_token_hash)
  values (v_name, p_total_turns, coalesce(p_team_species, '[]'::jsonb), v_user, v_hash)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.wt_record_champion(text, integer, jsonb, text) from public;
grant execute on function public.wt_record_champion(text, integer, jsonb, text) to anon, authenticated;

drop function if exists public.wt_board();
create or replace function public.wt_board(p_guest_token text default null)
returns table (
  trainer_name text,
  titles bigint,
  best_turns integer,
  updated_at timestamptz,
  mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select (select auth.uid()) as uid,
           case when nullif(btrim(coalesce(p_guest_token, '')), '') is not null
                then public.tower_cup_guest_hash(btrim(p_guest_token)) end as g_hash
  )
  select
    r.trainer_name,
    count(*)::bigint as titles,
    min(r.total_turns)::integer as best_turns,
    max(r.created_at) as updated_at,
    bool_or((r.auth_user_id is not null and r.auth_user_id = me.uid)
         or (r.guest_token_hash is not null and me.g_hash is not null and r.guest_token_hash = me.g_hash)) as mine
  from public.world_tournament_runs r, me
  group by r.trainer_name
  order by count(*) desc, min(r.total_turns) asc, max(r.created_at) asc
  limit 50;
$$;
revoke all on function public.wt_board(text) from public;
grant execute on function public.wt_board(text) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
