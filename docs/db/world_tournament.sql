-- 월드 토너먼트 우승 기록 및 순위표 RPC (2026-12-08). 다시 실행해도 안전하다.

begin;

create table if not exists public.world_tournament_runs (
  id uuid primary key default gen_random_uuid(),
  trainer_name text not null check (char_length(btrim(trainer_name)) between 1 and 24),
  total_turns integer not null check (total_turns >= 1 and total_turns <= 1000),
  team_species jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists world_tournament_runs_board_idx
  on public.world_tournament_runs (trainer_name, total_turns asc, created_at asc);

alter table public.world_tournament_runs enable row level security;
revoke all on table public.world_tournament_runs from public, anon, authenticated;

create or replace function public.wt_record_champion(
  p_trainer_name text,
  p_total_turns integer,
  p_team_species jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text := btrim(coalesce(p_trainer_name, ''));
  v_id uuid;
begin
  if char_length(v_name) < 1 or char_length(v_name) > 24 then
    raise exception 'invalid trainer name';
  end if;
  if p_total_turns is null or p_total_turns < 1 or p_total_turns > 1000 then
    raise exception 'invalid total turns';
  end if;
  insert into public.world_tournament_runs (trainer_name, total_turns, team_species)
  values (v_name, p_total_turns, coalesce(p_team_species, '[]'::jsonb))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.wt_board()
returns table (
  trainer_name text,
  titles bigint,
  best_turns integer,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    r.trainer_name,
    count(*)::bigint as titles,
    min(r.total_turns)::integer as best_turns,
    max(r.created_at) as updated_at
  from public.world_tournament_runs r
  group by r.trainer_name
  order by count(*) desc, min(r.total_turns) asc, max(r.created_at) asc
  limit 50;
$$;

revoke all on function public.wt_record_champion(text, integer, jsonb) from public, anon;
grant execute on function public.wt_record_champion(text, integer, jsonb) to authenticated;

revoke all on function public.wt_board() from public;
grant execute on function public.wt_board() to anon, authenticated;

commit;
