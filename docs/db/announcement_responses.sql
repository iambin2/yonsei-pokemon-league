-- 비대회 공지 설문 응답(announcements[].form.responses)을 site_data.ypl_data_v4 단일 JSONB 행에서 분리 (2026-12-19).
-- 1. public.announcement_form_responses 테이블을 생성하고 RLS를 설정한다(공개 읽기, 관리자 수정/삭제, 제출은 submit_announcement_response RPC 전용).
-- 2. public.submit_announcement_response(p_announcement_id, p_answers)가 site_data를 512KB까지 키우는 대신 이 테이블에 직접 insert한다.
-- 3. 기존 site_data.ypl_data_v4 안에 들어 있던 응답을 한 번 이관한다(on conflict do nothing).
-- 한 번 실행하면 되고, 다시 실행해도 안전하다.

create table if not exists public.announcement_form_responses (
  id text primary key,
  announcement_id text not null,
  created_at timestamptz not null default now(),
  answers jsonb not null
);

create index if not exists announcement_form_responses_ann_idx
  on public.announcement_form_responses (announcement_id, created_at);

alter table public.announcement_form_responses enable row level security;
revoke all on table public.announcement_form_responses from public, anon, authenticated;
grant select on table public.announcement_form_responses to anon, authenticated;
grant delete, update on table public.announcement_form_responses to authenticated;

drop policy if exists announcement_form_responses_read on public.announcement_form_responses;
create policy announcement_form_responses_read
  on public.announcement_form_responses
  for select to anon, authenticated
  using (true);

drop policy if exists announcement_form_responses_admin on public.announcement_form_responses;
create policy announcement_form_responses_admin
  on public.announcement_form_responses
  for all to authenticated
  using ((select ypl_schema_validation.is_ypl_admin()))
  with check ((select ypl_schema_validation.is_ypl_admin()));

-- 기존 site_data.ypl_data_v4 응답 백필(멱등)
insert into public.announcement_form_responses (id, announcement_id, created_at, answers)
select
  coalesce(nullif(r.item ->> 'id', ''), gen_random_uuid()::text) as id,
  a.item ->> 'id' as announcement_id,
  coalesce(nullif(r.item ->> 'createdAt', '')::timestamptz, now()) as created_at,
  coalesce(r.item -> 'answers', '{}'::jsonb) as answers
from public.site_data s,
  jsonb_array_elements(coalesce(s.value -> 'announcements', '[]'::jsonb)) as a(item),
  jsonb_array_elements(coalesce(a.item #> '{form,responses}', '[]'::jsonb)) as r(item)
where s.key = 'ypl_data_v4'
  and nullif(a.item ->> 'id', '') is not null
  and a.item #>> '{form,eventId}' is null
on conflict (id) do nothing;

-- submit_announcement_response 교체: site_data 행을 덮어쓰지 않고 announcement_form_responses에 저장
create or replace function public.submit_announcement_response(p_announcement_id text, p_answers jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id text := gen_random_uuid()::text;
  v_exists boolean := false;
begin
  if jsonb_typeof(p_answers) is distinct from 'object' or octet_length(p_answers::text) > 8192 then
    raise exception using errcode = 'P0001', message = '응답이 너무 길어 저장할 수 없습니다.';
  end if;

  select exists (
    select 1
      from public.site_data s,
           jsonb_array_elements(coalesce(s.value -> 'announcements', '[]'::jsonb)) as a(item)
     where s.key = 'ypl_data_v4'
       and a.item ->> 'id' = p_announcement_id
       and a.item #>> '{form,enabled}' = 'true'
       and a.item #>> '{form,eventId}' is null
  ) into v_exists;

  if not v_exists then
    raise exception using errcode = 'P0001', message = '지금은 이 신청서에 응답할 수 없습니다.';
  end if;

  if (select count(*) from public.announcement_form_responses r where r.announcement_id = p_announcement_id) >= 2000 then
    raise exception using errcode = 'P0001', message = '응답이 가득 차서 더 이상 받을 수 없습니다.';
  end if;

  insert into public.announcement_form_responses (id, announcement_id, created_at, answers)
  values (v_id, p_announcement_id, now(), p_answers);
end;
$$;

revoke all on function public.submit_announcement_response(text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_announcement_response(text, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
