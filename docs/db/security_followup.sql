-- security_hardening.sql(2026-12-20)의 후속 (2026-12-24 전체 점검). push_origin.sql과 security_hardening.sql 다음에 실행한다.
-- Supabase SQL 편집기에서 통째로 실행한다. 여러 번 실행해도 안전하다. 화면 배포와 순서는 상관없다.

begin;

-- 1. 알림 구독 저장. security_hardening.sql이 push_origin.sql(12-03)에서 지운 3인자 함수를 되살려 같은 이름이 둘이 되었고,
--    새로 넣은 분당 상한은 화면이 부르지 않는 그 함수에만 있었다. 3인자를 다시 지우고 상한을 화면이 부르는 4인자에 넣는다.
--    총 1000개는 notify-announcement가 한 번에 읽는 한도다(application_close.sql).
drop function if exists public.save_push_subscription(text, text, text);
create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_origin text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_origin text := nullif(btrim(coalesce(p_origin, '')), '');
begin
  if v_origin is not null and v_origin ~ '^https?://[^/]*\.github\.io$' then
    delete from public.push_subscriptions where endpoint = p_endpoint;
    return;
  end if;
  if not exists (select 1 from public.push_subscriptions s where s.endpoint = p_endpoint) then
    -- 동시에 들어온 구독이 서로의 개수를 못 보고 함께 지나가지 않게 차례로 센다
    perform pg_advisory_xact_lock(hashtext('push_sub_write'));
    if (select count(*) from public.push_subscriptions) >= 1000 then
      raise exception using errcode = 'P0001', message = '알림 구독자가 가득 찼습니다.';
    end if;
    if (select count(*) from public.push_subscriptions s where s.created_at > now() - interval '1 minute') >= 30 then
      raise exception using errcode = 'P0001', message = '요청이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.';
    end if;
  end if;
  insert into public.push_subscriptions (endpoint, p256dh, auth, auth_user_id, origin)
  values (p_endpoint, p_p256dh, p_auth, auth.uid(), v_origin)
  on conflict (endpoint) do update set
    p256dh = excluded.p256dh,
    auth = excluded.auth,
    auth_user_id = excluded.auth_user_id,
    origin = coalesce(excluded.origin, public.push_subscriptions.origin);
end;
$$;
revoke all on function public.save_push_subscription(text, text, text, text) from public;
grant execute on function public.save_push_subscription(text, text, text, text) to anon, authenticated;

-- 2. 진행 중인 배틀 목록(battleWatch.js). 인덱스가 없어 배틀 전체를 훑었고(3060행에 590ms), 몰릴 때 시간 초과로 실패했다.
create index if not exists battles_active_idx on public.battles (updated_at desc) where status = 'active';

-- 3. CPU 배틀 학습용 읽기. 예전 이름의 설정(request.jwt.claim.role)을 보아 service_role도 거절했다.
create or replace function public.read_cpu_battles_batch(p_offset integer default 0, p_limit integer default 1000)
returns table (format_id text, input_log text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 1000), 1000));
  v_offset integer := greatest(0, coalesce(p_offset, 0));
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' and not ypl_schema_validation.is_ypl_admin() then
    raise exception using errcode = '42501', message = '권한이 없습니다.';
  end if;
  return query
  select c.format_id, c.input_log
    from public.cpu_battles c
   order by c.created_at asc
   limit v_limit offset v_offset;
end;
$$;
revoke all on function public.read_cpu_battles_batch(integer, integer) from public, anon;
grant execute on function public.read_cpu_battles_batch(integer, integer) to authenticated, service_role;

commit;

notify pgrst, 'reload schema';
