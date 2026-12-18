// 점검판 화면: 로그인 → /api/board → 표. 화면에는 입력·수정 기능이 없습니다.
// 서버가 준 값은 textContent로만 넣습니다.
(() => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const views = { login: $('login-view'), board: $('board-view') };
  let client = null;
  let board = null;
  let sortMode = 'default';

  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const parts = (iso) => iso.split('-').map(Number);
  const weekday = (iso) => WEEKDAYS[new Date(Date.UTC(...[parts(iso)[0], parts(iso)[1] - 1, parts(iso)[2]])).getUTCDay()];
  const shortDate = (iso) => `${parts(iso)[1]}/${parts(iso)[2]}`;

  const money = (v) => '$' + Math.round(v).toLocaleString('en-US');
  const moneyExact = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pct = (v) => (v === null ? null : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}%`);

  function show(name) {
    views.login.hidden = name !== 'login';
    views.board.hidden = name !== 'board';
    $('logout').hidden = name === 'login';
  }

  function setLoginMessage(text, info = false) {
    const box = $('login-message');
    box.hidden = !text;
    box.textContent = text ?? '';
    box.classList.toggle('info', info);
  }

  function setBoardStatus(text, isError = false) {
    const box = $('board-status');
    box.textContent = text;
    box.classList.toggle('error', isError);
    box.hidden = !text;
  }

  // ── 로그인 ────────────────────────────────────────────────
  async function submitAuth(kind) {
    const email = $('email').value.trim();
    const password = $('password').value;
    if (!email || !password) return setLoginMessage('이메일과 비밀번호를 입력하세요.');
    setLoginMessage('');
    for (const id of ['signin', 'signup']) $(id).disabled = true;
    try {
      const { data, error } =
        kind === 'signup'
          ? await client.auth.signUp({ email, password })
          : await client.auth.signInWithPassword({ email, password });
      if (error) return setLoginMessage(error.message);
      if (!data.session) return setLoginMessage('가입 요청을 보냈습니다. 로그인하려면 로그인 버튼을 누르세요.', true);
      $('password').value = '';
      await loadBoard(data.session.access_token);
    } finally {
      for (const id of ['signin', 'signup']) $(id).disabled = false;
    }
  }

  async function logout() {
    await client.auth.signOut();
    board = null;
    setLoginMessage('');
    show('login');
  }

  // ── 표 데이터 ─────────────────────────────────────────────
  async function loadBoard(token) {
    show('board');
    $('table-wrap').hidden = true;
    $('toolbar').hidden = true;
    setBoardStatus('불러오는 중…');
    let res;
    try {
      res = await fetch('/api/board', { headers: { Authorization: `Bearer ${token}` } });
    } catch {
      return setBoardStatus('서버에 연결하지 못했습니다. 서버가 켜져 있는지 확인하세요.', true);
    }
    if (res.status === 401) {
      await client.auth.signOut();
      show('login');
      return setLoginMessage('로그인이 만료되었습니다. 다시 로그인하세요.');
    }
    if (res.status === 403) {
      $('base-date').textContent = '';
      $('base-date-note').textContent = '';
      return setBoardStatus('이 계정은 볼 권한이 없습니다', true);
    }
    if (!res.ok) return setBoardStatus('표를 불러오지 못했습니다. 잠시 뒤 다시 시도하세요.', true);

    board = await res.json();
    setBoardStatus('');
    renderBoard();
  }

  // ── 표 그리기 ─────────────────────────────────────────────
  function sortedRows() {
    if (sortMode === 'default') return board.rows;
    const rank = { stopped: 0, warn_up: 1, warn_down: 1 };
    return board.rows
      .map((r, i) => ({ r, i }))
      .sort((a, b) => (rank[a.r.rowStatus] ?? 2) - (rank[b.r.rowStatus] ?? 2) || a.i - b.i)
      .map((x) => x.r);
  }

  function renderCell(cell, unitName) {
    const td = el('td', 'cell');
    switch (cell.status) {
      case 'warn_up':
      case 'warn_down': {
        const up = cell.status === 'warn_up';
        td.classList.add(up ? 'up' : 'down');
        td.textContent = `${up ? '↑' : '↓'} ${money(cell.revenue)}`;
        break;
      }
      case 'stopped':
        td.classList.add('stopped');
        td.textContent = '중단?';
        break;
      case 'no_data':
        td.classList.add('none');
        td.textContent = '–';
        break;
      default:
        td.textContent = money(cell.revenue);
    }

    // 마우스를 올리면: 정확한 값·전날·전주 대비 / 멈춘 소스 이름
    let tip;
    if (cell.status === 'no_data') tip = '데이터 없음';
    else if (cell.status === 'stopped') tip = `멈춘 소스: ${cell.stoppedSources.join(', ')} (요청은 있는데 노출 0)`;
    else if (cell.status === 'no_compare') tip = `${moneyExact(cell.revenue)} · 비교할 날의 데이터가 없어 판정하지 않음`;
    else {
      const dod = pct(cell.dodPct);
      const wow = pct(cell.wowPct);
      tip = `${moneyExact(cell.revenue)} · 전날 대비 ${dod ?? '계산 불가'} · 전주 대비 ${wow ?? '계산 불가'}`;
    }
    td.title = tip;
    td.setAttribute('aria-label', `${unitName} ${shortDate(cell.date)} ${tip}`);
    return td;
  }

  function renderAvg(avg) {
    const td = el('td', 'cell avg');
    if (!avg) {
      td.classList.add('none');
      td.textContent = '–';
    } else {
      td.append(document.createTextNode(money(avg.value)), el('span', 'days', `(${avg.days}일)`));
    }
    return td;
  }

  // 이웃한 같은 값끼리 묶음 (머리의 카테고리·페이지 칸 합치기용)
  function runs(units, keyOf) {
    const out = [];
    for (const u of units) {
      const key = keyOf(u);
      const last = out[out.length - 1];
      if (last && last.key === key) last.count += 1;
      else out.push({ key, count: 1, unit: u });
    }
    return out;
  }

  // 열 = 애드유닛, 행 = 최근 14일(위가 최신) + 맨 아래 주간 평균 2행
  function renderBoard() {
    const base = board.baseDate;
    if (!base) {
      $('base-date').textContent = '데이터가 없습니다';
      $('base-date-note').textContent = '';
      $('table-wrap').hidden = true;
      return;
    }
    $('base-date').textContent = `${parts(base)[1]}월 ${parts(base)[2]}일 ${weekday(base)}요일 기준`;
    $('base-date-note').textContent = `${board.dates[0]} ~ ${base}, 애드유닛 ${board.rows.length}개`;

    const units = sortedRows();
    // 카테고리가 바뀌는 열에 구분선을 넣기 위한 표시
    const catStart = units.map((u, i) => i === 0 || units[i - 1].category !== u.category);

    const table = $('board-table');
    table.replaceChildren();

    // 머리 3단: 카테고리 → 페이지 → 애드유닛 이름
    const r1 = el('tr');
    const r2 = el('tr');
    const r3 = el('tr');
    const corner = el('th', 'corner', '날짜');
    corner.rowSpan = 3;
    r1.append(corner);
    let col = 0;
    for (const g of runs(units, (u) => u.category)) {
      const th = el('th', 'group category cat-start', g.unit.category);
      th.colSpan = g.count;
      r1.append(th);
    }
    for (const g of runs(units, (u) => `${u.category}\u0000${u.page}`)) {
      const th = el('th', `group page${catStart[col] ? ' cat-start' : ''}`, g.unit.page);
      th.colSpan = g.count;
      r2.append(th);
      col += g.count;
    }
    units.forEach((u, i) => {
      const th = el('th', `unit${catStart[i] ? ' cat-start' : ''}`);
      const flag = el('span', 'flag', u.rowStatus === 'stopped' ? '⛔' : u.rowStatus ? '⚠' : '');
      flag.setAttribute('aria-hidden', 'true');
      th.append(flag, document.createTextNode(u.name));
      if (u.rowStatus) th.title = u.rowStatus === 'stopped' ? '기준일에 중단 의심' : '기준일에 주의';
      r3.append(th);
    });
    const thead = el('thead');
    thead.append(r1, r2, r3);
    table.append(thead);

    const body = el('tbody');
    const dates = [...board.dates].reverse(); // 위가 최신
    for (const d of dates) {
      const tr = el('tr', d === base ? 'base' : '');
      const th = el('th', 'date');
      th.scope = 'row';
      th.append(document.createTextNode(shortDate(d)), el('span', 'dow', weekday(d)));
      tr.append(th);
      const di = board.dates.indexOf(d);
      units.forEach((u, i) => {
        const td = renderCell(u.cells[di], u.name);
        if (catStart[i]) td.classList.add('cat-start');
        tr.append(td);
      });
      body.append(tr);
    }

    const avgRows = [
      ['이번 주 평균', board.thisWeek, 'thisWeekAvg', 'avg-first'],
      ['지난주 평균', board.lastWeek, 'lastWeekAvg', ''],
    ];
    for (const [label, range, key, cls] of avgRows) {
      const tr = el('tr', `avg-row ${cls}`.trim());
      const th = el('th', 'date', label);
      th.scope = 'row';
      th.title = `${range.start} ~ ${range.end}`;
      tr.append(th);
      units.forEach((u, i) => {
        const td = renderAvg(u[key]);
        if (catStart[i]) td.classList.add('cat-start');
        tr.append(td);
      });
      body.append(tr);
    }
    table.append(body);
    $('table-wrap').hidden = false;
    $('toolbar').hidden = false;
  }

  function setSort(mode) {
    sortMode = mode;
    $('sort-default').setAttribute('aria-pressed', String(mode === 'default'));
    $('sort-warn').setAttribute('aria-pressed', String(mode === 'warn'));
    if (board) renderBoard();
  }

  // ── 시작 ─────────────────────────────────────────────────
  async function start() {
    let config;
    try {
      config = await (await fetch('/api/config')).json();
    } catch {
      show('login');
      return setLoginMessage('서버에 연결하지 못했습니다. 서버가 켜져 있는지 확인하세요.');
    }
    client = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);

    $('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      submitAuth('signin');
    });
    $('signup').addEventListener('click', () => submitAuth('signup'));
    $('logout').addEventListener('click', logout);
    $('sort-default').addEventListener('click', () => setSort('default'));
    $('sort-warn').addEventListener('click', () => setSort('warn'));

    const { data } = await client.auth.getSession();
    if (data.session) await loadBoard(data.session.access_token);
    else show('login');
  }

  start();
})();
