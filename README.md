# 앱 광고 지면 상태 점검판

여러 소스(Ad Manager, 소스 B, 소스 C)의 매출을 애드유닛 단위로 자동으로 합쳐, **일자 × 애드유닛 매출 표(최근 14일)** 한 장으로 보여 주는 점검 화면입니다. 전날·전주 같은 요일 대비 모두 같은 방향으로 5% 이상 변한 칸에는 '주의'(↑/↓)가, 요청은 있는데 노출이 0인 칸에는 '중단 의심'이 뜹니다. 내 계정으로 로그인해야만 볼 수 있습니다.

| 날짜 | ⚠ 홈 하단 배너 | 상세 전면 | … |
|---|---|---|---|
| 12/17 목 | ↓ $95 | $258 | … |
| 12/16 수 | $120 | $262 | … |
| … | … | … | … |
| 이번 주 평균 | $110 (4일) | $252 (4일) | … |
| 지난주 평균 | $121 (7일) | $247 (7일) | … |

열은 애드유닛(맨 위에 카테고리 → 페이지 → 애드유닛 이름), 행은 기준일부터 거슬러 올라가는 최근 14일입니다.

> MVP(1단계 내 PC, 2단계 Render 배포)를 구현하고 확인을 마쳤습니다. 로그인한 허용 계정만 볼 수 있습니다. 확인 결과는 [docs/4_FINAL_CHECKLIST.md](docs/4_FINAL_CHECKLIST.md)에 있습니다.

## 문서

| 순서 | 문서 | 내용 |
|---|---|---|
| 1 | [docs/1_PRD.md](docs/1_PRD.md) | 무엇을, 누구를 위해, 어디까지 만드는지 |
| 2 | [docs/2_TECH_SPEC.md](docs/2_TECH_SPEC.md) | 어떻게 만드는지 (구성, DB, API, 판정, 보안) |
| 3 | [docs/3_WORK_UNITS.md](docs/3_WORK_UNITS.md) | 어떤 순서로 만드는지 (U1~U10, 플랜 B) |
| 4 | [docs/4_FINAL_CHECKLIST.md](docs/4_FINAL_CHECKLIST.md) | 확인 결과를 적는 표 |
| 5 | [README.md](README.md) | 이 문서 |

문서가 서로 어긋나면 PRD → 기술명세서 → 작업 단위 순으로 따릅니다. Claude Code 작업 규칙은 [CLAUDE.md](CLAUDE.md)에 있습니다.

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

Docker는 쓰지 않습니다. 화면은 빌드 없는 HTML·JavaScript이고, 서버는 Node.js + Express입니다.

## 실행 방법 (1단계, 내 PC)

Node 22.13 이상이 필요합니다. 저장소 최상위에서 실행합니다.

```powershell
node DB/scripts/reset-local.mjs     # dev.sqlite를 schema.sql + seed.sql로 다시 만듦
cd back; npm install; npm run dev   # http://localhost:3000 (화면 + API)
npm test                            # back/ 안에서: 판정 로직 단위 테스트
```

- `back/.env`가 필요합니다. 변수 이름은 `back/.env.example`을 보고, 값은 직접 넣습니다(커밋하지 않음).
- 하루치 추가 확인(S5): `node DB/scripts/reset-local.mjs --add-day` 실행 뒤 새로고침 → 기준일이 12/18로 바뀝니다.

## 배포 주소

https://ad-slot-status.onrender.com

Render 무료 서비스라 15분 동안 요청이 없으면 잠들고, 다음 첫 접속은 1분 가까이 걸릴 수 있습니다. 로그인은 허용된 계정만 되며, 허용되지 않은 계정은 "이 계정은 볼 권한이 없습니다"가 나옵니다.

## 참고

공개 저장소이므로 실제 회사·앱·제휴사 이름, 애드유닛 코드, 지표는 쓰지 않고 모두 가상 값만 씁니다(예: `/0000/app_a/home_banner`).
