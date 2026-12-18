// /api/board: 조회 → 판정 → 응답 조립 (명세 5절)
import { addDays, judgeUnit, recentDates, weeklyAverages } from './judge.js';

const STOP_FLAGS = [
  ['admanager_stopped', 'Ad Manager'],
  ['source_b_stopped', '소스 B'],
  ['source_c_stopped', '소스 C'],
];

const byKo = (a, b) => a.localeCompare(b, 'ko');

export async function buildBoard(data, token) {
  const baseDate = await data.getBaseDate(token);
  const units = await data.getAdUnits(token);
  if (!baseDate) return { baseDate: null, dates: [], thisWeek: null, lastWeek: null, rows: [] };

  // 14일 표 + 첫날의 전주 같은 요일 비교 + 지난주 월요일을 모두 덮는 범위
  const totals = await data.getTotals(addDays(baseDate, -20), baseDate, token);

  const daysByUnit = new Map();
  for (const t of totals) {
    if (!daysByUnit.has(t.ad_unit_code)) daysByUnit.set(t.ad_unit_code, {});
    daysByUnit.get(t.ad_unit_code)[t.stat_date] = {
      revenue: Number(t.revenue_usd),
      stoppedSources: STOP_FLAGS.filter(([col]) => Number(t[col]) > 0).map(([, name]) => name),
    };
  }

  const dates = recentDates(baseDate);
  const rows = [...units]
    .sort((a, b) => byKo(a.category, b.category) || byKo(a.page, b.page) || byKo(a.name, b.name))
    .map((u) => {
      const j = judgeUnit(daysByUnit.get(u.ad_unit_code) ?? {}, dates, baseDate);
      return {
        adUnitCode: u.ad_unit_code,
        category: u.category,
        page: u.page,
        name: u.name,
        platform: u.platform,
        adFormat: u.ad_format,
        cells: j.cells,
        rowStatus: j.rowStatus,
        thisWeekAvg: j.thisWeekAvg,
        lastWeekAvg: j.lastWeekAvg,
      };
    });

  // 주간 범위는 모든 행이 같으므로 한 번만 보냄
  const { thisWeek, lastWeek } = weeklyAverages({}, baseDate);
  return { baseDate, dates, thisWeek, lastWeek, rows };
}
