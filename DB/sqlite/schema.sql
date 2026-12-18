-- 1단계 스키마 (SQLite). 명세 4.1·4.2절. 연결마다 PRAGMA foreign_keys = ON 필요.
-- 모든 값은 가상입니다.

create table ad_units (
  ad_unit_code text primary key,
  category     text not null,
  page         text not null,
  name         text not null,
  platform     text not null check (platform in ('Android', 'iOS')),
  ad_format    text not null check (ad_format in ('배너', '전면', '보상형', '네이티브', '앱 오프닝'))
);

create table stats_admanager (
  stat_date    text    not null,
  ad_unit_code text    not null references ad_units (ad_unit_code),
  ad_requests  integer not null,
  responses    integer not null,
  impressions  integer not null,
  revenue_usd  real    not null,
  source       text    not null default 'seed',
  loaded_at    text    not null default (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  primary key (ad_unit_code, stat_date),
  check (ad_requests >= 0 and responses >= 0 and impressions >= 0 and revenue_usd >= 0),
  check (impressions <= responses and responses <= ad_requests)
);

create table stats_source_b (
  stat_date    text    not null,
  ad_unit_code text    not null references ad_units (ad_unit_code),
  ad_requests  integer not null,
  responses    integer not null,
  impressions  integer not null,
  revenue_usd  real    not null,
  source       text    not null default 'seed',
  loaded_at    text    not null default (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  primary key (ad_unit_code, stat_date),
  check (ad_requests >= 0 and responses >= 0 and impressions >= 0 and revenue_usd >= 0),
  check (impressions <= responses and responses <= ad_requests)
);

create table stats_source_c (
  stat_date    text    not null,
  ad_unit_code text    not null references ad_units (ad_unit_code),
  ad_requests  integer not null,
  responses    integer not null,
  impressions  integer not null,
  revenue_usd  real    not null,
  source       text    not null default 'seed',
  loaded_at    text    not null default (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  primary key (ad_unit_code, stat_date),
  check (ad_requests >= 0 and responses >= 0 and impressions >= 0 and revenue_usd >= 0),
  check (impressions <= responses and responses <= ad_requests)
);

create view unit_daily_totals as
select ad_unit_code, stat_date,
       sum(revenue_usd) as revenue_usd,
       count(*)         as source_count,
       -- 소스별 '요청 > 0 이고 노출 = 0' 여부 (1 = 멈춤)
       max(case when source = 'admanager' and ad_requests > 0 and impressions = 0 then 1 else 0 end) as admanager_stopped,
       max(case when source = 'source_b'  and ad_requests > 0 and impressions = 0 then 1 else 0 end) as source_b_stopped,
       max(case when source = 'source_c'  and ad_requests > 0 and impressions = 0 then 1 else 0 end) as source_c_stopped
from (
  select 'admanager' as source, ad_unit_code, stat_date, ad_requests, impressions, revenue_usd from stats_admanager
  union all
  select 'source_b',            ad_unit_code, stat_date, ad_requests, impressions, revenue_usd from stats_source_b
  union all
  select 'source_c',            ad_unit_code, stat_date, ad_requests, impressions, revenue_usd from stats_source_c
) s
group by ad_unit_code, stat_date;
