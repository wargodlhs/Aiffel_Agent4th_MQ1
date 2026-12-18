-- 2단계 접근 제어: 열람 허용 목록 + RLS. 명세 4.4절.
-- 내 계정 등록 SQL은 이메일이 들어가므로 이 저장소에 두지 않습니다.

-- 볼 수 있는 계정 목록. MVP에는 내 계정 한 줄. 플랜 B 공유 때 줄을 더함
create table public.app_viewers (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 지금 로그인한 사람이 허용 목록에 있는가
create function public.is_viewer() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.app_viewers where user_id = (select auth.uid())) $$;

revoke execute on function public.is_viewer() from public, anon;
grant  execute on function public.is_viewer() to authenticated;

-- 모든 테이블 RLS 켬
alter table public.ad_units        enable row level security;
alter table public.stats_admanager enable row level security;
alter table public.stats_source_b  enable row level security;
alter table public.stats_source_c  enable row level security;
alter table public.app_viewers     enable row level security;

-- select만, 허용 목록 계정만 (insert·update·delete 정책이 없으므로 API로는 못 바꿈)
create policy ad_units_select_viewers        on public.ad_units        for select to authenticated using ((select public.is_viewer()));
create policy stats_admanager_select_viewers on public.stats_admanager for select to authenticated using ((select public.is_viewer()));
create policy stats_source_b_select_viewers  on public.stats_source_b  for select to authenticated using ((select public.is_viewer()));
create policy stats_source_c_select_viewers  on public.stats_source_c  for select to authenticated using ((select public.is_viewer()));
-- app_viewers에는 정책을 두지 않음: API로 아무도 읽고 쓰지 못함

-- 권한: anon은 전부 회수, authenticated는 select만
revoke all on public.ad_units, public.stats_admanager, public.stats_source_b, public.stats_source_c,
              public.unit_daily_totals, public.app_viewers from anon, authenticated;
grant select on public.ad_units, public.stats_admanager, public.stats_source_b, public.stats_source_c,
                public.unit_daily_totals to authenticated;
