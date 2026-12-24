-- 한 번만 필요한 파일입니다. 여러 번 실행해도 값은 한 번만 바뀝니다.
-- 6회 챔피언스 시리즈 준우승(이상준)의 40점과 준우승 1회를 YPL 누적 랭킹에 더한다 (2026-12-24, 소유자: 누락은 의도한 것이 아님).
--
-- 근거: YPL 시즌 1(25회 파이컵)부터의 결과(results)로 다시 계산하면 누적 29명 중 이상준만 다르다. 저장 120점, 우승 1, 준우승 1, 4강 1.
-- 계산 160점, 우승 1, 준우승 2, 4강 1. 같은 대회의 우승(김현민 60)과 4강(정두호, 이준영 20)은 이미 들어 있다.
-- 챔피언스 시리즈의 점수는 누적에만 들어가므로 시즌 2의 점수(120)는 그대로 둔다.
--
-- 안전: 지금 값이 정확히 120, 1, 1, 1일 때만 바꾼다. 이미 바뀌었으면 아무것도 하지 않고, 그 밖의 값이면 멈춘다. 변경은 ypl_audit에 남는다.

begin;
do $$
declare
  target ypl_schema_validation.ranking_baselines%rowtype;
begin
  select b.* into strict target
    from ypl_schema_validation.ranking_baselines b
    join ypl_schema_validation.players p on p.id = b.player_id
   where p.display_name = '이상준' and b.scope = 'series' and b.series = 'ypl'
     for update of b;

  if (target.points, target.wins, target.runner_ups, target.top4s) = (160, 1, 2, 1) then
    raise notice '이미 더해져 있습니다.';
  elsif (target.points, target.wins, target.runner_ups, target.top4s) = (120, 1, 1, 1) then
    update ypl_schema_validation.ranking_baselines
       set points = 160, runner_ups = 2,
           note = concat_ws('; ', note, '2026-12-24: 6회 챔피언스 시리즈 준우승 40점과 준우승 1회 추가')
     where id = target.id;
  else
    raise exception '예상한 값이 아닙니다: %점, 우승 %, 준우승 %, 4강 %', target.points, target.wins, target.runner_ups, target.top4s;
  end if;
end $$;
commit;

-- 확인: 160, 1, 2, 1
select p.display_name, b.points, b.wins, b.runner_ups, b.top4s
  from ypl_schema_validation.ranking_baselines b
  join ypl_schema_validation.players p on p.id = b.player_id
 where p.display_name = '이상준' and b.scope = 'series' and b.series = 'ypl';
