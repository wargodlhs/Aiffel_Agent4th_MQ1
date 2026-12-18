# 2_TECH_SPEC: 앱 광고 지면 상태 점검판

이 문서는 `1_PRD.md`에서 정한 MVP를 **어떻게** 만드는지 정합니다. 무엇을, 어디까지 만드는지는 PRD를 따르며, 이 문서와 PRD가 어긋나면 PRD가 우선입니다. 작업 단위와 순서는 `3_WORK_UNITS.md`에서 정합니다.

**용어:** PRD 4절 용어 표를 따릅니다. **애드유닛** = 앱의 광고 지면 하나(표의 한 열). **소스** = 애드유닛의 숫자를 따로 보여 주는 곳(Ad Manager, 소스 B, 소스 C). **비더** = Ad Manager 안에서 AdX와 함께 입찰하는 추가 입찰자이며, 그 성과는 Ad Manager 소스 값에 들어 있습니다.

## 1. 전체 구성

### 1.1 두 단계

| 단계 | 화면 `front/` · 서버 `back/` | 데이터 `DB/` | 로그인 | 목적 |
|---|---|---|---|---|
| 1단계: 내 컴퓨터 | 내 PC의 Node 서버 하나 (`http://localhost:3000`) | 내 PC의 **SQLite** 파일 | Supabase 클라우드 Auth | 기능 확인: 합계·판정·표·주간 평균, 로그인 흐름 |
| 2단계: 클라우드 | **Render Web Service 하나** | **Supabase 클라우드 Postgres** | Supabase 클라우드 Auth (같은 프로젝트) | 접근 제어(RLS) 완성, 배포 주소에서 PRD 6·7절 전부 확인 |

- **Docker를 쓰지 않습니다.** 내 PC 메모리(가용 16GB)를 아끼기 위해, 1단계 데이터는 설치가 필요 없는 SQLite로 하고 Postgres 스키마·RLS는 2단계에서 만듭니다. 그때 DB 쪽을 고쳐 쓰는 것은 감수합니다.
- 로그인은 1단계부터 Supabase 클라우드 Auth를 씁니다(무료 프로젝트, 설치 없음). 로그인 코드를 한 번만 쓰고, 2단계에서는 같은 프로젝트에 DB만 채웁니다.
- 화면과 서버는 **Render 서비스 하나**로 묶습니다. Express 서버가 `front/` 파일과 API를 같은 주소에서 제공하므로 CORS·주소 맞추기가 필요 없습니다. 폴더는 교안대로 `front/`, `back/`, `DB/`로 나눕니다.

### 1.2 요청 흐름

```
[브라우저]
   │ ① 페이지 열기 (index.html, app.js, style.css)
   ▼
[back/ Express 서버] ── front/ 파일 제공 + /api/*
   ▲  │
   │  │ ④ 데이터 조회
   │  ├──────────▶ 1단계: SQLite 파일 (DB/local/dev.sqlite)
   │  └──────────▶ 2단계: Supabase Postgres (사용자 토큰으로 조회 → RLS 적용)
   │
   │ ③ GET /api/board  (Authorization: Bearer 접근 토큰)
   │
[브라우저] ── ② 로그인 ──▶ [Supabase 클라우드 Auth] ── 접근 토큰(JWT)
```

- 화면은 DB를 직접 조회하지 않습니다. Supabase 연결은 **로그인에만** 쓰고, 데이터는 모두 서버(`/api/board`)를 거칩니다.
- 합계(애드유닛·일자별 더하기)는 DB 뷰가, 판정('주의'·'중단 의심')과 주간 평균은 서버가 계산합니다. 화면은 받은 결과를 그리기만 합니다.
- 서버의 데이터 조회 코드는 `back/src/data/` 한곳에 모으고, 환경 변수 `DATA_SOURCE`(`sqlite` | `supabase`)로 구현을 고릅니다. 2단계에서 바뀌는 코드는 이 폴더와 `DB/`뿐입니다. 판정·화면은 그대로입니다.

## 2. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 화면 | HTML + 순수 JavaScript + CSS, 빌드 없음 | 로그인 폼과 표 한 장뿐이라 React·빌드 도구가 필요 없음 |
| 화면 로그인 | `@supabase/supabase-js` 브라우저용 파일 | 서버가 자기 `node_modules`에 있는 파일을 `/vendor/supabase.js`로 제공(외부 CDN 안 씀) |
| 서버 | Node.js + Express, JavaScript (ESM) | `front/` 정적 파일 + API 하나 + 판정 로직 |
| 1단계 데이터 | SQLite, Node 내장 `node:sqlite` | 설치·추가 패키지 없음. 파일 하나라 지우고 다시 만들기 쉬움 |
| 2단계 데이터 | Supabase Postgres, `@supabase/supabase-js` (공개 키 + 사용자 토큰) | RLS가 그대로 적용됨 |
| 로그인 | Supabase Auth (클라우드) | 직접 만들지 않음 |
| 테스트 | Node 내장 `node --test` | 판정 로직 단위 테스트. 추가 설치 없음 |
| 클라우드 작업 도구 | Supabase MCP, Render MCP (`.mcp.json`) | 되도록 MCP, 불가능한 작업만 Supabase CLI(`node_modules/supabase`)·대시보드 |

## 3. 폴더 구조

```
ad-slot-status/
├─ docs/                          계획 문서
├─ front/                         화면 (빌드 없음, 서버가 그대로 제공)
│  ├─ index.html                  로그인 영역 + 표 영역 (로그인 여부로 전환)
│  ├─ app.js                      로그인, /api/board 호출, 표 그리기, 정렬
│  └─ style.css
├─ back/                          서버 (Express)
│  ├─ src/
│  │  ├─ server.js                정적 파일, /api 라우트, /vendor/supabase.js
│  │  ├─ auth.js                  토큰 확인 미들웨어 (Supabase Auth)
│  │  ├─ board.js                 /api/board: 조회 → 판정 → 응답 조립
│  │  ├─ judge.js                 판정·주간 평균 (순수 함수)
│  │  └─ data/
│  │     ├─ index.js              DATA_SOURCE에 따라 아래 둘 중 하나를 내보냄
│  │     ├─ sqlite.js             1단계
│  │     └─ supabase.js           2단계
│  ├─ test/judge.test.js
│  ├─ .env.example
│  └─ package.json
└─ DB/
   ├─ sqlite/schema.sql           1단계 스키마 (SQLite)
   ├─ supabase/migrations/        2단계 스키마·RLS (Postgres, 시간순 파일)
   ├─ seed/
   │  ├─ generate-seed.mjs        가상 데이터 SQL을 만드는 스크립트
   │  ├─ seed.sql                 생성 결과 (SQLite·Postgres 공용 INSERT 문)
   │  └─ add_day_2026-12-18.sql   PRD S5 확인용 하루치
   ├─ scripts/reset-local.mjs     dev.sqlite를 지우고 schema + seed로 다시 만듦
   └─ local/dev.sqlite            1단계 DB 파일 (커밋 안 함)
```

`.gitignore`에 `DB/local/`을 더합니다.

## 4. DB 설계

테이블 모양과 데이터 규칙은 1·2단계가 같습니다. 2단계에서 Postgres 문법으로 옮기고 접근 제어(4.4)를 더합니다.

### 4.1 테이블

**애드유닛 목록 `ad_units`** — 애드유닛 하나에 한 줄. 이름·카테고리 등이 소스마다 달라지지 않도록 한곳에 둡니다.

| 열 | 타입 | 제약 |
|---|---|---|
| `ad_unit_code` | text | 기본키. 예: `/0000/app_a/home_banner` |
| `category` | text | not null. 페이지 카테고리 |
| `page` | text | not null |
| `name` | text | not null. 애드유닛 이름 |
| `platform` | text | not null, `Android`·`iOS` 중 하나 |
| `ad_format` | text | not null, `배너`·`전면`·`보상형`·`네이티브`·`앱 오프닝` 중 하나 |

**소스 테이블 3개** — `stats_admanager`, `stats_source_b`, `stats_source_c`. 열 구성은 셋이 같습니다. 애드유닛·일자마다 한 줄.

| 열 | 타입 (Postgres / SQLite) | 제약 |
|---|---|---|
| `stat_date` | date / text `YYYY-MM-DD` | not null. 지표가 집계된 날 |
| `ad_unit_code` | text | not null, `ad_units` 참조 |
| `ad_requests` | bigint / integer | not null, ≥ 0. PRD의 **광고 요청** |
| `responses` | bigint / integer | not null, ≥ 0, ≤ `ad_requests`. PRD의 **응답 제공** |
| `impressions` | bigint / integer | not null, ≥ 0, ≤ `responses`. PRD의 **노출** |
| `revenue_usd` | numeric(14,4) / real | not null, ≥ 0. PRD의 **매출** (USD) |
| `source` | text | not null, 기본값 `'seed'`. 버전2에서 `'api'`·`'csv'`·`'internal_db'` |
| `loaded_at` | timestamptz / text | not null, 기본값 현재 시각 |
| | | **기본키 (`ad_unit_code`, `stat_date`)** → 같은 애드유닛·일자는 한 줄만 |

PRD 7절의 데이터 규칙은 DB 제약으로 강제합니다(SQLite도 아래 문법을 그대로 지원하므로 1단계에서도 확인 가능. SQLite는 연결마다 `PRAGMA foreign_keys = ON`).

```sql
primary key (ad_unit_code, stat_date),
check (ad_requests >= 0 and responses >= 0 and impressions >= 0 and revenue_usd >= 0),
check (impressions <= responses and responses <= ad_requests)
```

SQLite의 `real`은 소수점 오차가 조금 있지만 화면은 정수 달러로 보이므로 1단계 확인에는 문제없습니다. 정확한 금액은 2단계 `numeric`에서 보장합니다.

**버전2 확장을 막지 않는 점**
- 소스를 테이블로 나눴으므로, 버전2에서 API·CSV·사내 DB 수집기가 각자 자기 테이블에 `insert ... on conflict (ad_unit_code, stat_date) do update`(덮어쓰기)로 넣으면 됩니다. 화면·서버는 바뀌지 않습니다.
- 소스가 늘면 같은 모양의 테이블을 하나 만들고 합계 뷰의 `union all`에 한 줄을 더합니다.
- 소스마다 애드유닛 ID가 다른 문제(PRD 10절)는 버전2에서 `ad_unit_aliases(source, external_id → ad_unit_code)` 같은 짝짓기 테이블을 더해 풀 수 있습니다. MVP는 모든 소스가 같은 코드를 씁니다.

### 4.2 합계 뷰 `unit_daily_totals`

화면을 열 때마다 계산되는 일반 뷰입니다(미리 저장하지 않음). 데이터가 하루에 수십 줄이라 매번 더해도 충분히 빠릅니다. 아래 본문은 SQLite·Postgres 공통이고, Postgres에서는 `with (security_invoker = true)`를 붙여 조회하는 사람의 RLS를 따르게 합니다.

```sql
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
```

- 어떤 소스 테이블에 없는 애드유닛·일자는 그 소스 몫이 그냥 빠집니다(있는 소스 값만 더함, PRD 4절).
- 어느 소스 테이블에도 줄이 없는 날은 뷰에도 없습니다 → 서버에서 '데이터 없음'으로 다룹니다.
- 멈춤 여부는 합계가 아니라 **소스마다** 봅니다. 소스 하나만 노출이 0이 되어도 그 칸은 '중단 의심'입니다(D9).
- 소스가 늘면 `union all` 한 줄과 `..._stopped` 한 줄을 더합니다.

### 4.3 1단계 접근 확인 (SQLite)

SQLite에는 RLS가 없으므로 1단계에서는 서버가 막습니다.
- 토큰 확인: 클라우드 Auth로 진짜 로그인을 확인합니다(2단계와 같은 코드).
- 열람 허용: `back/.env`의 `LOCAL_VIEWER_EMAIL`과 로그인한 이메일이 같을 때만 통과, 아니면 403. 이메일이 들어가므로 `.env`는 커밋하지 않습니다.
- 이 방식은 **1단계 전용**입니다. Render에서는 서버가 `DATA_SOURCE=sqlite`로 시작하지 않도록 막습니다(Render가 넣어 주는 `RENDER` 환경 변수가 있으면 시작 거부).

### 4.4 2단계 접근 제어: 열람 허용 목록 + RLS (Postgres)

"내 계정이 아니면 가입·로그인해도 볼 수 없다"는 규칙을 **DB에서** 강제합니다. 서버는 로그인한 사람의 토큰으로 조회하므로 서버가 실수해도 RLS가 마지막으로 막습니다. 서버에는 서비스 롤 키(모든 권한)를 두지 않습니다.

```sql
-- 볼 수 있는 계정 목록. MVP에는 내 계정 한 줄. 플랜 B 공유 때 줄을 더함
create table public.app_viewers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 지금 로그인한 사람이 허용 목록에 있는가
create function public.is_viewer() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.app_viewers where user_id = (select auth.uid())) $$;
revoke execute on function public.is_viewer() from public, anon;
grant  execute on function public.is_viewer() to authenticated;
```

| 대상 | RLS | 정책 | 권한(grant) |
|---|---|---|---|
| `ad_units`, 소스 테이블 3개 | 켬 | `select`만: `to authenticated using ((select public.is_viewer()))` | `authenticated`에 `select`만. `anon`은 모든 권한 회수 |
| `app_viewers` | 켬 | 정책 없음 (API로 아무도 못 읽고 못 씀) | `anon`·`authenticated` 모든 권한 회수 |
| `unit_daily_totals` 뷰 | `security_invoker`로 위 테이블 RLS를 따름 | — | `authenticated`에 `select`만 |

- `insert`·`update`·`delete` 정책이 없으므로 로그인한 사람도 API로는 데이터를 바꿀 수 없습니다(PRD 7절 "화면에서는 데이터를 고칠 수 없다").
- 데이터 넣기(seed, 버전2 수집)는 API가 아니라 MCP `execute_sql`·마이그레이션(`postgres` 역할)으로만 합니다.
- **내 계정 등록:** 가입한 뒤 아래 SQL을 MCP `execute_sql`로 한 번 실행합니다. 이메일이 들어가므로 이 SQL은 **저장소에 커밋하지 않습니다**.
  ```sql
  insert into public.app_viewers (user_id)
  select id from auth.users where email = '<내 이메일>';
  ```
- 스키마를 바꾼 뒤에는 Supabase advisor(`get_advisors`, security·performance)로 RLS 누락·함수 권한을 점검합니다.

## 5. 서버 API (`back/`)

| 메서드·경로 | 인증 | 응답 |
|---|---|---|
| `GET /` 등 | 없음 | `front/` 정적 파일 |
| `GET /vendor/supabase.js` | 없음 | supabase-js 브라우저용 파일 |
| `GET /api/health` | 없음 | `200 {"ok":true}`. Render 헬스 체크, 콜드 스타트 깨우기용 |
| `GET /api/config` | 없음 | `{"supabaseUrl": "...", "supabasePublishableKey": "..."}`. 공개 값만. 화면이 로그인 준비에 씀 |
| `GET /api/board` | `Authorization: Bearer <접근 토큰>` | 아래 표 데이터 |

그 밖의 경로·메서드는 없습니다(쓰기 API 없음). 같은 주소에서 화면과 API를 제공하므로 CORS는 켜지 않습니다.

### `/api/board` 처리 순서

1. 토큰이 없거나 `supabase.auth.getUser(token)`이 실패하면 → `401 {"error":"unauthenticated"}`
2. 열람 허용 확인(1단계: `LOCAL_VIEWER_EMAIL` 비교 / 2단계: 사용자 토큰으로 `rpc('is_viewer')`) → 아니면 `403 {"error":"forbidden"}`
3. 기준일 = `unit_daily_totals`의 가장 큰 `stat_date`. 데이터가 하나도 없으면 `200`에 빈 `rows`
4. 조회 범위 = 기준일 − 20일 ~ 기준일 (14일 표 + 첫날의 전주 같은 요일 비교 + 지난주 월요일을 모두 덮음)
5. `unit_daily_totals`와 `ad_units`를 읽어 `judge.js`로 판정·평균 계산
6. 응답

```json
{
  "baseDate": "2026-12-17",
  "dates": ["2026-12-04", "…", "2026-12-17"],
  "thisWeek": { "start": "2026-12-14", "end": "2026-12-17" },
  "lastWeek": { "start": "2026-12-07", "end": "2026-12-13" },
  "rows": [
    {
      "adUnitCode": "/0000/app_a/home_banner",
      "category": "콘텐츠", "page": "홈", "name": "홈 하단 배너",
      "platform": "Android", "adFormat": "배너",
      "cells": [
        { "date": "2026-12-17", "revenue": 95.2, "status": "warn_down",
          "dodPct": -12.4, "wowPct": -10.1, "stoppedSources": [] }
      ],
      "rowStatus": "warn_down",
      "thisWeekAvg": { "value": 110.3, "days": 4 },
      "lastWeekAvg": { "value": 121.0, "days": 7 }
    }
  ]
}
```

- `status`: `stopped`(중단 의심) · `warn_up` · `warn_down` · `normal` · `no_compare`(비교 데이터 없어 판정 안 함) · `no_data`(그날 데이터 없음)
- `stoppedSources`: 그날 멈춘 소스 이름 목록 (예: `["소스 B"]`). `stopped`가 아니면 빈 목록
- `rowStatus`: 기준일 칸의 `status`가 `stopped`·`warn_*`이면 그 값, 아니면 `null`
- `rows`: `ad_units`(애드유닛 목록)에 있는 **애드유닛 전부**, 애드유닛마다 하나(화면에서는 표의 한 열이 됨. 필드 이름 `rows`·`rowStatus`는 그대로 씀). 카테고리 → 페이지 → 애드유닛 이름 순으로 정렬해서 보냄. 모든 소스에서 데이터가 끊긴 애드유닛도 남고 칸이 `no_data`(`–`)로 보이므로, 빠진 애드유닛을 표에서 알아챌 수 있음

## 6. 판정 로직 (`back/src/judge.js`)

PRD 5절을 코드 규칙으로 옮긴 것입니다. DB·네트워크를 모르는 순수 함수로 만들어 단위 테스트합니다.

```
변화율(오늘, 비교) =
  비교 데이터 없음                → 없음
  비교 = 0 이고 오늘 = 0          → 0%
  비교 = 0 이고 오늘 > 0          → +무한대 (5% 이상으로 봄)
  그 밖                           → (오늘 − 비교) ÷ 비교

칸 판정(애드유닛 u, 날짜 d):
  1. d에 u의 데이터가 없으면                         → no_data
  2. 그날 소스 중 하나라도 요청 > 0 이고 노출 = 0 → stopped   (주의보다 먼저)
  3. 전날(d−1) 또는 전주 같은 요일(d−7) 데이터가 없으면 → no_compare
  4. |전날 대비| ≥ 5% 이고 |전주 대비| ≥ 5% 이고
     두 변화의 방향이 같으면                         → 오름이면 warn_up, 내림이면 warn_down
  5. 그 밖                                           → normal
```

- 비교에는 14일 표 밖 날짜도 씁니다(조회 범위가 기준일 − 20일부터인 이유).
- 5% 비교는 반올림 전 값으로 합니다. 정확히 5%도 '주의'입니다(이상).
- 두 변화의 방향이 다를 때(전날 대비 +8%, 전주 대비 −6% 같은 경우)는 '주의'로 보지 않습니다(D10).
- '중단 의심'은 소스마다 봅니다. 소스 하나만 멈춰도 표시하고, 멈춘 소스 이름을 칸의 `stoppedSources`로 함께 보냅니다(D9).
- 주간 평균: 이번 주 = 기준일이 속한 주의 월요일 ~ 기준일, 지난주 = 그 앞 월 ~ 일. 그 기간에 데이터가 있는 날의 매출 합 ÷ 데이터가 있는 날 수. 데이터가 하나도 없으면 `null`.
- 날짜 계산은 시간대 영향을 받지 않도록 `YYYY-MM-DD` 문자열과 UTC 기준 날짜 연산만 씁니다.

### 단위 테스트 (`back/test/judge.test.js`)

전날·전주 모두 +5% → `warn_up` / 정확히 −5% → `warn_down` / 한쪽만 5% 이상 → `normal` / 전날 +8%·전주 −6% → `normal` / 요청>0·노출 0 + 변화 큰 날 → `stopped` / 소스 하나만 노출 0 → `stopped` + 그 소스 이름 / 전날 데이터 없음 → `no_compare` / 비교값 0 → 규칙대로 / 주간 평균의 날 수.

## 7. 화면 (`front/`)

`index.html` 한 장에 로그인 영역과 표 영역을 두고, 로그인 여부에 따라 하나만 보입니다. 페이지를 열면 `/api/config`로 Supabase 주소·공개 키를 받아 로그인을 준비합니다.

### 로그인 영역

- 이메일·비밀번호 입력, `로그인`과 `가입` 버튼. `supabase.auth.signInWithPassword` / `signUp`
- 실패 시 메시지를 그대로 보여 줌. 비밀번호 규칙 안내 한 줄
- 세션은 supabase-js 기본값(브라우저 localStorage)으로 유지, `로그아웃` 버튼은 표 영역 위쪽

### 표 영역

- 로그인하면 `GET /api/board`를 부르고, 기다리는 동안 "불러오는 중…" 표시
- 401이면 로그인 영역으로, 403이면 "이 계정은 볼 권한이 없습니다"
- 표: 열 = 애드유닛(맨 위에 카테고리 → 페이지 → 애드유닛 이름 3단 머리, 이웃한 같은 카테고리·페이지는 묶음), 행 = 기준일부터 거슬러 올라가는 14일(위가 최신) + 맨 아래 '이번 주 평균'·'지난주 평균' 2행 (PRD 5절 모양)
  - 칸 값: `$1,234`처럼 정수 달러. 마우스를 올리면 정확한 값과 전날·전주 대비 %
  - `warn_up`: 연한 빨강 배경 + ↑ / `warn_down`: 연한 파랑 배경 + ↓ / `stopped`: 진한 회색 배경 + "중단?"(마우스를 올리면 멈춘 소스 이름) / `no_data`: `–`
  - 이름 앞 표시: `rowStatus`가 있으면 열 머리의 애드유닛 이름 앞에 ⚠(주의) 또는 ⛔(중단 의심)
  - 주간 평균 행: `$110 (4일)`, 데이터가 없으면 `–`. 행 이름에 마우스를 올리면 날짜 범위
  - 위쪽에 기준일과 범례
- 정렬 버튼 하나: `기본 순서` ↔ `주의 먼저` (중단 의심 → 주의 → 나머지 애드유닛 순으로 열을 배치, 그 안에서는 기본 순서). 화면에서만 다시 정렬
- 화면에는 입력·수정 기능이 없습니다

## 8. Supabase Auth 설정

1단계를 시작할 때 Supabase 무료 프로젝트를 만들고(계획은 서울 `ap-northeast-2`였으나 실제 프로젝트는 `eu-north-1`에 만들어짐) 로그인만 씁니다. 2단계에서 같은 프로젝트에 DB를 채웁니다.

| 설정 | MVP 값 | 1단계 | 2단계 (배포 후) |
|---|---|---|---|
| 가입 방식 | 이메일 + 비밀번호 | 켬 | 같음 |
| 이메일 확인 | **끔** | 끔 | 끔 |
| 커스텀 SMTP | 생략 | — | — |
| 비밀번호 정책 | 8자 이상, 대·소문자·숫자 포함. 유출 비밀번호 검사 생략 | 설정 | 같음 |
| CAPTCHA, 추가 rate limit | 생략 (Supabase 기본 rate limit만) | — | — |
| Site URL | 화면 주소 | `http://localhost:3000` | Render 주소 |
| 리다이렉트 허용 목록 | 화면 주소만 | `http://localhost:3000` | Render 주소만 (localhost 제거) |

가입 자체는 누구나 할 수 있지만, 허용되지 않은 계정은 데이터를 볼 수 없습니다(4.3, 4.4). Auth 설정은 Supabase MCP에 해당 도구가 없으므로 Dashboard에서 합니다.

## 9. 가상 데이터 (`DB/seed/`)

공개 저장소이므로 실제 회사·앱·제휴사 이름, 광고 단위 코드, 지표는 넣지 않습니다. 앱 이름은 `app_a`, 네트워크 코드는 `0000`처럼 누가 봐도 가짜인 값만 씁니다.

`generate-seed.mjs`가 값을 계산해 **리터럴 값만 있는 INSERT 문**으로 `seed.sql`을 만듭니다. 날짜는 `'2026-12-17'` 같은 문자열이라 SQLite와 Postgres에 같은 파일을 그대로 넣을 수 있습니다. 2단계에서 다시 만들 필요가 없습니다.

| 항목 | 값 |
|---|---|
| 기간 | 2026-11-16(월) ~ 2026-12-17(목), 32일. 기준일 = 12/17 |
| 애드유닛 | 10개. 카테고리 3개(콘텐츠·커뮤니티·마이) × 페이지 1~2개. Android·iOS, 광고 형식 5종을 고루 |
| 애드유닛 코드 | `/0000/app_a/<페이지>_<형식>` 형태. 세 소스 테이블에서 같은 코드 |
| 소스별 보유 | Ad Manager 10개 전부 / 소스 B 7개 / 소스 C 5개 (일부 애드유닛은 한두 소스에만) |
| 값 만드는 법 | 애드유닛별 기본 매출 × 요일 계수 × 작은 흔들림(같은 요일끼리는 5% 미만). 난수 대신 고정된 식이라 몇 번을 만들어도 같은 값. 요청 ≥ 응답 ≥ 노출이 되도록 비율로 계산 |

**판정이 실제로 뜨는 케이스 (기준일 12/17 기준)** — 정상 값을 만든 뒤 아래 줄만 바꿉니다.

| 케이스 | 애드유닛 (예) | 만드는 법 | 기대 결과 |
|---|---|---|---|
| 기준일 하락 | 홈 하단 배너 | 12/17 매출을 전날·전주 대비 약 −15% | 칸 ↓ 주의, 이름 앞 ⚠ |
| 기준일 상승 | 피드 네이티브 | 12/17 매출 약 +20% | 칸 ↑ 주의, 이름 앞 ⚠ |
| 기준일 중단 의심 (전체) | 보상형 광고 | 12/17 모든 소스 노출 0, 매출 0, 요청은 정상 | 칸 '중단?', 이름 앞 ⛔ |
| 기준일 중단 의심 (소스 하나) | 커뮤니티 배너 (소스 B 보유) | 12/17 소스 B만 노출 0·매출 0, Ad Manager는 정상 | 칸 '중단?'(소스 B), 이름 앞 ⛔ |
| 지난 날짜 주의 | 상세 전면 | 12/10 매출 −12% (기준일은 정상) | 12/10 칸만 주의, 이름 앞 표시 없음 |
| 한쪽만 변화 | 마이 배너 | 12/16: 전날 대비 +10%, 전주 대비 +2% | 판정 없음 (경계 확인) |
| 정확히 5% | 커뮤니티 배너 | 12/15: 전날·전주 대비 모두 −5.0% | 주의 |
| 방향이 반대 | 상세 전면 | 12/14: 전날 대비 +8%, 전주 대비 −6% | 판정 없음 |
| 새 애드유닛 | 앱 오프닝 | 12/12부터 데이터 시작 | 12/11 이전 칸 `–`, 12/12~12/18의 전주 비교 불가 → 판정 없음, 지난주 평균은 데이터 있는 날만 |
| 데이터가 끊긴 애드유닛 | 마이 전면 | 12/16~12/17 모든 소스에 줄 없음 | 열은 그대로 보이고 12/16~12/17 칸 `–` |

`add_day_2026-12-18.sql`: 12/18 하루치(세 테이블)를 넣는 SQL. 넣고 다시 열면 기준일이 12/18로 바뀌고 새 날짜 행과 판정이 보이는지 확인합니다(PRD S5). seed에는 포함하지 않습니다.

## 10. 환경 변수와 비밀 관리

환경 변수는 서버(`back/.env`, Render)에만 있습니다. 화면에는 설정 파일이 없고, 공개 값만 `/api/config`로 받습니다.

| 변수 | 1단계 (`back/.env`) | 2단계 (Render) | 공개 여부 |
|---|---|---|---|
| `DATA_SOURCE` | `sqlite` | `supabase` | 서버 |
| `SQLITE_PATH` | `../DB/local/dev.sqlite` | 없음 | 서버 |
| `SUPABASE_URL` | 클라우드 프로젝트 URL | 같음 | 공개 (화면에 전달) |
| `SUPABASE_PUBLISHABLE_KEY` | 프로젝트 publishable(anon) 키 | 같음 | 공개 (화면에 전달) |
| `LOCAL_VIEWER_EMAIL` | 내 이메일 | 없음 | 서버. 커밋 금지 |
| `PORT` | `3000` | Render가 넣어 줌 | 서버 |

- 화면에 가는 값은 **공개 키뿐**입니다.
- 서비스 롤 키(secret 키)와 DB 비밀번호는 앱 어디에도 넣지 않습니다. seed·마이그레이션은 MCP로 직접 합니다.
- `.env`는 커밋하지 않고(`.gitignore`에 있음), 변수 이름만 적은 `back/.env.example`을 커밋합니다. 배포 값은 Render 환경 변수(MCP `update_environment_variables`)에만 둡니다.
- 키나 토큰이 저장소·로그·채팅에 새면 **즉시 재발급**합니다(Supabase Dashboard → API Keys, Render → API Keys). `RENDER_API_KEY`는 내 컴퓨터의 환경 변수에만 둡니다.
- 서버 로그에는 토큰·이메일을 남기지 않습니다.

## 11. 실행과 이전 절차

### 11.1 1단계: 내 컴퓨터

```powershell
node DB/scripts/reset-local.mjs     # dev.sqlite를 schema.sql + seed.sql로 다시 만듦
cd back; npm install; npm run dev   # http://localhost:3000 (화면 + API)
cd back; npm test                   # 판정 로직 단위 테스트
```

S5 확인: `add_day_2026-12-18.sql`을 dev.sqlite에 넣는 명령(`reset-local.mjs --add-day`)을 실행하고 새로고침합니다.

### 11.2 2단계: 클라우드 DB로 바꾸기 (아직 내 PC에서)

| 순서 | 할 일 | 도구 |
|---|---|---|
| 1 | 4장 스키마를 Postgres 문법으로 `DB/supabase/migrations/`에 작성 (테이블·제약·뷰·`app_viewers`·`is_viewer`·RLS·grant) | 파일 |
| 2 | 마이그레이션 적용 | Supabase MCP `apply_migration` |
| 3 | `seed.sql` 실행 | MCP `execute_sql` |
| 4 | advisor 점검, 의도된 경고(`is_viewer` 실행 가능 WARN, 유출 비밀번호 보호 WARN, `app_viewers` 정책 없음 INFO) 외 0 확인 | MCP `get_advisors` |
| 5 | 내 계정을 `app_viewers`에 등록 (커밋 안 함) | MCP `execute_sql` |
| 6 | `back/src/data/supabase.js` 작성, `back/.env`를 `DATA_SOURCE=supabase`로 바꿔 내 PC에서 PRD 6·7절 확인 | — |

### 11.3 2단계: Render 배포

| 순서 | 할 일 | 도구 |
|---|---|---|
| 1 | GitHub `main`에 push (Render가 저장소에서 빌드) | git |
| 2 | Web Service 생성: 저장소 `wargodlhs/Aiffel_Agent4th_MQ1`, 루트는 저장소 최상위, 빌드 `npm ci --prefix back`, 시작 `npm start --prefix back`, 헬스 체크 `/api/health`, 무료, 리전 싱가포르 | Render MCP `create_web_service` |
| 3 | 환경 변수 입력 (`DATA_SOURCE=supabase`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`) | MCP `update_environment_variables` |
| 4 | Site URL·리다이렉트 허용 목록을 Render 주소로, localhost 제거 | Supabase Dashboard |
| 5 | 배포 주소에서 PRD 6·7절 전부 다시 확인 | 브라우저, curl |

## 12. 운영 전 보안 점검표

| 항목 | MVP 결정 | 확인 방법 |
|---|---|---|
| 비밀 키·토큰 | 서버 전용 보관. 화면엔 공개 키만(`/api/config`). 서비스 롤 키는 앱에 아예 없음. 새면 즉시 재발급 | 저장소·`front/`에서 `service_role`·`secret` 검색 결과 0 |
| 이메일 확인·커스텀 SMTP | MVP에서는 이메일 확인 끄고 SMTP 생략. 허용 목록으로 접근을 막으므로 가짜 이메일 가입은 무해 | Auth 설정 화면 |
| 비밀번호 정책 | 8자 이상 + 대·소문자·숫자. 유출 검사 생략 | 규칙 미달 비밀번호로 가입 시도 → 거부 |
| CAPTCHA·rate limit | 생략. Supabase 기본 rate limit만 | — |
| RLS | 2단계: 모든 테이블 RLS 켬, `select`만 허용, 허용 목록 계정만. 1단계(SQLite)는 서버 검사뿐이며 Render에서 SQLite 모드로 시작 못 함 | advisor 경고가 의도된 것 외 0 + PRD 7절 차단 확인 |
| 서버 권한 함수 | `is_viewer()` 하나. `security definer`, `search_path = ''`, 실행 권한은 `authenticated`만 | advisor |
| 도메인·HTTPS | Render 기본 `*.onrender.com` 주소(HTTPS 자동). 커스텀 도메인 없음 | 브라우저 주소창 |
| Site URL·리다이렉트 | 배포 주소만 등록, localhost 제거 | Auth URL 설정 화면 |
| 백업 | 무료 티어라 자동 백업에 기대지 않음. 스키마·데이터가 전부 저장소의 마이그레이션·seed로 다시 만들어지므로 저장소가 백업 | 새 프로젝트에 적용해 재현 가능 |
| 로그 | Render·Supabase 기본 로그만. 토큰·이메일은 로그에 남기지 않음 | 서버 코드 리뷰 |
| 개인정보 보관·파기 | 저장되는 개인정보는 Auth의 이메일·비밀번호 해시뿐. 차단 확인용 테스트 계정은 확인이 끝나면 삭제. 과제가 끝나면 프로젝트 정지·삭제 | Auth 사용자 목록 |
| 무료 티어 한계 | Render 무료 Web Service는 15분간 요청이 없으면 잠들고, 다음 첫 접속이 1분 가까이 걸림(화면·API가 같은 서비스라 페이지 자체가 늦게 뜸). Supabase 무료 프로젝트는 일주일간 활동이 없으면 일시 정지(Dashboard에서 재개). MVP는 무료로 시작 | 첫 접속 시간 체감 |

## 13. 검증

| PRD 항목 | 1단계 (SQLite) | 2단계 (클라우드) |
|---|---|---|
| S1 행·열 | 로그인 후 애드유닛 10개가 열, 12/4~12/17이 행 | 같음 |
| S2 합계 | 칸 2~3개를 골라 세 소스 테이블 값을 SQL로 더한 값과 비교 | 같음 |
| S3 판정 | 9장 케이스표의 기대 결과와 화면 일치 + `npm test` 통과 | 같음 |
| S4 주간 평균 | 한 애드유닛의 이번 주(12/14~17)·지난주(12/7~13) 평균을 SQL로 계산해 비교 | 같음 |
| S5 하루 추가 | `--add-day` 실행 후 새로고침 → 기준일 12/18 | `add_day_2026-12-18.sql`을 MCP로 실행 |
| 7절: 로그인 없이 접근 | `curl /api/board` → 401 | + 공개 키만으로 REST `GET /rest/v1/stats_admanager` → 빈 결과 또는 거부 |
| 7절: 다른 계정 | 다른 이메일로 가입·로그인 → 403 문구 | + 그 토큰으로 REST 조회 → 빈 결과 |
| 7절: 수정 불가 | 쓰기 API가 없음을 확인 | + 내 토큰으로 REST `PATCH`·`DELETE` → 거부 또는 0줄 변경 |
| 7절: 중복·값 규칙 | SQL로 같은 키 다시 넣기, 노출 > 응답, 음수 → 제약 오류 | 같음 |

배포 주소에서 2단계 열을 모두 통과하면 PRD 2절 완성 기준을 만족합니다.

## 14. 결정 기록

| 번호 | 결정 | 상태 |
|---|---|---|
| D1 | Docker를 쓰지 않는다. 1단계 데이터는 SQLite, Postgres 스키마·RLS는 클라우드로 올릴 때 만든다(내 PC 메모리 16GB) | 확정 |
| D2 | 로그인은 1단계부터 Supabase 클라우드 Auth | 확정 |
| D3 | 화면은 빌드 없는 HTML·JS, 화면과 서버는 Render Web Service 하나 | 확정 |
| D4 | 화면은 DB를 직접 읽지 않고 서버를 거치며, 2단계 서버는 사용자 토큰으로 조회해 RLS를 그대로 받는다 | 확정 |
| D5 | 열람 허용은 `app_viewers` 표로 관리 (플랜 B 공유도 같은 표) | 확정 |
| D6 | 합계는 DB 뷰, 판정은 서버 순수 함수 | 확정 |
| D7 | 애드유닛 정보(카테고리·페이지·이름·플랫폼·형식)는 `ad_units` 목록 한 곳에 두고, 소스 테이블에는 애드유닛 코드와 숫자만 둔다. 표의 열은 목록의 애드유닛 전부 | 확정 |
| D8 | 용어는 PRD 4절 용어 표를 따른다: 소스 = Ad Manager·소스 B·소스 C, 비더 = Ad Manager 안의 추가 입찰자 | 확정 |
| D9 | '중단 의심'은 소스마다 본다. 소스 하나만 요청 > 0·노출 0이어도 그 칸에 표시하고 멈춘 소스를 알려 준다 | 확정 |
| D10 | '주의'는 전날 대비·전주 같은 요일 대비가 모두 5% 이상이고 **방향이 같을 때만** (둘 다 오름 ↑, 둘 다 내림 ↓) | 확정 |
