// 가상 데이터 생성기 (명세 9절). 난수를 쓰지 않아 몇 번을 돌려도 같은 파일이 나옵니다.
// 사용: node DB/seed/generate-seed.mjs   → DB/seed/seed.sql, DB/seed/add_day_2026-12-18.sql
// 모든 이름·코드·값은 가상입니다.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const START = '2026-11-16';
const BASE_DAY = '2026-12-17';
const ADD_DAY = '2026-12-18';

const dayMs = 86400000;
const toMs = (d) => Date.parse(d + 'T00:00:00Z');
const toStr = (ms) => new Date(ms).toISOString().slice(0, 10);
const addDays = (d, n) => toStr(toMs(d) + n * dayMs);
const dayIndex = (d) => Math.round((toMs(d) - toMs(START)) / dayMs);
const dow = (d) => new Date(toMs(d)).getUTCDay(); // 0=일

// 요일 계수 (월~일). 화요일은 낮고 주말은 낮은 편
const WEEKDAY = { 1: 1.0, 2: 0.93, 3: 1.0, 4: 1.0, 5: 1.0, 6: 0.95, 0: 0.88 };
const ECPM = { 배너: 1.2, 전면: 8, 보상형: 12, 네이티브: 3.5, '앱 오프닝': 9 };
const SHOW_RATE = 0.92; // 노출 ÷ 응답
const FILL_RATE = 0.85; // 응답 ÷ 요청

const SOURCES = [
  { key: 'admanager', table: 'stats_admanager' },
  { key: 'source_b', table: 'stats_source_b' },
  { key: 'source_c', table: 'stats_source_c' },
];

// base: 소스별 하루 기본 매출(USD). 키가 없는 소스에는 이 애드유닛이 없음
const UNITS = [
  { code: '/0000/app_a/home_banner', category: '콘텐츠', page: '홈', name: '홈 하단 배너', platform: 'Android', format: '배너', base: { admanager: 150, source_b: 45, source_c: 30 }, from: START },
  { code: '/0000/app_a/home_appopen', category: '콘텐츠', page: '홈', name: '앱 오프닝', platform: 'iOS', format: '앱 오프닝', base: { admanager: 90, source_c: 25 }, from: '2026-12-12' },
  { code: '/0000/app_a/detail_interstitial', category: '콘텐츠', page: '상세', name: '상세 전면', platform: 'Android', format: '전면', base: { admanager: 200, source_b: 60 }, from: START },
  { code: '/0000/app_a/detail_rewarded', category: '콘텐츠', page: '상세', name: '보상형 광고', platform: 'iOS', format: '보상형', base: { admanager: 120, source_b: 40, source_c: 20 }, from: START },
  { code: '/0000/app_a/feed_native', category: '커뮤니티', page: '피드', name: '피드 네이티브', platform: 'Android', format: '네이티브', base: { admanager: 110, source_b: 35, source_c: 22 }, from: START },
  { code: '/0000/app_a/board_banner', category: '커뮤니티', page: '게시판', name: '커뮤니티 배너', platform: 'iOS', format: '배너', base: { admanager: 110, source_b: 30 }, from: START },
  { code: '/0000/app_a/board_interstitial', category: '커뮤니티', page: '게시판', name: '게시판 전면', platform: 'Android', format: '전면', base: { admanager: 130 }, from: START },
  { code: '/0000/app_a/my_banner', category: '마이', page: '마이페이지', name: '마이 배너', platform: 'Android', format: '배너', base: { admanager: 70, source_b: 20 }, from: START },
  { code: '/0000/app_a/my_interstitial', category: '마이', page: '마이페이지', name: '마이 전면', platform: 'iOS', format: '전면', base: { admanager: 95, source_c: 28 }, from: START, to: '2026-12-15' },
  { code: '/0000/app_a/settings_native', category: '마이', page: '설정', name: '설정 네이티브', platform: 'iOS', format: '네이티브', base: { admanager: 60, source_b: 18 }, from: START },
];
// 소스 B는 7개, 소스 C는 5개 애드유닛에 있음 (위 base 키 기준)

const r2 = (x) => Math.round(x * 100) / 100;

// 소스별 '정상' 매출
function normalRevenue(unit, ui, src, si, date) {
  const jit = ((((ui * 7 + si * 13 + dayIndex(date) * 17) % 11) - 5) / 5) * 0.012;
  return r2(unit.base[src.key] * WEEKDAY[dow(date)] * (1 + jit));
}
const normalTotal = (unit, ui, date) =>
  SOURCES.reduce((sum, s, si) => (unit.base[s.key] ? sum + normalRevenue(unit, ui, s, si, date) : sum), 0);

// 매출 → 요청·응답·노출
function counts(revenue, format) {
  const impressions = Math.round((revenue / ECPM[format]) * 1000);
  const responses = Math.ceil(impressions / SHOW_RATE);
  const adRequests = Math.ceil(responses / FILL_RATE);
  return { adRequests, responses, impressions };
}

const idx = (code) => UNITS.findIndex((u) => u.code === code);
const U = (code) => UNITS[idx(code)];

// ── 케이스별 조정 (명세 9절) ──────────────────────────────────────
// 1) 단순 배수: 그날 그 애드유닛의 모든 소스 매출에 곱함
const multipliers = {
  '/0000/app_a/home_banner': { '2026-12-17': 0.85 },      // 기준일 하락 약 −15%
  '/0000/app_a/feed_native': { '2026-12-17': 1.2 },       // 기준일 상승 약 +20%
  '/0000/app_a/detail_interstitial': { '2026-12-10': 0.88 }, // 지난 날짜 주의 −12%
};
// 2) 합계가 목표값이 되도록 배수를 계산: [날짜, 목표 합계를 만드는 함수]
function totalTargets() {
  const t = {};
  // 한쪽만 변화 (마이 배너): 12/16은 전날 대비 +10%, 전주(12/9) 대비 +2%
  {
    const code = '/0000/app_a/my_banner', ui = idx(code), u = UNITS[ui];
    const t16 = normalTotal(u, ui, '2026-12-09') * 1.02;
    const t15 = t16 / 1.10;
    t[code] = { '2026-12-16': t16, '2026-12-15': t15 };
  }
  // 방향이 반대 (상세 전면): 12/14는 전날 대비 +8%, 전주(12/7) 대비 −6%
  {
    const code = '/0000/app_a/detail_interstitial', ui = idx(code), u = UNITS[ui];
    const t14 = normalTotal(u, ui, '2026-12-07') * 0.94;
    const t13 = t14 / 1.08;
    t[code] = { '2026-12-14': t14, '2026-12-13': t13 };
  }
  return t;
}
const totalTarget = totalTargets();

// 3) 정확히 5% (커뮤니티 배너): 12/15는 전날(12/14)·전주(12/8) 대비 모두 정확히 −5.0%
//    부동소수점 오차가 없도록 12/8·12/14·12/15 매출을 정수 달러로 둠 (12/8은 12/14와 같은 값)
const exact5 = (() => {
  const code = '/0000/app_a/board_banner', ui = idx(code), u = UNITS[ui];
  const T = Math.round(normalTotal(u, ui, '2026-12-14') / 20) * 20; // 20의 배수 → 0.95T도 정수
  const bInt = Math.round(normalRevenue(u, ui, SOURCES[1], 1, '2026-12-14'));
  const down = T * 0.95;
  const bDown = Math.round(bInt * 0.95);
  return {
    code,
    values: {
      '2026-12-08': { admanager: T - bInt, source_b: bInt },
      '2026-12-14': { admanager: T - bInt, source_b: bInt },
      '2026-12-15': { admanager: down - bDown, source_b: bDown },
    },
  };
})();

// 4) 중단 의심: 노출·매출 0, 요청은 정상
const stoppedCells = new Set([
  '/0000/app_a/detail_rewarded|2026-12-17|admanager',
  '/0000/app_a/detail_rewarded|2026-12-17|source_b',
  '/0000/app_a/detail_rewarded|2026-12-17|source_c',
  '/0000/app_a/board_banner|2026-12-17|source_b',
]);

// 줄이 아예 없는 날(새 애드유닛, 끊긴 애드유닛)
function hasRows(unit, date) {
  if (date < unit.from) return false;
  if (unit.to && date > unit.to) return false;
  return true;
}

function rowFor(unit, ui, src, si, date) {
  if (!unit.base[src.key] || !hasRows(unit, date)) return null;
  const normal = normalRevenue(unit, ui, src, si, date);
  let revenue = normal;
  const m = multipliers[unit.code]?.[date];
  if (m) revenue = r2(normal * m);
  const tgt = totalTarget[unit.code]?.[date];
  if (tgt) revenue = r2(normal * (tgt / normalTotal(unit, ui, date)));
  if (exact5.code === unit.code && exact5.values[date]?.[src.key] !== undefined) revenue = exact5.values[date][src.key];

  const c = counts(revenue, unit.format);
  if (stoppedCells.has(`${unit.code}|${date}|${src.key}`)) {
    const n = counts(normal, unit.format); // 요청은 정상 값
    return { date, code: unit.code, adRequests: n.adRequests, responses: 0, impressions: 0, revenue: 0 };
  }
  return { date, code: unit.code, adRequests: c.adRequests, responses: c.responses, impressions: c.impressions, revenue };
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const num = (x) => String(x);

function insertFor(table, rows) {
  if (rows.length === 0) return '';
  const lines = rows.map(
    (r) => `  (${q(r.date)}, ${q(r.code)}, ${r.adRequests}, ${r.responses}, ${r.impressions}, ${num(r.revenue)})`,
  );
  return `insert into ${table} (stat_date, ad_unit_code, ad_requests, responses, impressions, revenue_usd) values\n${lines.join(',\n')};\n`;
}

function rowsFor(src, si, from, to) {
  const rows = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    UNITS.forEach((u, ui) => {
      const row = rowFor(u, ui, src, si, d);
      if (row) rows.push(row);
    });
  }
  return rows;
}

// ── seed.sql ─────────────────────────────────────────────────────
let seed = '-- 가상 데이터. DB/seed/generate-seed.mjs가 만든 파일이므로 직접 고치지 않습니다.\n';
seed += `-- 기간 ${START} ~ ${BASE_DAY}. SQLite·Postgres 공용 문법.\n\n`;
seed += 'insert into ad_units (ad_unit_code, category, page, name, platform, ad_format) values\n';
seed += UNITS.map((u) => `  (${q(u.code)}, ${q(u.category)}, ${q(u.page)}, ${q(u.name)}, ${q(u.platform)}, ${q(u.format)})`).join(',\n') + ';\n\n';
SOURCES.forEach((s, si) => {
  seed += insertFor(s.table, rowsFor(s, si, START, BASE_DAY)) + '\n';
});
writeFileSync(join(here, 'seed.sql'), seed.trimEnd() + '\n', 'utf8');

// ── add_day_2026-12-18.sql (PRD S5 확인용 하루치) ────────────────
let add = `-- PRD S5 확인용: ${ADD_DAY} 하루치. DB/seed/generate-seed.mjs가 만든 파일입니다.\n\n`;
SOURCES.forEach((s, si) => {
  add += insertFor(s.table, rowsFor(s, si, ADD_DAY, ADD_DAY)) + '\n';
});
writeFileSync(join(here, `add_day_${ADD_DAY}.sql`), add.trimEnd() + '\n', 'utf8');

console.log('seed.sql, add_day_2026-12-18.sql 생성 완료');
