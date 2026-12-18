import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changeRate, judgeCell, judgeUnit, weeklyAverages, recentDates } from '../src/judge.js';

// 2026-12-17(목)을 기준일로 쓴다. 전날 12-16, 전주 같은 요일 12-10.
const D = '2026-12-17';
const PREV = '2026-12-16';
const WEEK = '2026-12-10';
const day = (revenue, stoppedSources = []) => ({ revenue, stoppedSources });

test('변화율: 비교값 0 규칙', () => {
  assert.equal(changeRate(100, undefined), null); // 비교 데이터 없음
  assert.equal(changeRate(0, 0), 0); // 0 → 0 은 0%
  assert.equal(changeRate(10, 0), Infinity); // 0 → 양수는 +무한대
  assert.equal(changeRate(105, 100), 0.05);
});

test('전날·전주 모두 +5% → warn_up', () => {
  const days = { [D]: day(210), [PREV]: day(200), [WEEK]: day(200) };
  const c = judgeCell(days, D);
  assert.equal(c.status, 'warn_up');
  assert.equal(c.dodPct, 5);
  assert.equal(c.wowPct, 5);
});

test('정확히 −5% → warn_down', () => {
  const days = { [D]: day(95), [PREV]: day(100), [WEEK]: day(100) };
  assert.equal(judgeCell(days, D).status, 'warn_down');
});

test('한쪽만 5% 이상 → normal', () => {
  const days = { [D]: day(110), [PREV]: day(100), [WEEK]: day(108) }; // +10%, +1.9%
  assert.equal(judgeCell(days, D).status, 'normal');
});

test('전날 +8%, 전주 −6% (방향이 반대) → normal', () => {
  const days = { [D]: day(108), [PREV]: day(100), [WEEK]: day(108 / 0.94) };
  const c = judgeCell(days, D);
  assert.equal(c.status, 'normal');
  assert.ok(c.dodPct > 0 && c.wowPct < 0);
});

test('요청>0·노출 0 + 변화 큰 날 → stopped (주의보다 먼저)', () => {
  const days = { [D]: day(0, ['Ad Manager']), [PREV]: day(100), [WEEK]: day(100) }; // −100%
  const c = judgeCell(days, D);
  assert.equal(c.status, 'stopped');
  assert.deepEqual(c.stoppedSources, ['Ad Manager']);
});

test('소스 하나만 노출 0 → stopped + 그 소스 이름', () => {
  const days = { [D]: day(100, ['소스 B']), [PREV]: day(100), [WEEK]: day(100) };
  const c = judgeCell(days, D);
  assert.equal(c.status, 'stopped');
  assert.deepEqual(c.stoppedSources, ['소스 B']);
});

test('stopped는 비교 데이터가 없어도 stopped', () => {
  const c = judgeCell({ [D]: day(0, ['소스 C']) }, D);
  assert.equal(c.status, 'stopped');
});

test('전날 또는 전주 데이터 없음 → no_compare', () => {
  assert.equal(judgeCell({ [D]: day(100), [WEEK]: day(100) }, D).status, 'no_compare'); // 전날 없음
  assert.equal(judgeCell({ [D]: day(100), [PREV]: day(100) }, D).status, 'no_compare'); // 전주 없음
});

test('그날 데이터 없음 → no_data', () => {
  const c = judgeCell({ [PREV]: day(100) }, D);
  assert.equal(c.status, 'no_data');
  assert.equal(c.revenue, null);
});

test('비교값 0: 0 → 0 은 normal, 0 → 양수는 warn_up', () => {
  assert.equal(judgeCell({ [D]: day(0), [PREV]: day(0), [WEEK]: day(0) }, D).status, 'normal');
  const c = judgeCell({ [D]: day(10), [PREV]: day(0), [WEEK]: day(0) }, D);
  assert.equal(c.status, 'warn_up');
  assert.equal(c.dodPct, null); // 무한대는 화면용 숫자로 못 보냄
});

test('표 밖 날짜(14일 이전)의 데이터도 비교에 쓴다', () => {
  // 기준일 12-17 표의 첫날은 12-04. 12-04의 전주는 11-27.
  const days = { '2026-12-04': day(120), '2026-12-03': day(100), '2026-11-27': day(100) };
  assert.equal(judgeCell(days, '2026-12-04').status, 'warn_up');
});

test('주간 평균: 이번 주(월~기준일)·지난주(월~일)와 데이터 있는 날 수', () => {
  const days = {
    '2026-12-07': day(100), '2026-12-08': day(100), '2026-12-10': day(130), // 지난주: 3일(9, 11~13 없음)
    '2026-12-14': day(50), '2026-12-16': day(70), '2026-12-17': day(0, ['소스 B']), // 이번 주: 3일, 0 매출 날 포함
    '2026-12-13': day(60),
  };
  const w = weeklyAverages(days, '2026-12-17');
  assert.deepEqual(w.thisWeek, { start: '2026-12-14', end: '2026-12-17' });
  assert.deepEqual(w.lastWeek, { start: '2026-12-07', end: '2026-12-13' });
  assert.deepEqual(w.thisWeekAvg, { value: 40, days: 3 });
  assert.deepEqual(w.lastWeekAvg, { value: 97.5, days: 4 });
});

test('주간 평균: 기준일이 일요일이면 이번 주는 7일 범위', () => {
  const w = weeklyAverages({}, '2026-12-13');
  assert.deepEqual(w.thisWeek, { start: '2026-12-07', end: '2026-12-13' });
  assert.deepEqual(w.lastWeek, { start: '2026-11-30', end: '2026-12-06' });
});

test('주간 평균: 데이터가 하나도 없으면 null', () => {
  const w = weeklyAverages({}, D);
  assert.equal(w.thisWeekAvg, null);
  assert.equal(w.lastWeekAvg, null);
});

test('recentDates: 기준일까지 14일', () => {
  const dates = recentDates(D);
  assert.equal(dates.length, 14);
  assert.equal(dates[0], '2026-12-04');
  assert.equal(dates[13], D);
});

test('judgeUnit: 행 상태는 기준일 칸이 warn·stopped일 때만', () => {
  const dates = recentDates(D);
  const days = {};
  for (const d of dates) days[d] = day(100);
  days['2026-11-27'] = day(100);
  assert.equal(judgeUnit(days, dates, D).rowStatus, null);

  days[D] = day(80); // 전날·전주 대비 −20%
  const u = judgeUnit(days, dates, D);
  assert.equal(u.rowStatus, 'warn_down');
  assert.equal(u.cells.length, 14);

  days[D] = day(0, ['소스 B']);
  assert.equal(judgeUnit(days, dates, D).rowStatus, 'stopped');
});

test('judgeUnit: 지난 날짜가 주의여도 기준일이 정상이면 행 상태 없음', () => {
  const dates = recentDates(D);
  const days = {};
  for (const d of dates) days[d] = day(100);
  days['2026-11-27'] = day(100);
  days['2026-12-03'] = day(100); // 12-10의 전주
  days['2026-12-10'] = day(88); // 지난 날짜 −12%
  const u = judgeUnit(days, dates, D);
  assert.equal(u.cells.find((c) => c.date === '2026-12-10').status, 'warn_down');
  assert.equal(u.rowStatus, null);
});
