// 화면(front/)과 API를 같은 주소에서 제공하는 Express 서버 (명세 5절)
import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAuth } from './auth.js';
import { buildBoard } from './board.js';
import { loadData } from './data/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const backDir = resolve(here, '..');
const frontDir = resolve(backDir, '..', 'front');

// back/.env가 있으면 읽음 (Render에서는 환경 변수를 직접 넣으므로 파일이 없어도 됨)
try {
  process.loadEnvFile(resolve(backDir, '.env'));
} catch {
  /* .env 없음 */
}

const env = process.env;

// SQLite 모드는 1단계(내 PC) 전용: Render에서는 시작하지 않음 (명세 4.3)
if (env.RENDER && env.DATA_SOURCE === 'sqlite') {
  console.error('Render에서는 DATA_SOURCE=sqlite로 시작할 수 없습니다. DATA_SOURCE=supabase로 설정하세요.');
  process.exit(1);
}
for (const name of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']) {
  if (!env[name]) {
    console.error(`환경 변수 ${name}가 없습니다.`);
    process.exit(1);
  }
}

const data = await loadData(env);
const requireViewer = createAuth({
  supabaseUrl: env.SUPABASE_URL,
  publishableKey: env.SUPABASE_PUBLISHABLE_KEY,
  data,
});

const app = express();
app.disable('x-powered-by');

app.get('/api/health', (req, res) => res.json({ ok: true }));

// 공개 값만 화면에 전달 (서비스 롤 키 등은 서버에도 없음)
app.get('/api/config', (req, res) =>
  res.json({ supabaseUrl: env.SUPABASE_URL, supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY }),
);

app.get('/api/board', requireViewer, async (req, res) => {
  res.json(await buildBoard(data, req.token));
});

// 화면이 쓰는 supabase-js 브라우저용 파일 (외부 CDN을 쓰지 않음)
app.get('/vendor/supabase.js', (req, res) =>
  res.sendFile(resolve(backDir, 'node_modules/@supabase/supabase-js/dist/umd/supabase.js')),
);

app.use(express.static(frontDir));

// 처리하지 못한 오류: 내용(토큰·이메일이 섞일 수 있음)은 로그에 남기지 않음
app.use((err, req, res, next) => {
  console.error('요청 처리 중 오류:', err?.name ?? 'Error');
  res.status(500).json({ error: 'server_error' });
});

const port = Number(env.PORT ?? 3000);
app.listen(port, () => console.log(`http://localhost:${port} (DATA_SOURCE=${env.DATA_SOURCE})`));
