// 1단계 데이터: 내 PC의 SQLite 파일. 읽기 전용으로 엽니다.
import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const backDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function createSqliteData(env) {
  const dbPath = resolve(backDir, env.SQLITE_PATH ?? '../DB/local/dev.sqlite');
  if (!existsSync(dbPath)) {
    throw new Error('SQLite 파일이 없습니다. 먼저 node DB/scripts/reset-local.mjs 를 실행하세요.');
  }
  const viewerEmail = (env.LOCAL_VIEWER_EMAIL ?? '').trim().toLowerCase();

  // 매 요청마다 열고 닫아 add-day·reset으로 파일이 바뀌어도 최신 값을 읽음
  const withDb = (fn) => {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      return fn(db);
    } finally {
      db.close();
    }
  };

  return {
    // 1단계 열람 허용: 로그인한 이메일이 LOCAL_VIEWER_EMAIL과 같을 때만 (명세 4.3)
    async isViewer(user) {
      return viewerEmail !== '' && (user?.email ?? '').trim().toLowerCase() === viewerEmail;
    },
    async getBaseDate() {
      return withDb((db) => db.prepare('select max(stat_date) as d from unit_daily_totals').get().d ?? null);
    },
    async getAdUnits() {
      return withDb((db) => db.prepare('select * from ad_units').all());
    },
    async getTotals(from, to) {
      return withDb((db) =>
        db.prepare('select * from unit_daily_totals where stat_date >= ? and stat_date <= ?').all(from, to),
      );
    },
  };
}
