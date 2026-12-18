// 1단계 DB(SQLite)를 만들거나 하루치를 더합니다. Node 내장 node:sqlite 사용.
//   node DB/scripts/reset-local.mjs             dev.sqlite를 지우고 schema.sql + seed.sql로 다시 만듦
//   node DB/scripts/reset-local.mjs --add-day   기존 dev.sqlite에 add_day_2026-12-18.sql을 넣음 (S5 확인용)
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = join(root, 'local', 'dev.sqlite');
const read = (...p) => readFileSync(join(root, ...p), 'utf8');

function open() {
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON');
  return db;
}

if (process.argv.includes('--add-day')) {
  if (!existsSync(dbPath)) {
    console.error('dev.sqlite가 없습니다. 먼저 --add-day 없이 실행하세요.');
    process.exit(1);
  }
  const db = open();
  db.exec('begin');
  try {
    db.exec(read('seed', 'add_day_2026-12-18.sql'));
    db.exec('commit');
  } catch (e) {
    db.exec('rollback');
    throw e;
  }
  db.close();
  console.log('2026-12-18 하루치를 넣었습니다.');
} else {
  mkdirSync(dirname(dbPath), { recursive: true });
  for (const suffix of ['', '-wal', '-shm', '-journal']) rmSync(dbPath + suffix, { force: true });
  const db = open();
  db.exec('begin');
  try {
    db.exec(read('sqlite', 'schema.sql'));
    db.exec(read('seed', 'seed.sql'));
    db.exec('commit');
  } catch (e) {
    db.exec('rollback');
    throw e;
  }
  db.close();
  console.log('DB/local/dev.sqlite를 새로 만들었습니다.');
}
