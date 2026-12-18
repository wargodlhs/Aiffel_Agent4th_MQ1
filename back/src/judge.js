// 판정·주간 평균 (명세 6절). DB·네트워크를 모르는 순수 함수.
// 날짜는 'YYYY-MM-DD' 문자열, 계산은 UTC 기준.
//
// 입력 days: { '2026-12-17': { revenue: 95.2, stoppedSources: ['소스 B'] }, ... }
//   - 그 애드유닛의 날짜별 합계. 줄이 없는 날은 키가 없음
//   - stoppedSources: 그날 '요청 > 0 이고 노출 0'인 소스 이름 (없으면 [])

const THRESHOLD = 0.05;
const DAY_MS = 86400000;

export const addDays = (date, n) => new Date(Date.parse(date + 'T00:00:00Z') + n * DAY_MS).toISOString().slice(0, 10);
const weekday = (date) => new Date(Date.parse(date + 'T00:00:00Z')).getUTCDay(); // 0=일

// 기준일까지 최근 n일 (오래된 날짜부터)
export function recentDates(baseDate, n = 14) {
  return Array.from({ length: n }, (_, i) => addDays(baseDate, i - (n - 1)));
}

// 변화율 = (오늘 − 비교) ÷ 비교. 반올림하지 않은 값.
export function changeRate(today, base) {
  if (base === undefined || base === null) return null; // 비교 데이터 없음
  if (base === 0) return today === 0 ? 0 : Infinity; // 0 → 양수는 +무한대
  return (today - base) / base;
}

const bigEnough = (rate) => Math.abs(rate) >= THRESHOLD; // 정확히 5%도 포함
const toPct = (rate) => (rate === null || !Number.isFinite(rate) ? null : Math.round(rate * 1000) / 10);

export function judgeCell(days, date) {
  const today = days[date];
  if (!today) return { date, revenue: null, status: 'no_data', dodPct: null, wowPct: null, stoppedSources: [] };

  const base = { date, revenue: Math.round(today.revenue * 100) / 100 };
  const stopped = today.stoppedSources ?? [];
  if (stopped.length > 0) return { ...base, status: 'stopped', dodPct: null, wowPct: null, stoppedSources: [...stopped] };

  const prev = days[addDays(date, -1)];
  const week = days[addDays(date, -7)];
  if (!prev || !week) return { ...base, status: 'no_compare', dodPct: null, wowPct: null, stoppedSources: [] };

  const dod = changeRate(today.revenue, prev.revenue);
  const wow = changeRate(today.revenue, week.revenue);
  let status = 'normal';
  if (bigEnough(dod) && bigEnough(wow) && Math.sign(dod) === Math.sign(wow)) {
    status = dod > 0 ? 'warn_up' : 'warn_down';
  }
  return { ...base, status, dodPct: toPct(dod), wowPct: toPct(wow), stoppedSources: [] };
}

function average(days, start, end) {
  let sum = 0;
  let count = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (days[d]) {
      sum += days[d].revenue;
      count += 1;
    }
  }
  return count === 0 ? null : { value: Math.round((sum / count) * 100) / 100, days: count };
}

// 이번 주 = 기준일이 속한 주의 월요일 ~ 기준일, 지난주 = 그 앞 월~일
export function weeklyAverages(days, baseDate) {
  const sinceMonday = (weekday(baseDate) + 6) % 7;
  const thisStart = addDays(baseDate, -sinceMonday);
  const lastStart = addDays(thisStart, -7);
  const lastEnd = addDays(thisStart, -1);
  return {
    thisWeek: { start: thisStart, end: baseDate },
    lastWeek: { start: lastStart, end: lastEnd },
    thisWeekAvg: average(days, thisStart, baseDate),
    lastWeekAvg: average(days, lastStart, lastEnd),
  };
}

// 애드유닛 한 행분: 칸, 행 상태, 주간 평균
export function judgeUnit(days, dates, baseDate) {
  const cells = dates.map((d) => judgeCell(days, d));
  const baseCell = cells.find((c) => c.date === baseDate) ?? judgeCell(days, baseDate);
  const flagged = ['stopped', 'warn_up', 'warn_down'].includes(baseCell.status);
  const { thisWeekAvg, lastWeekAvg } = weeklyAverages(days, baseDate);
  return { cells, rowStatus: flagged ? baseCell.status : null, thisWeekAvg, lastWeekAvg };
}
