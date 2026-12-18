# 3_WORK_UNITS: 앱 광고 지면 상태 점검판

이 문서는 `1_PRD.md`(무엇을)와 `2_TECH_SPEC.md`(어떻게)를 **어떤 순서로, 어떤 크기로** 만드는지 정합니다. 내용이 어긋나면 PRD → 기술명세서 → 이 문서 순으로 따릅니다. 용어는 PRD 4절을 따릅니다(애드유닛, 소스, 비더).

## 0. 읽는 법

- 작업 단위 하나 = 한 번에 끝내고 확인까지 마치는 일. 끝나면 "확인" 칸을 실제로 해 보고 통과해야 다음으로 갑니다.
- 👤 = **사용자가 직접 해야 하는 일** (승인, Dashboard 설정, 가입, push 등). Claude는 대신하지 않고, 할 차례가 되면 알려 줍니다.
- 🔧 = 도구. 되도록 MCP(Supabase·Render)를 쓰고, MCP로 안 되는 일만 CLI·Dashboard를 씁니다.
- 확인 칸의 S1~S5는 PRD 6절, "7절"은 PRD 7절 차단 확인, "명세 13"은 기술명세서 13절 검증표입니다.
- 결과(통과/실패)는 `4_FINAL_CHECKLIST.md`에 적습니다.

## 1. 한눈에 보기

```
[1단계: 내 PC — SQLite + 클라우드 Auth]

 U1 뼈대 ──┬─▶ U3 가상 데이터·SQLite ──┐
           ├─▶ U4 판정 로직·테스트 ────┼─▶ U5 서버 API ─▶ U6 화면 ─▶ U7 1단계 확인
           └─▶ U2 Supabase Auth 준비 ──┘

[2단계: 클라우드]

 U7 ─▶ U8 Postgres 스키마·RLS·seed ─▶ U9 서버를 클라우드 DB로 ─▶ U10 Render 배포 = MVP 완성

[플랜 B: MVP 통과 뒤, 시간이 남으면]

 B0 화면 다듬기 ─▶ B1 애드유닛 상세 ─▶ B2 카테고리 묶음 ─▶ B3 공유
```

| 단위 | 이름 | 우선순위 | 선행 | 👤 사용자 할 일 |
|---|---|---|---|---|
| U1 | 뼈대 만들기 | MVP 필수 | — | — |
| U2 | Supabase 프로젝트·Auth 준비 | MVP 필수 | — | 프로젝트 생성 승인, Auth 설정 |
| U3 | 가상 데이터·SQLite | MVP 필수 | U1 | — |
| U4 | 판정 로직·단위 테스트 | MVP 필수 | U1 | — |
| U5 | 서버 API (SQLite 모드) | MVP 필수 | U2, U3, U4 | 내 계정·테스트 계정 가입 |
| U6 | 화면 | MVP 필수 | U5 | — |
| U7 | 1단계 확인 | MVP 필수 | U6 | 화면을 직접 눌러 확인 |
| U8 | Postgres 스키마·RLS·seed | MVP 필수 | U7 | — |
| U9 | 서버를 클라우드 DB로 전환 | MVP 필수 | U8 | 화면을 직접 눌러 확인 |
| U10 | Render 배포 | MVP 필수 | U9 | commit·push 요청, Auth URL 변경, 최종 확인 |
| B0 | 화면 다듬기 | 플랜 B (U7 확인 중 나온 개선) | U10 | — |
| B1 | 애드유닛 상세 화면 | 플랜 B | B0 | — |
| B2 | 카테고리 묶음 | 플랜 B | B1 | — |
| B3 | 공유 (보기 전용 계정) | 플랜 B | B2 | 공유받을 계정 가입·확인 |

- U2·U3·U4는 서로 기다리지 않으므로 순서를 바꾸거나 동시에 해도 됩니다.
- 날짜별로 나누지 않습니다. 계획 문서가 끝나면 바로 U1부터 이어서 하고, 오늘 끝낼 수 있으면 오늘 끝냅니다. 기한은 2026-12-20(일)입니다.
- 플랜 B는 U10이 통과한 뒤에만 합니다. 기한 안에 U10이 위태로우면 플랜 B는 하지 않습니다.

---

## 2. 1단계: 내 PC (SQLite + 클라우드 Auth)

### U1. 뼈대 만들기

| 항목 | 내용 |
|---|---|
| 목적 | 폴더와 서버 패키지를 만들어 다음 단위들이 파일을 넣을 자리를 마련한다 |
| 만드는·고치는 파일 | `back/package.json`(express, @supabase/supabase-js / 스크립트 `dev`·`start`·`test` / `engines.node`), `back/package-lock.json`, `back/.env.example`(명세 10절 변수 이름만), `.gitignore`에 `DB/local/` 추가, 빈 폴더 `front/`·`back/src/data/`·`back/test/`·`DB/sqlite/`·`DB/seed/`·`DB/scripts/`·`DB/supabase/migrations/` |
| 확인 | `cd back; npm install` 성공 / `git status`에 `.env`·`DB/local/`이 안 보임 |
| 선행 | 없음 |

- `package-lock.json`은 꼭 커밋합니다. Render 빌드 명령 `npm ci`가 이 파일을 씁니다(명세 11.3).
- `engines.node`를 `>=22.13`으로 적어 Render도 `node:sqlite`가 있는 Node 버전을 쓰게 합니다. 내 PC는 Node 26.

### U2. Supabase 프로젝트·Auth 준비

| 항목 | 내용 |
|---|---|
| 목적 | 1단계부터 쓸 클라우드 로그인을 준비한다 (명세 8절) |
| 만드는·고치는 파일 | `back/.env`(커밋 안 함): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `LOCAL_VIEWER_EMAIL`, `DATA_SOURCE=sqlite`, `SQLITE_PATH`, `PORT` |
| 확인 | MCP `get_project_url`·`get_publishable_keys`로 받은 값이 `.env`에 들어감 / Dashboard Auth 설정이 명세 8절 표의 1단계 열과 같음 |
| 선행 | 없음 |

1. 🔧 MCP `create_project` (계획은 서울 `ap-northeast-2`, 실제는 `eu-north-1`, 무료) — 👤 **생성 승인**. 이미 있는 다른 스터디 프로젝트는 쓰지도 건드리지도 않습니다
2. 🔧 MCP `get_project_url`, `get_publishable_keys` → `back/.env`
3. 👤 **Dashboard → Authentication 설정** (MCP에 도구 없음): 이메일+비밀번호 켬, 이메일 확인 끔, 비밀번호 8자 이상·대소문자·숫자, Site URL·리다이렉트 = `http://localhost:3000`
4. 👤 `LOCAL_VIEWER_EMAIL`에 넣을 내 이메일을 직접 `.env`에 적음 (채팅·저장소에 남기지 않음)

### U3. 가상 데이터·SQLite

| 항목 | 내용 |
|---|---|
| 목적 | 1단계 DB를 만들고, 판정 케이스가 실제로 뜨는 가상 데이터를 넣는다 (명세 4·9절) |
| 만드는·고치는 파일 | `DB/sqlite/schema.sql`(테이블 4개 + 제약 + `unit_daily_totals` 뷰), `DB/seed/generate-seed.mjs`, `DB/seed/seed.sql`(생성 결과), `DB/seed/add_day_2026-12-18.sql`, `DB/scripts/reset-local.mjs`(`--add-day` 옵션 포함) |
| 확인 | ① `node DB/scripts/reset-local.mjs` 성공 → `DB/local/dev.sqlite` 생김 ② 행 수: `ad_units` 10, `stats_admanager` 10×32일, 소스 B 7개, 소스 C 5개 애드유닛(케이스대로 빠진 날 제외) ③ **7절 중복·값 규칙**: 같은 키 다시 넣기, 노출 > 응답, 음수 → 셋 다 제약 오류 ④ `generate-seed.mjs`를 두 번 돌려도 `seed.sql`이 똑같음 ⑤ 명세 9절 케이스표의 칸을 SQL로 뽑아 변화율이 계획대로인지 (예: 홈 하단 배너 12/17 약 −15%) |
| 선행 | U1 |

- 애드유닛 이름·코드는 모두 가짜(`/0000/app_a/...`). 실제 회사·앱·제휴사 이름이 들어가지 않았는지 커밋 전에 확인합니다.
- `seed.sql`은 SQLite·Postgres 공용 문법만 씁니다(U8에서 그대로 재사용).

### U4. 판정 로직·단위 테스트

| 항목 | 내용 |
|---|---|
| 목적 | '주의'·'중단 의심'·주간 평균을 DB 없이 계산하는 순수 함수를 만든다 (명세 6절) |
| 만드는·고치는 파일 | `back/src/judge.js`, `back/test/judge.test.js` |
| 확인 | `cd back; npm test` → 명세 6절의 9개 케이스 모두 통과 (S3·S4의 계산 부분) |
| 선행 | U1 |

- 테스트를 먼저 쓰고 함수를 채웁니다. 날짜는 `YYYY-MM-DD` 문자열 + UTC 계산만.

### U5. 서버 API (SQLite 모드)

| 항목 | 내용 |
|---|---|
| 목적 | 로그인 확인 → SQLite 조회 → 판정 → 표 데이터 응답까지 서버를 완성한다 (명세 5절, 4.3절) |
| 만드는·고치는 파일 | `back/src/server.js`(정적 파일, `/vendor/supabase.js`, `/api/health`, `/api/config`, `/api/board`), `back/src/auth.js`, `back/src/board.js`, `back/src/data/index.js`, `back/src/data/sqlite.js` |
| 확인 | ① `curl /api/health` → 200 ② **7절 로그인 없이**: `curl /api/board` → 401 ③ 내 계정 토큰 → 200, `rows` 10개, `dates` 12/4~12/17, `baseDate` 12/17 ④ **7절 다른 계정**: 테스트 계정 토큰 → 403 ⑤ **7절 수정 불가**: `POST`·`PUT`·`DELETE /api/board` → 404 (쓰기 경로 없음) ⑥ `RENDER=1`, `DATA_SOURCE=sqlite`로 시작하면 서버가 시작을 거부 ⑦ 서버 로그에 토큰·이메일이 안 찍힘 |
| 선행 | U2, U3, U4 |

- 👤 **가입 두 번**: 내 계정 하나, 차단 확인용 테스트 계정 하나(다른 이메일). U6 화면이 생기기 전이라면 U6 뒤에 화면에서 가입해도 됩니다.
- `data/index.js`는 `DATA_SOURCE`에 맞는 파일만 불러옵니다(`supabase` 모드에서는 `node:sqlite`를 불러오지 않음).

### U6. 화면

| 항목 | 내용 |
|---|---|
| 목적 | 로그인 영역과 일자 × 애드유닛 매출 표(14일)를 그린다 (명세 7절, PRD 5절) |
| 만드는·고치는 파일 | `front/index.html`, `front/app.js`, `front/style.css` |
| 확인 | ① 로그인 전에는 로그인 영역만 보임 ② 로그인 → "불러오는 중…" → 표 ③ 테스트 계정 → "이 계정은 볼 권한이 없습니다" ④ 칸 색·↑↓·"중단?"·`–`, 열 머리의 애드유닛 이름 앞 ⚠·⛔, 맨 아래 주간 평균 행 `$110 (4일)` 모양 ⑤ `주의 먼저` 정렬 ↔ `기본 순서` ⑥ 마우스를 올리면 정확한 값·전날·전주 대비 % / 멈춘 소스 이름 ⑦ 화면에 입력·수정 기능이 없음 |
| 선행 | U5 |

### U7. 1단계 확인

| 항목 | 내용 |
|---|---|
| 목적 | 내 PC에서 PRD 6·7절을 명세 13절 1단계 열대로 확인하고 결과를 남긴다 |
| 만드는·고치는 파일 | `docs/4_FINAL_CHECKLIST.md`(결과 기록). 고칠 것이 나오면 해당 단위 파일 |
| 확인 | 명세 13절 1단계 열 전부: **S1** 열 10(애드유닛)·행 12/4~12/17 / **S2** 칸 2~3개를 SQL 합계와 비교 / **S3** 명세 9절 케이스표 10줄이 화면과 일치 + `npm test` / **S4** 한 애드유닛의 이번 주(12/14~17)·지난주(12/7~13) 평균을 SQL과 비교 / **S5** `reset-local.mjs --add-day` → 새로고침 → 기준일 12/18 / **7절** 5줄 (U3·U5 결과 포함) / **비밀번호 정책**(명세 12절): 규칙에 못 미치는 비밀번호(예: 8자 미만, 숫자 없음)로 가입 → 거부되고 화면에 거부 메시지가 뜸 |
| 선행 | U6 |

- 👤 S1~S5와 비밀번호 정책 확인은 **사용자가 화면을 직접 눌러** 봅니다. 정책 설정은 U2에서 했지만, 가입 화면이 생긴 이 단계에서 처음 확인합니다. Claude는 SQL 비교 값과 케이스표를 준비합니다.
- S5 확인 뒤 `reset-local.mjs`로 원래 상태(기준일 12/17)로 되돌려 둡니다.

---

## 3. 2단계: 클라우드 (Postgres·RLS → Render)

### U8. Postgres 스키마·RLS·seed

| 항목 | 내용 |
|---|---|
| 목적 | 같은 테이블·뷰를 Supabase Postgres에 만들고, 허용 목록 + RLS로 DB에서 접근을 막는다 (명세 4.4절, 11.2 순서 1~5) |
| 만드는·고치는 파일 | `DB/supabase/migrations/<시간>_init.sql`(테이블·제약·뷰 `security_invoker`), `DB/supabase/migrations/<시간>_access.sql`(`app_viewers`·`is_viewer()`·RLS·grant). 이메일이 든 등록 SQL은 **파일로 만들지 않음** |
| 확인 | ① 🔧 MCP `list_tables`에 5개(`ad_units`, 소스 3개, `app_viewers`) + RLS 켜짐 ② 🔧 `execute_sql`로 행 수가 SQLite와 같음 ③ 🔧 `get_advisors`(security·performance) 경고 0 (의도된 것 제외: `is_viewer` 실행 가능 WARN, 유출 비밀번호 보호 WARN, `app_viewers` 정책 없음 INFO) ④ **7절 중복·값 규칙**: Postgres에서도 제약 오류 ⑤ **7절 로그인 없이**: 공개 키만으로 REST `GET /rest/v1/stats_admanager` → 빈 결과 또는 거부 |
| 선행 | U7 |

1. 🔧 MCP `apply_migration` ×2
2. 🔧 MCP `execute_sql`로 `seed.sql` 실행 (U3 파일 그대로)
3. 🔧 MCP `get_advisors`
4. 🔧 MCP `execute_sql`로 내 계정을 `app_viewers`에 등록. 내 이메일은 사용자가 그 자리에서 알려 주거나, Claude가 `auth.users` 목록을 보여 주고 사용자가 고름

### U9. 서버를 클라우드 DB로 전환 (아직 내 PC)

| 항목 | 내용 |
|---|---|
| 목적 | 서버가 사용자 토큰으로 Supabase를 조회하게 바꾸고, 내 PC에서 RLS까지 포함해 확인한다 (명세 11.2 순서 6) |
| 만드는·고치는 파일 | `back/src/data/supabase.js`, `back/.env`(`DATA_SOURCE=supabase`) |
| 확인 | ① `localhost:3000`에서 S1~S4가 1단계와 **같은 숫자** ② 내 계정 403 단계가 `rpc('is_viewer')`로 동작 ③ **7절 다른 계정**: 테스트 계정 → 403 문구 + 그 토큰으로 REST 조회 → 빈 결과 ④ **7절 수정 불가**: 내 토큰으로 REST `PATCH`·`DELETE` → 거부 또는 0줄 변경 ⑤ 저장소·`front/`에 `service_role`·`secret` 검색 결과 0 (명세 12절) |
| 선행 | U8 |

- **S5는 여기서 하지 않습니다.** 클라우드 DB에 12/18을 넣으면 U10에서 S1(행 12/4~12/17)을 다시 볼 수 없으므로, S5는 U10 마지막에 배포 주소에서 합니다.
- 바뀌는 코드는 `back/src/data/`와 `DB/`뿐입니다. `judge.js`·`front/`를 고쳐야 한다면 설계와 어긋난 것이니 먼저 알립니다.

### U10. Render 배포 = MVP 완성

| 항목 | 내용 |
|---|---|
| 목적 | 배포 주소에서 PRD 6·7절을 전부 통과한다 (명세 11.3, PRD 2절 완성 기준) |
| 만드는·고치는 파일 | 코드 변경 없음이 목표. 결과는 `docs/4_FINAL_CHECKLIST.md`, 배포 주소는 `README.md` |
| 확인 | 명세 13절 2단계 열 전부를 **배포 주소에서**: S1~S4 → 마지막에 S5(🔧 MCP `execute_sql`로 `add_day_2026-12-18.sql` → 새로고침 → 기준일 12/18) / 7절 5줄 / 브라우저 주소창 HTTPS / 명세 12절 점검표 / **비밀번호 정책**: 배포 주소에서 규칙에 못 미치는 비밀번호로 가입 → 배포된 화면이 거부 메시지를 보여 줌 |
| 선행 | U9 |

1. 👤 **commit·push 요청** — Render가 GitHub `main`에서 빌드하므로 먼저 push. Claude는 사용자가 요청할 때만 commit·push 합니다
2. 🔧 Render MCP `create_web_service` (명세 11.3 값: 빌드 `npm ci --prefix back`, 시작 `npm start --prefix back`, 헬스 체크 `/api/health`, 무료, 싱가포르)
3. 🔧 Render MCP `update_environment_variables` (`DATA_SOURCE=supabase`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`)
4. 🔧 Render MCP `list_deploys`·`list_logs`로 배포 성공 확인
5. 👤 **Supabase Dashboard**: Site URL·리다이렉트 허용 목록을 Render 주소로, localhost 제거
6. 👤 배포 주소에서 직접 로그인해 S1~S5 확인, 비밀번호 정책 재확인(규칙 미달 비밀번호로 가입 → 거부). Claude는 curl·REST 차단 확인을 맡음
7. 확인이 끝나면 차단 확인용 테스트 계정을 지움 (명세 12절). 👤 삭제 승인 필요

---

## 4. 플랜 B: MVP 통과 뒤 순서

U10이 통과한 뒤에만 시작합니다. 각 단위는 시작할 때 PRD 9절을 기준으로 파일·확인 방법을 이 문서에 더 자세히 적습니다.

| 순서 | 단위 | 내용 (PRD 9절) | 예상 손대는 곳 |
|---|---|---|---|
| B0 | 화면 다듬기 | PRD 9절 4: 16:9 한 화면, 평균 행 고정, 맨 앞 전체 합계 열, 가입·로그인 실패 메시지 한국어. U10 직후 1~3보다 먼저 | `front/` 위주, 전체 합계는 `back/src/board.js`에서 계산 |
| B1 | 애드유닛 상세 화면 | 애드유닛 하나를 열면 소스별 매출, 광고 요청·응답 제공·노출, 채움률·노출률·eCPM을 일자별로 본다 | `back/src/`에 상세 API, `front/`에 상세 영역, `DB/`에 소스별 조회 |
| B2 | 카테고리 묶음 | 카테고리·페이지 단위로 열을 접고 펴며 소계를 보고, 카테고리로 거른다 | `front/` 위주 |
| B3 | 공유 | Ad Manager 권한이 없는 사람에게 허용한 계정으로 보기 전용 접근을 준다 | `app_viewers`에 줄 추가(MCP), 차단 확인 다시 |

- B1 전에 PRD 10절 "소스별 광고 요청 합계가 중복되는지"를 정해야 채움률을 낼 수 있습니다.

## 5. 작업 규칙

- 한 단위가 끝나고 확인을 통과하면 사용자에게 알리고, 사용자가 요청하면 그 단위 단위로 commit 합니다.
- 공개 저장소이므로 실제 회사·앱·제휴사 이름, 애드유닛 코드, 지표, 내 이메일, 키·토큰을 파일·커밋·로그에 넣지 않습니다.
- PRD·기술명세서와 어긋나는 일을 해야 하면 멈추고 사용자에게 먼저 묻습니다.
