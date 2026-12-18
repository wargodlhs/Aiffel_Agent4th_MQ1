// DATA_SOURCE에 맞는 파일만 불러옵니다. (supabase 모드에서는 node:sqlite를 불러오지 않음)
// 두 구현은 같은 함수 모양을 내보냅니다:
//   isViewer(user, token)        → boolean   열람 허용 여부
//   getBaseDate(token)           → 'YYYY-MM-DD' | null   데이터가 있는 가장 최근 날
//   getAdUnits(token)            → ad_units 행 배열
//   getTotals(from, to, token)   → unit_daily_totals 행 배열 (from~to 포함)
export async function loadData(env = process.env) {
  const source = env.DATA_SOURCE;
  if (source === 'sqlite') return (await import('./sqlite.js')).createSqliteData(env);
  if (source === 'supabase') return (await import('./supabase.js')).createSupabaseData(env);
  throw new Error(`DATA_SOURCE는 sqlite 또는 supabase여야 합니다 (현재: ${source ?? '없음'})`);
}
