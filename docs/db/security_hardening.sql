-- 종합 보안 점검(2026-12-20) 후속 DB 보안 강화 마이그레이션.
-- Supabase SQL 편집기에서 통째로 실행한다. 여러 번 실행해도 안전하다(idempotent).

begin;

-- ============================================================================
-- 1. 신청 수정 PIN 선점 하이재킹 및 비공개 응답 유출 차단 (Critical)
--    기존 application_edit_gate는 PIN이 없는 신청 건에 대해 임의의 4자리 PIN으로
--    즉시 PIN을 생성해 주고 비공개 응답(form_private_answers)까지 반환했다.
--    이제 no_pin 상태에서는 절대 새 PIN을 만들지 않고 'no_pin'으로 실패(fail-closed)하며,
--    구글 계정과 연결된 신청 건은 본인 로그인(auth.uid()) 또는 운영진만 접근할 수 있다.
-- ============================================================================
create or replace function ypl_schema_validation.application_edit_gate(
  p_registration_id uuid,
  p_registration_name text,
  p_pin text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  r ypl_schema_validation.event_registrations%rowtype;
  v_account public.player_accounts%rowtype;
  v_status text;
  v_subject text := p_registration_id::text;
begin
  select * into r
    from ypl_schema_validation.event_registrations
   where id = p_registration_id
     and registration_name = btrim(coalesce(p_registration_name, ''))
     and registration_source = 'application'
   for update;
  if not found then
    raise exception using errcode = 'P0001', message = '이 이름으로 접수된 신청을 찾지 못했습니다.';
  end if;

  if not exists (
    select 1
      from ypl_schema_validation.events e
     where e.id = r.event_id
       and e.status = 'open'
       and e.record_applied_at is null
  ) or not exists (
    select 1
      from public.site_data s
     cross join lateral jsonb_array_elements(s.value -> 'announcements') as a(item)
     where s.key = 'ypl_data_v4'
       and a.item ->> 'id' = r.registration_data ->> 'announcementId'
       and a.item #>> '{form,enabled}' = 'true'
       and not ypl_schema_validation.application_closed(a.item -> 'form')
  ) then
    raise exception using errcode = 'P0001', message = '신청이 마감되어 수정할 수 없습니다.';
  end if;

  -- 구글 계정에 연결된 트레이너의 신청은 본인 계정 또는 운영진만 수정할 수 있다.
  select * into v_account
    from public.player_accounts a
   where a.status = 'approved'
     and (
       (r.player_id is not null and a.player_id = r.player_id)
       or a.name_key = lower(regexp_replace(btrim(r.registration_name), '\s', '', 'g'))
     )
   limit 1;

  if found then
    if auth.uid() = v_account.auth_user_id or ypl_schema_validation.is_ypl_admin() then
      return 'ok';
    end if;
    return 'account_required';
  end if;

  if ypl_schema_validation.is_ypl_admin() then
    return 'ok';
  end if;

  v_status := public.visitor_pin_check('submission', v_subject, p_pin);
  if v_status = 'no_pin' then
    -- Fail closed: 미설정 상태에서 임의 PIN으로 선점하지 못하게 차단한다.
    return 'no_pin';
  end if;
  return v_status;
end;
$$;
revoke all on function ypl_schema_validation.application_edit_gate(uuid, text, text) from public, anon, authenticated;

-- 신규 익명 신청 시 신청서와 제출 PIN을 한 트랜잭션에서 원자적으로 등록해 선점 공백을 없앤다.
create or replace function public.apply_event_with_pin(
  p_event_id uuid,
  p_player_id uuid,
  p_registration_name text,
  p_registration_data jsonb,
  p_pin text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_registration_name, ''));
  v_id uuid;
begin
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then
    raise exception using errcode = 'P0001', message = '제출 비밀번호는 숫자 4자리로 입력해 주세요.';
  end if;
  if v_name = '' or char_length(v_name) > 100 then
    raise exception using errcode = 'P0001', message = '참가자 이름을 확인해 주세요.';
  end if;
  if not exists (
    select 1
      from ypl_schema_validation.events e
     where e.id = p_event_id
       and e.status = 'open'
       and e.record_applied_at is null
  ) then
    raise exception using errcode = 'P0001', message = '현재 참가 신청을 받고 있는 대회가 아닙니다.';
  end if;
  if p_player_id is not null and not exists (
    select 1
      from ypl_schema_validation.players p
     where p.id = p_player_id
       and p.display_name = v_name
  ) then
    raise exception using errcode = 'P0001', message = '선수 정보가 일치하지 않습니다.';
  end if;

  insert into ypl_schema_validation.event_registrations (
    event_id, player_id, registration_name, registration_data,
    registration_source, registered_at, updated_at
  )
  values (
    p_event_id, p_player_id, v_name, coalesce(p_registration_data, '{}'::jsonb),
    'application', now(), now()
  )
  returning id into v_id;

  insert into public.visitor_pins (scope, subject, pin_hash)
  values ('submission', v_id::text, public.visitor_pin_hash(v_id::text, p_pin));

  return v_id;
end;
$$;
revoke all on function public.apply_event_with_pin(uuid, uuid, text, jsonb, text) from public;
grant execute on function public.apply_event_with_pin(uuid, uuid, text, jsonb, text) to anon, authenticated;

-- ============================================================================
-- 2. 운영진 행위 불변 감사 로그 (public.admin_audit_logs)
--    클라이언트는 INSERT/UPDATE/DELETE를 직접 호출할 수 없고,
--    운영진만 SELECT로 이력을 열람할 수 있다.
-- ============================================================================
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;
revoke all on table public.admin_audit_logs from public, anon, authenticated;
grant select on table public.admin_audit_logs to authenticated;

drop policy if exists admin_audit_logs_read on public.admin_audit_logs;
create policy admin_audit_logs_read on public.admin_audit_logs
  for select to authenticated
  using ((select ypl_schema_validation.is_ypl_admin()));

create or replace function public.log_admin_action(
  p_action text,
  p_target_type text default null,
  p_target_id text default null,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not ypl_schema_validation.is_ypl_admin() then
    raise exception using errcode = '42501', message = '운영진만 감사 로그를 기록할 수 있습니다.';
  end if;
  insert into public.admin_audit_logs (actor_id, actor_email, action, target_type, target_id, details)
  values (
    auth.uid(),
    auth.jwt() ->> 'email',
    left(coalesce(nullif(btrim(p_action), ''), 'unknown'), 80),
    left(p_target_type, 80),
    left(p_target_id, 160),
    coalesce(p_details, '{}'::jsonb)
  );
end;
$$;
revoke all on function public.log_admin_action(text, text, text, jsonb) from public, anon;
grant execute on function public.log_admin_action(text, text, text, jsonb) to authenticated;

-- 주요 운영진 RPC에 감사 로그 연동
create or replace function public.reset_submission_pin(p_registration_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not ypl_schema_validation.is_ypl_admin() then
    raise exception using errcode = '42501', message = '운영진만 초기화할 수 있습니다.';
  end if;
  delete from public.visitor_pins p
   where p.scope = 'submission' and p.subject = p_registration_id::text;
  perform public.log_admin_action('reset_submission_pin', 'event_registration', p_registration_id::text, '{}'::jsonb);
end;
$$;
revoke all on function public.reset_submission_pin(uuid) from public, anon, authenticated;
grant execute on function public.reset_submission_pin(uuid) to authenticated;

create or replace function public.decide_player_link(p_user uuid, p_approve boolean)
returns public.player_accounts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.player_accounts;
  v_player ypl_schema_validation.players;
begin
  if not ypl_schema_validation.is_ypl_admin() then
    raise exception '운영진만 결정할 수 있습니다.' using errcode = '42501';
  end if;
  select * into v_row from public.player_accounts where auth_user_id = p_user for update;
  if v_row.auth_user_id is null then
    raise exception '요청을 찾을 수 없습니다.';
  end if;
  if not p_approve then
    update public.player_accounts
       set status = 'rejected', decided_at = now()
     where auth_user_id = p_user
    returning * into v_row;
    perform public.log_admin_action('decide_player_link', 'player_account', p_user::text, jsonb_build_object('approved', false, 'name', v_row.requested_name));
    return v_row;
  end if;
  select * into v_player from ypl_schema_validation.players p
   where p.id = v_row.player_id
      or (v_row.player_id is null and lower(regexp_replace(p.display_name, '\s', '', 'g')) = v_row.name_key);
  if exists (
    select 1 from public.player_accounts a
     where a.status = 'approved' and a.auth_user_id <> p_user
       and (a.name_key = v_row.name_key or (v_player.id is not null and a.player_id = v_player.id))
  ) then
    raise exception '이 이름이나 기록은 이미 다른 계정과 연결되어 있습니다.';
  end if;
  update public.player_accounts
     set status = 'approved', decided_at = now(), player_id = v_player.id,
         requested_name = coalesce(v_player.display_name, requested_name)
   where auth_user_id = p_user
  returning * into v_row;
  perform public.log_admin_action('decide_player_link', 'player_account', p_user::text, jsonb_build_object('approved', true, 'name', v_row.requested_name, 'player_id', v_row.player_id));
  return v_row;
end;
$$;
revoke all on function public.decide_player_link(uuid, boolean) from public, anon;
grant execute on function public.decide_player_link(uuid, boolean) to authenticated;

-- ============================================================================
-- 3. 웹 푸시 구독 테이블 도배 방지 (총 행 수 및 분당 신규 등록 상한)
-- ============================================================================
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exists boolean;
begin
  perform pg_advisory_xact_lock(hashtext('push_sub_write'));
  select exists (select 1 from public.push_subscriptions s where s.endpoint = p_endpoint) into v_exists;
  if not v_exists then
    if (select count(*) from public.push_subscriptions) >= 5000 then
      raise exception using errcode = 'P0001', message = '알림 구독 저장 공간이 가득 찼습니다.';
    end if;
    if (select count(*) from public.push_subscriptions s where s.created_at > now() - interval '1 minute') >= 30 then
      raise exception using errcode = 'P0001', message = '요청이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.';
    end if;
  end if;
  insert into public.push_subscriptions (endpoint, p256dh, auth)
  values (p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;
revoke all on function public.save_push_subscription(text, text, text) from public;
grant execute on function public.save_push_subscription(text, text, text) to anon, authenticated;

-- ============================================================================
-- 4. CPU 배틀 학습용 최소 권한 읽기 RPC (service_role 대체용)
-- ============================================================================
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
  if coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     and not ypl_schema_validation.is_ypl_admin() then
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
