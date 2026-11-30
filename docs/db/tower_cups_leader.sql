-- 등반전 목록에 선두(마감 뒤에는 우승자)의 이름과 연승을 더한다 (2026-11-30). tower_cups_host_and_code.sql 뒤에 실행한다.
-- 목록의 한 줄이 "누가 몇 연승으로 앞서는가"를 말하게 한다. 순위는 tower_cup_board와 같다(최고 연승, 먼저 닿은 순).
-- 반환 열이 바뀌므로 함수를 지우고 다시 만든다. 이 SQL이 실행되기 전의 클라이언트는 두 열이 없으면 줄을 그리지 않는다.

begin;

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
    select case when (select auth.uid()) is not null then 'u:' || (select auth.uid()) end as u_key,
           case when nullif(btrim(coalesce(p_guest_token, '')), '') is not null then 'g:' || public.tower_cup_guest_hash(btrim(p_guest_token)) end as g_key
  )
  select c.id, c.title, c.host_name, c.starts_at, c.ends_at, c.room, c.run_limit,
         (select count(*)::integer from public.tower_cup_players p where p.cup_id = c.id),
         exists (select 1 from public.tower_cup_players p, me where p.cup_id = c.id and (p.player_key = me.u_key or p.player_key = me.g_key)),
         c.host_user is not distinct from (select auth.uid()),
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

commit;

notify pgrst, 'reload schema';
