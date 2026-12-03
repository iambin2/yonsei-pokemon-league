-- 구 GitHub Pages 도메인(iambin2.github.io) 푸시 구독 정리 및 origin 기록 (2026-12-03).
-- league.pokeyonsei.com 이전(2026-11-04 23:47 KST) 전에 만들어진 구독이 남아 새 도메인 구독과 함께 알림이 두 번 오는 문제를 막는다.
-- announcement_push.sql, push_kinds.sql 다음에 실행한다. 여러 번 실행해도 안전하다.

begin;

alter table public.push_subscriptions add column if not exists origin text;

-- 커스텀 도메인 이전(2026-11-04 23:47 KST) 이전의 구 구독과 *.github.io origin 구독을 지운다.
delete from public.push_subscriptions
 where origin ~ '^https?://[^/]*\.github\.io$'
    or (origin is null and created_at < '2026-11-04 23:45:00+09'::timestamptz);

alter table public.push_subscriptions drop constraint if exists push_subscriptions_origin;
alter table public.push_subscriptions add constraint push_subscriptions_origin
  check (origin is null or (length(origin) <= 255 and origin !~ '^https?://[^/]*\.github\.io$'));

-- 3인자 구 서명을 지우고 p_origin 기본값(null)이 있는 4인자로 교체한다(구 클라이언트 호환 유지).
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
  if not exists (select 1 from public.push_subscriptions s where s.endpoint = p_endpoint)
     and (select count(*) from public.push_subscriptions) >= 1000 then
    raise exception using errcode = 'P0001', message = '알림 구독자가 가득 찼습니다.';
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

commit;

notify pgrst, 'reload schema';
