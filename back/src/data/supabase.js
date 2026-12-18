// 2단계 데이터: Supabase Postgres. 로그인한 사용자의 토큰으로 조회하므로 RLS가 DB에서 접근을 막습니다.
// 서비스 롤 키는 쓰지 않습니다. (명세 4.4, 12절)
import { createClient } from '@supabase/supabase-js';

export function createSupabaseData(env) {
  // 요청마다 그 사용자의 토큰을 실어 보내는 클라이언트
  const clientFor = (token) =>
    createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

  // 조회 오류는 내용(토큰이 섞일 수 있음)을 싣지 않고 고정 문구로 던짐 → 서버가 500 처리
  const must = ({ data, error }) => {
    if (error) throw new Error(`Supabase 조회 실패 (${error.code ?? 'unknown'})`);
    return data;
  };

  return {
    // 열람 허용 여부: DB의 is_viewer() 함수가 판단 (app_viewers 허용 목록)
    async isViewer(user, token) {
      return must(await clientFor(token).rpc('is_viewer')) === true;
    },
    async getBaseDate(token) {
      const rows = must(
        await clientFor(token).from('unit_daily_totals').select('stat_date').order('stat_date', { ascending: false }).limit(1),
      );
      return rows[0]?.stat_date ?? null;
    },
    async getAdUnits(token) {
      return must(await clientFor(token).from('ad_units').select('*'));
    },
    async getTotals(from, to, token) {
      return must(
        await clientFor(token).from('unit_daily_totals').select('*').gte('stat_date', from).lte('stat_date', to),
      );
    },
  };
}
