-- 2단계 스키마 (Postgres). 명세 4.1·4.2절. SQLite 스키마(DB/sqlite/schema.sql)와 같은 모양입니다.

create table public.ad_units (
  ad_unit_code text primary key,
  category     text not null,
  page         text not null,
  name         text not null,
  platform     text not null check (platform in ('Android', 'iOS')),
  ad_format    text not null check (ad_format in ('배너', '전면', '보상형', '네이티브', '앱 오프닝'))
);

create table public.stats_admanager (
  stat_date    date        not null,
  ad_unit_code text        not null references public.ad_units (ad_unit_code),
  ad_requests  bigint      not null,
  responses    bigint      not null,
  impressions  bigint      not null,
  revenue_usd  numeric(14,4) not null,
  source       text        not null default 'seed',
  loaded_at    timestamptz not null default now(),
  primary key (ad_unit_code, stat_date),
  check (ad_requests >= 0 and responses >= 0 and impressions >= 0 and revenue_usd >= 0),
  check (impressions <= responses and responses <= ad_requests)
);

create table public.stats_source_b (
  stat_date    date        not null,
  ad_unit_code text        not null references public.ad_units (ad_unit_code),
  ad_requests  bigint      not null,
  responses    bigint      not null,
  impressions  bigint      not null,
  revenue_usd  numeric(14,4) not null,
  source       text        not null default 'seed',
  loaded_at    timestamptz not null default now(),
  primary key (ad_unit_code, stat_date),
  check (ad_requests >= 0 and responses >= 0 and impressions >= 0 and revenue_usd >= 0),
  check (impressions <= responses and responses <= ad_requests)
);

create table public.stats_source_c (
  stat_date    date        not null,
  ad_unit_code text        not null references public.ad_units (ad_unit_code),
  ad_requests  bigint      not null,
  responses    bigint      not null,
  impressions  bigint      not null,
  revenue_usd  numeric(14,4) not null,
  source       text        not null default 'seed',
  loaded_at    timestamptz not null default now(),
  primary key (ad_unit_code, stat_date),
  check (ad_requests >= 0 and responses >= 0 and impressions >= 0 and revenue_usd >= 0),
  check (impressions <= responses and responses <= ad_requests)
);

-- 조회하는 사람의 권한(RLS)을 따르는 뷰
create view public.unit_daily_totals with (security_invoker = true) as
select ad_unit_code, stat_date,
       sum(revenue_usd) as revenue_usd,
       count(*)         as source_count,
       -- 소스별 '요청 > 0 이고 노출 = 0' 여부 (1 = 멈춤)
       max(case when source = 'admanager' and ad_requests > 0 and impressions = 0 then 1 else 0 end) as admanager_stopped,
       max(case when source = 'source_b'  and ad_requests > 0 and impressions = 0 then 1 else 0 end) as source_b_stopped,
       max(case when source = 'source_c'  and ad_requests > 0 and impressions = 0 then 1 else 0 end) as source_c_stopped
from (
  select 'admanager' as source, ad_unit_code, stat_date, ad_requests, impressions, revenue_usd from public.stats_admanager
  union all
  select 'source_b',            ad_unit_code, stat_date, ad_requests, impressions, revenue_usd from public.stats_source_b
  union all
  select 'source_c',            ad_unit_code, stat_date, ad_requests, impressions, revenue_usd from public.stats_source_c
) s
group by ad_unit_code, stat_date;
