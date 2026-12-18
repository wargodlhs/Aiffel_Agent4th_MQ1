# 앱 광고 지면 상태 점검판

## 1. 배포 URL

https://ad-slot-status.onrender.com

- Render 무료 서비스라 15분 동안 요청이 없으면 잠들고, 다음 첫 접속은 1분 가까이 걸릴 수 있습니다.
- 허용된 계정만 볼 수 있습니다. 허용되지 않은 계정은 가입·로그인해도 "이 계정은 볼 권한이 없습니다"가 나옵니다.
- 화면의 데이터는 모두 가상 값입니다(예: `/0000/app_a/home_banner`).

## 2. APP 소개

광고 수익화 담당자가 매일 여러 소스의 애드유닛 수익을 하나씩 대조하느라, 수익이 급변하거나 송출이 멈춘 애드유닛을 늦게 발견합니다. 이 앱은 여러 소스(Ad Manager, 소스 B, 소스 C)의 매출을 애드유닛 단위로 자동으로 합쳐 **일자 × 애드유닛 매출 표(최근 14일)** 한 장으로 보여 줍니다.

| 기능 | 내용 |
|---|---|
| 매출 표 | 열 = 애드유닛 전부(맨 위에 카테고리 → 페이지 → 이름), 행 = 기준일부터 거슬러 올라가는 최근 14일. 칸 값은 모든 소스의 매출 합계 |
| 주의 | 전날 대비·전주 같은 요일 대비 **모두 같은 방향으로 5% 이상** 변한 칸. 오르면 ↑(연한 빨강), 내리면 ↓(연한 파랑) |
| 중단 의심 | 어느 소스에서든 광고 요청은 있는데 노출이 0인 칸. '주의'보다 먼저 표시. 기준일 칸이 그렇다면 애드유닛 이름 앞에도 표시 |
| 주간 평균 | 맨 아래에 애드유닛마다 이번 주·지난주 매출 평균(며칠치인지 함께 표시) |
| 접근 제한 | 로그인한 허용 계정만 조회. 화면에서 데이터를 고칠 수 없음(읽기 전용) |

용어: **애드유닛**은 앱의 광고 지면 하나(표의 한 열), **소스**는 성과 숫자를 따로 보여 주는 곳(Ad Manager, 소스 B, 소스 C)입니다.

범위 밖(만들지 않음): Ad Manager API 연동, CSV 업로드, 화면에서 값 입력·수정, 알림, 그래프. 자세한 범위와 성공 조건은 [docs/1_PRD.md](docs/1_PRD.md)에 있습니다.

## 3. APP 사용 방법

### 1) 로그인

배포 주소를 열면 로그인 화면이 나옵니다. 허용된 계정의 이메일과 비밀번호를 넣고 **로그인**을 누릅니다. 비밀번호는 8자 이상이며 대문자·소문자·숫자를 모두 포함해야 합니다.

![로그인 화면](docs/images/01-login.jpg)

### 2) 점검판 보기

로그인하면 기준일(데이터가 있는 가장 최근 날)과 기간, 애드유닛 수가 위에 나오고 그 아래에 매출 표가 나옵니다.

![점검판 전체](docs/images/02-board.jpg)

- 맨 위 범례: 빨강 `↑` = 주의(오름), 파랑 `↓` = 주의(내림), 어두운 빗금 `중단?` = 중단 의심, `–` = 데이터 없음
- 위 화면 예시(12/17 행): 커뮤니티 배너·보상형 광고는 `중단?`, 피드 네이티브는 `↑ $201`, 홈 하단 배너는 `↓ $192`
- 칸에 마우스를 올리면 정확한 값, 전날·전주 대비 변화율, 멈춘 소스 이름이 설명으로 나옵니다.
- 기준일 칸이 '주의'나 '중단 의심'이면 열 머리의 애드유닛 이름 앞에 ⚠·⛔가 붙습니다.

### 3) 주간 평균 보기

표를 아래로 내리면 맨 아래에 이번 주·지난주 평균 행이 있습니다. `$89 (5일)`은 5일치 평균이라는 뜻입니다.

![주간 평균 행](docs/images/03-board-averages.jpg)

### 4) 주의 애드유닛 먼저 보기

표 위의 **주의 먼저**를 누르면 기준일 칸이 '중단 의심' 또는 '주의'인 애드유닛이 앞(왼쪽)으로 옮겨집니다. **기본 순서**를 누르면 카테고리 → 페이지 → 이름 순으로 돌아갑니다. 기준일 칸에 판정이 없으면 순서가 바뀌지 않습니다.

### 5) 로그아웃

오른쪽 위 **로그아웃**을 누릅니다.

## 4. github 폴더 구조

```
ad-slot-status/
├─ README.md                  이 문서
├─ CLAUDE.md                  Claude Code 작업 규칙
├─ .mcp.json                  Supabase·Render MCP 설정
├─ package.json               최상위 패키지 설정
├─ front/                     화면 (빌드 없는 HTML·JavaScript)
│  ├─ index.html
│  ├─ app.js                  로그인, 표 그리기, 정렬
│  └─ style.css
├─ back/                      서버 (Node.js + Express)
│  ├─ .env.example            필요한 환경 변수 이름(값은 직접 입력)
│  ├─ src/
│  │  ├─ server.js            서버 시작, API 라우트
│  │  ├─ auth.js              토큰 확인, 허용 계정 검사
│  │  ├─ board.js             표 데이터 조립
│  │  ├─ judge.js             주의·중단 의심 판정, 주간 평균
│  │  └─ data/                데이터 읽기 (sqlite.js / supabase.js / index.js)
│  └─ test/judge.test.js      판정 로직 단위 테스트
├─ DB/
│  ├─ sqlite/schema.sql       1단계(내 PC) 스키마
│  ├─ supabase/migrations/    2단계(Postgres·RLS) 마이그레이션 2개
│  ├─ seed/                   가상 데이터 (seed.sql, 하루치 추가 add_day_*.sql, 생성 스크립트)
│  └─ scripts/reset-local.mjs 로컬 SQLite 다시 만들기
└─ docs/
   ├─ 1_PRD.md                무엇을, 어디까지
   ├─ 2_TECH_SPEC.md          어떻게
   ├─ 3_WORK_UNITS.md         작업 순서와 단위별 확인 방법
   ├─ 4_FINAL_CHECKLIST.md    확인 결과 기록
   ├─ README.md               문서 목록
   └─ images/                 README 캡처 이미지
```

## 구성

```
[브라우저] ──▶ [Render Web Service 하나]  화면(front/) + 서버 API(back/)
                    │
                    └──▶ [Supabase]  로그인(Auth) + DB(Postgres, RLS)
```

| 단계 | 화면·서버 | 데이터 | 로그인 |
|---|---|---|---|
| 1단계: 내 PC | Node 서버 하나 (`http://localhost:3000`) | SQLite 파일 | Supabase 클라우드 Auth |
| 2단계: 배포 | Render Web Service 하나 | Supabase Postgres + RLS | Supabase 클라우드 Auth (같은 프로젝트) |

## 실행 방법 (1단계, 내 PC)

Node 22.13 이상이 필요합니다. 저장소 최상위에서 실행합니다.

```powershell
node DB/scripts/reset-local.mjs     # dev.sqlite를 schema.sql + seed.sql로 다시 만듦
cd back; npm install; npm run dev   # http://localhost:3000 (화면 + API)
npm test                            # back/ 안에서: 판정 로직 단위 테스트
```

- `back/.env`가 필요합니다. 변수 이름은 `back/.env.example`을 보고, 값은 직접 넣습니다(커밋하지 않음).
- 하루치 추가 확인: `node DB/scripts/reset-local.mjs --add-day` 실행 뒤 새로고침 → 기준일이 12/18로 바뀝니다.

## 확인 결과

성공 조건 S1~S5, 차단 확인 5줄, 운영 전 보안 점검은 1단계(내 PC)와 2단계(배포 주소) 모두 통과했습니다. 근거는 [docs/4_FINAL_CHECKLIST.md](docs/4_FINAL_CHECKLIST.md)에 있습니다.

## 참고

공개 저장소이므로 실제 회사·앱·제휴사 이름, 애드유닛 코드, 지표는 쓰지 않고 모두 가상 값만 씁니다. 문서 읽는 순서는 [docs/README.md](docs/README.md)를 봅니다.
