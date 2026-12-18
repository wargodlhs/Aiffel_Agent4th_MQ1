// 토큰 확인 미들웨어 (Supabase Auth). 토큰·이메일은 로그에 남기지 않습니다.
import { createClient } from '@supabase/supabase-js';

export function createAuth({ supabaseUrl, publishableKey, data }) {
  const supabase = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return async function requireViewer(req, res, next) {
    const header = req.get('authorization') ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match) return res.status(401).json({ error: 'unauthenticated' });
    const token = match[1].trim();

    let user = null;
    try {
      const { data: result, error } = await supabase.auth.getUser(token);
      if (!error) user = result?.user ?? null;
    } catch {
      user = null;
    }
    if (!user) return res.status(401).json({ error: 'unauthenticated' });

    if (!(await data.isViewer(user, token))) return res.status(403).json({ error: 'forbidden' });

    req.user = user;
    req.token = token;
    next();
  };
}
