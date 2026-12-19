-- 무인 자동 운영을 위한 DB 자가 정리(Housekeeping) 및 상태 계측(Telemetry) (2026-12-19).
-- 1. battle_housekeeping() 확장: 180일 지난 끝난 친선전(friendly)의 대용량 텍스트 로그(log, spectator_log)를 비우고(input_log는 리플레이용 유지), 공식전은 보존한다.
-- 2. cpu_battles_housekeeping(p_keep) & cpu_battle_record() FIFO: 20,000행 상한 도달 시 영구 정지 대신 오래된 100행을 비우고 새 기록을 받는다.
-- 3. audit_housekeeping(p_days): ypl_audit.change_log의 오래된 감사 로그(기본 365일 초과)를 정리한다.
-- 4. system_health(): DB 용량, site_data 크기, cpu_battles 행 수, 24시간 내 클라이언트 오류 및 pg_cron 실패 건수를 반환한다(service_role 전용).
-- 5. pg_cron / pg_net 확장 존재 시 자동 스케줄 등록 및 push-sweep 내부 시크릿 헤더 지원(PGlite에서도 안전하게 건너뜀).
-- 한 번 실행하면 되고, 다시 실행해도 안전하다.

-- ===== 1. 배틀 정리 확장 =====
create or replace function public.battle_housekeeping()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_waiting integer;
  v_stalled integer;
  v_states integer;
  v_trimmed integer;
begin
  delete from public.battles b
   where b.kind = 'friendly' and b.status = 'waiting' and b.created_at < now() - interval '1 day';
  get diagnostics v_waiting = row_count;

  delete from public.battles b
   where b.kind = 'friendly' and b.status = 'active' and b.updated_at < now() - interval '2 days';
  get diagnostics v_stalled = row_count;

  update public.battle_secrets s
     set state = null, pending = '{}'::jsonb
    from public.battles b
   where b.id = s.battle_id
     and b.kind in ('friendly', 'official')
     and b.status = 'ended'
     and s.state is not null;
  get diagnostics v_states = row_count;

  update public.battles b
     set log = null, spectator_log = null
   where b.kind = 'friendly'
     and b.status = 'ended'
     and coalesce(b.ended_at, b.updated_at) < now() - interval '180 days'
     and (b.log is not null or b.spectator_log is not null);
  get diagnostics v_trimmed = row_count;

  return jsonb_build_object(
    'waiting_deleted', v_waiting,
    'stalled_deleted', v_stalled,
    'states_cleared', v_states,
    'friendly_logs_trimmed', v_trimmed
  );
end;
$$;
revoke all on function public.battle_housekeeping() from public, anon, authenticated;
grant execute on function public.battle_housekeeping() to service_role;

-- ===== 2. CPU 배틀 FIFO 슬라이딩 윈도우 =====
create or replace function public.cpu_battles_housekeeping(p_keep integer default 15000)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_keep integer := greatest(coalesce(p_keep, 15000), 0);
  v_deleted integer := 0;
begin
  with stale as (
    select c.id
      from public.cpu_battles c
     order by c.created_at desc, c.id desc
     offset v_keep
  )
  delete from public.cpu_battles c
   using stale s
   where c.id = s.id;
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;
revoke all on function public.cpu_battles_housekeeping(integer) from public, anon, authenticated;
grant execute on function public.cpu_battles_housekeeping(integer) to service_role;

create or replace function public.cpu_battle_record(
  p_id text, p_format_id text, p_engine text, p_winner text, p_ended_by text, p_turns integer, p_input_log text, p_level text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('cpu_battle_record'));
  if exists (select 1 from public.cpu_battles c where c.id = p_id) then return true; end if;
  if (select count(*) from public.cpu_battles c where c.created_at > now() - interval '1 minute') >= 30 then return false; end if;
  if (select count(*) from public.cpu_battles) >= 20000 then
    with oldest as (
      select c.id
        from public.cpu_battles c
       order by c.created_at asc, c.id asc
       limit 100
    )
    delete from public.cpu_battles c
     using oldest o
     where c.id = o.id;
  end if;
  insert into public.cpu_battles (id, format_id, engine, winner, ended_by, turns, input_log, level)
  values (p_id, p_format_id, p_engine, p_winner, p_ended_by, p_turns, p_input_log, nullif(p_level, ''));
  return true;
end;
$$;
revoke all on function public.cpu_battle_record(text, text, text, text, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.cpu_battle_record(text, text, text, text, text, integer, text, text) to service_role;

-- ===== 3. 감사 로그 TTL 정리 =====
create or replace function public.audit_housekeeping(p_days integer default 365)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_days integer := greatest(coalesce(p_days, 365), 30);
  v_deleted integer := 0;
begin
  if to_regclass('ypl_audit.change_log') is null then
    return 0;
  end if;
  execute format(
    'delete from ypl_audit.change_log where at < now() - make_interval(days => %s)',
    v_days
  );
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;
revoke all on function public.audit_housekeeping(integer) from public, anon, authenticated;
grant execute on function public.audit_housekeeping(integer) to service_role;

-- ===== 4. 시스템 상태 계측 =====
create or replace function public.system_health()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_db_bytes bigint := pg_catalog.pg_database_size(pg_catalog.current_database());
  v_site_data_bytes bigint := 0;
  v_cpu_count bigint := 0;
  v_errors_24h bigint := 0;
  v_cron_failures_24h bigint := 0;
begin
  if to_regclass('public.site_data') is not null then
    select coalesce(octet_length(s.value::text), 0)
      into v_site_data_bytes
      from public.site_data s
     where s.key = 'ypl_data_v4';
    v_site_data_bytes := coalesce(v_site_data_bytes, 0);
  end if;

  if to_regclass('public.cpu_battles') is not null then
    select count(*) into v_cpu_count from public.cpu_battles;
  end if;

  if to_regclass('public.client_errors') is not null then
    select count(*)
      into v_errors_24h
      from public.client_errors c
     where c.created_at > now() - interval '24 hours';
  end if;

  if to_regclass('cron.job_run_details') is not null then
    execute $q$
      select count(*)
        from cron.job_run_details d
       where d.status = 'failed'
         and d.start_time > now() - interval '24 hours'
    $q$ into v_cron_failures_24h;
  end if;

  return jsonb_build_object(
    'db_bytes', v_db_bytes,
    'site_data_bytes', v_site_data_bytes,
    'cpu_battles_count', v_cpu_count,
    'client_errors_24h', v_errors_24h,
    'cron_failures_24h', coalesce(v_cron_failures_24h, 0),
    'checked_at', now()
  );
end;
$$;
revoke all on function public.system_health() from public, anon, authenticated;
grant execute on function public.system_health() to service_role;

-- ===== 5. pg_cron 스케줄 및 push-sweep 내부 시크릿 지원 =====
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'cpu-battles-housekeeping';
    perform cron.schedule('cpu-battles-housekeeping', '20 19 * * *', 'select public.cpu_battles_housekeeping(15000)');

    perform cron.unschedule(jobid) from cron.job where jobname = 'audit-housekeeping';
    perform cron.schedule('audit-housekeeping', '30 19 * * 0', 'select public.audit_housekeeping(365)');

    if exists (select 1 from pg_extension where extname = 'pg_net') then
      perform cron.unschedule(jobid) from cron.job where jobname = 'push-sweep';
      perform cron.schedule('push-sweep', '* * * * *', $job$
        select net.http_post(
          url := 'https://rqffrogcverfjqzjasax.supabase.co/functions/v1/notify-announcement',
          headers := jsonb_strip_nulls(jsonb_build_object(
            'apikey', 'sb_publishable_HDboN3v8Jl5CiS3yq1GxhQ_lLatSneH',
            'Content-Type', 'application/json',
            'X-YPL-Internal-Secret', case
              when to_regclass('vault.decrypted_secrets') is not null then (
                select decrypted_secret from vault.decrypted_secrets where name = 'ypl_internal_secret' limit 1
              )
              else null
            end
          )),
          body := '{"sweep": true}'::jsonb,
          timeout_milliseconds := 30000)
        where extract(minute from now())::int % 15 = 0
           or exists (select 1 from public.push_outbox where taken_at is null and created_at > now() - interval '2 minutes')
           or exists (select 1 from public.community_items where parent_id is null and not secret and created_at > now() - interval '2 minutes')
      $job$);
    end if;
  end if;
end $$;

notify pgrst, 'reload schema';
