'use strict';
/* KWON 사무실 — 본부 기록(office/sync.mjs 가 보낸 정리본)으로 AI 팀 상태를 그린다.
   규칙: 상태는 기록에서만 계산한다(지어낸 '작업 중' 없음). 모르는 값은 '미확인'. */

const SUPABASE_URL = 'https://bgqzkkaslqchbovzrkao.supabase.co';
const ANON =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJncXpra2FzbHFjaGJvdnpya2FvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwMzA5ODMsImV4cCI6MjA5MzYwNjk4M30.UkVo7bugGodTB1hxkQNltFqv1GrMTaNhJ8Lhmo3pIHc';
const ADMIN_ID = '3bc13a8b-618d-4d47-abea-1eec4d682ec0';
const PUBLIC_REPO = 'lsung179-stack/first-uri-calender'; // 공개 저장소라 로그인 없이 커밋을 읽을 수 있다
const POLL_MS = 20_000;
const GH_MS = 120_000;
const WORK_MS = 15 * 60_000;
const SLEEP_MS = 12 * 3_600_000;
const HELPER_RE = /도우미|에이전트|subagent|sonnet|소넷|haiku|하이쿠|병렬/i;

/* 팀(방) 나누기 — 기록 글에 나온 말로만 정한다. ECHO 는 우리 캘린더 기능이라 우리 캘린더 팀. */
const ZONES = { uri: '우리 캘린더', loopa: '루파', hq: '본부' };
const ZONE_CSS = { uri: 'uri', loopa: 'loopa', hq: 'hq' };
const LOOPA_RE = /loopa|루파/i;
const URI_RE = /(^|[^a-z])uri([^a-z]|$)|우리\s?캘린더|first-uri|uri-calendar|캘린더|echo|에코|(^|[^\d.])2\.0(\.\d+)?([^\d]|$)|pwa|위젯/i;
function zoneOfText(t) {
  const s = String(t || '');
  if (LOOPA_RE.test(s)) return 'loopa';
  if (URI_RE.test(s)) return 'uri';
  return 'hq';
}
function zoneOfTask(t) {
  if (t.project === 'loopa') return 'loopa';
  if (t.project === 'uri' || t.project === 'echo') return 'uri';
  if (t.project && t.project !== 'hq') return 'hq';
  return zoneOfText(t.title);
}
const FEEDS = { loopa: ['loopa', '루파 앱'], 'uri-calendar-app': ['uri', '우리 캘린더 2.0'] };

const supa = window.supabase.createClient(SUPABASE_URL, ANON, {
  auth: { flowType: 'pkce', storageKey: 'kwonOffice', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 화면은 동작 */ } },
};

function ago(t, now = Date.now()) {
  const ms = now - (typeof t === 'number' ? t : Date.parse(t));
  if (!Number.isFinite(ms)) return '시각 모름';
  if (ms < 60_000) return '방금';
  const m = Math.floor(ms / 60_000);
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toast.tm);
  toast.tm = setTimeout(() => el.classList.remove('on'), 4200);
}

/* ───────── 상태 계산 ───────── */
const NAMES = { chatgpt: 'ChatGPT', claude: 'Claude Code', help: '도우미 에이전트', ceo: '대표' };
const COLOR = { chatgpt: 'gpt', claude: 'claude', help: 'help', ceo: 'ceo', none: 'ceo', conflict: 'idle' };

function attribute(message) {
  const claude = /^co-authored-by:\s*claude\b/im.test(message);
  const chatgpt = /^\s*\[chatgpt\]/i.test(message);
  if (claude && chatgpt) return 'conflict';
  if (claude) return 'claude';
  if (chatgpt) return 'chatgpt';
  return 'none';
}

function handoffTime(h, hqCommits) {
  // HANDOFF 엔 날짜만 있다 → 그 ID 를 처음 적은 커밋 시각, 없으면 그날 0시(한국)
  let t = Infinity;
  for (const c of hqCommits) if (c.msg.includes(h.id)) t = Math.min(t, Date.parse(c.t));
  return Number.isFinite(t) ? t : Date.parse(`${h.date}T00:00:00+09:00`);
}

function feedCommits(feeds) {
  const out = [];
  for (const [repo, [zone, src]] of Object.entries(FEEDS)) {
    for (const c of feeds?.[repo]?.commits || []) if (c && c.t) out.push({ ...c, src, zone });
  }
  return out;
}

function compute(d, ext, feeds, now = Date.now()) {
  const hq = (d.commits || []).map((c) => ({ ...c, src: '본부', zone: zoneOfText(c.msg) }));
  const all = [...hq, ...ext, ...feedCommits(feeds)].sort((a, b) => Date.parse(b.t) - Date.parse(a.t));
  const last = (who) => all.find((c) => c.who === who) || null;
  const handoff = (d.handoff || []).map((h) => ({ ...h, at: handoffTime(h, hq), zone: zoneOfText(h.title) }));

  const ai = (who) => {
    const lc = last(who);
    const lt = lc ? Date.parse(lc.t) : 0;
    const inbox = handoff.filter((h) => h.to === who && h.at > lt);
    const asks = inbox.filter((h) => h.ask);
    let state = 'none';
    if (lc && now - lt < WORK_MS) state = 'work';
    else if (asks.length) state = 'turn';
    else if (lc) state = now - lt > SLEEP_MS ? 'sleep' : 'idle';
    // 앉을 방: 받은 일을 볼 차례면 가장 최근 부탁의 팀, 아니면 마지막 기록의 팀
    const newestAsk = [...asks].sort((a, b) => b.at - a.at)[0];
    const zone = state === 'turn' && newestAsk ? newestAsk.zone : lc?.zone || 'hq';
    const asksBy = { uri: 0, loopa: 0, hq: 0 };
    for (const h of asks) asksBy[h.zone]++;
    return { who, state, last: lc, inbox, asks, zone, asksBy };
  };

  const dayAgo = now - 24 * 3_600_000;
  const helperCommits = hq.filter((c) => c.helper && Date.parse(c.t) > dayAgo);
  const helperHand = handoff.filter((h) => h.helper && h.at > dayAgo);
  const helpLast = helperCommits[0] || null;
  const helpN = Math.min(3, helperCommits.length + helperHand.length);
  const help = {
    who: 'help', n: helpN, last: helpLast,
    state: helpLast && now - Date.parse(helpLast.t) < WORK_MS ? 'work' : helpN ? 'idle' : 'sleep',
  };

  const approvals = d.approvals || [];
  const toCeo = handoff.filter((h) => h.to === 'ceo' && now - h.at < 3 * 86_400_000);
  const ceo = { who: 'ceo', approvals, toCeo, state: approvals.length || toCeo.length ? 'turn' : 'idle' };

  const gpt = ai('chatgpt'), cl = ai('claude');
  const open = (d.tasks || []).filter((t) => t.status !== 'done').sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
  const zones = {};
  for (const z of Object.keys(ZONES)) {
    const here = [gpt, cl].filter((x) => x.zone === z && (x.state === 'work' || x.state === 'turn'));
    zones[z] = {
      key: z,
      here,
      active: here.some((x) => x.state === 'work'),
      tasks: open.filter((t) => zoneOfTask(t) === z),
      commits: all.filter((c) => c.zone === z),
      handoff: handoff.filter((h) => h.zone === z),
    };
  }
  return { gpt, claude: cl, help, ceo, all, handoff, zones };
}

/* ───────── 문장 ───────── */
const CHIP = {
  work: ['work', '일하는 중'],
  turn: ['turn', '받은 일 있음'],
  idle: ['idle', '쉬는 중'],
  sleep: ['sleep', '오래 조용함'],
  none: ['sleep', '기록 없음'],
};
const TASK_LABEL = { waiting: '대기', in_progress: '진행', review: '검토', on_hold: '보류', done: '완료' };
const RISK = { low: '낮음', medium: '중간', high: '높음' };
const fmtTime = (t) => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function chipOf(kind, info) {
  if (kind === 'ceo') return info.approvals.length ? ['turn', `결재 ${info.approvals.length}건`] : ['idle', '결재 없음'];
  if (kind === 'help') return info.state === 'work' ? CHIP.work : info.n ? ['idle', `오늘 ${info.n}번 등장`] : ['sleep', '오늘 안 나옴'];
  if (info.state === 'turn') return ['turn', `받은 일 ${info.asks.length}건`];
  return CHIP[info.state];
}

function feedHtml(list, opt = {}) {
  return list.length
    ? `<ol class="feed">${list
        .map((c) => {
          const who = c.who === 'none' ? '대표' : NAMES[c.who] || '미확인';
          const src = c.src !== '본부' ? c.src : opt.team === false ? '' : ZONES[c.zone];
          return `<li><span class="who-dot" style="background:var(--${COLOR[c.who] || 'idle'})"></span><span class="msg"><b class="c-${COLOR[c.who] || 'idle'}">${esc(who)}</b> ${esc(c.msg)}${src ? ` <span class="tag z-${ZONE_CSS[c.zone] || 'hq'}">${esc(src)}</span>` : ''}</span><time datetime="${esc(c.t)}">${esc(ago(c.t))}</time></li>`;
        })
        .join('')}</ol>`
    : '<p class="empty">기록 없음</p>';
}
function handoffHtml(list) {
  return list.length
    ? `<ol class="feed">${list
        .map((h) => `<li><span class="who-dot" style="background:var(--${COLOR[h.from] || 'idle'})"></span><span class="msg"><b>${esc(h.id)}</b> <span class="c-${COLOR[h.from] || 'idle'}">${esc(NAMES[h.from] || h.from)}</span> → <span class="c-${COLOR[h.to] || 'idle'}">${esc(NAMES[h.to] || h.to)}</span> · ${esc(h.title || '')}${h.ask ? ' <span class="tag warn">부탁 있음</span>' : ''} <span class="tag z-${ZONE_CSS[h.zone] || 'hq'}">${esc(ZONES[h.zone] || '본부')}</span></span><time>${esc(ago(h.at))}</time></li>`)
        .join('')}</ol>`
    : '<p class="empty">인수인계 기록 없음</p>';
}
function tasksHtml(tasks) {
  const open = tasks.filter((t) => t.status !== 'done').sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
  return open.length
    ? `<ul class="tasks">${open.map((t) => `<li><span class="id">${esc(t.id)}</span><span class="t"><b class="c-${COLOR[t.owner] || 'idle'}">${esc(NAMES[t.owner] || t.owner)}</b> ${esc(t.title)}</span><span class="s">${esc(TASK_LABEL[t.status] || t.status)} · ${esc(ago(t.updated_at))}</span></li>`).join('')}</ul>`
    : '<p class="empty">진행 중인 업무 없음</p>';
}
function approvalsHtml(approvals) {
  return approvals.length
    ? `<ul class="tasks">${approvals.map((a) => `<li><span class="id">${esc(a.id)}</span><span class="t">${esc(a.title)}</span><span class="s">위험 ${esc(RISK[a.risk] || '미확인')}</span></li>`).join('')}</ul>`
    : '<p class="empty">승인 기다리는 일 없음</p>';
}
function creditsHtml(usage) {
  const rows = ['claude', 'chatgpt'].map((ai) => usage.find((u) => u.ai === ai) || { ai, remaining_pct: null });
  return rows
    .map((u) => {
      const acc = COLOR[u.ai];
      const known = u.remaining_pct != null;
      const old = known && u.checked_at && Date.now() - Date.parse(u.checked_at) > 24 * 3_600_000;
      const meta = known
        ? `${esc(ago(u.checked_at))} 확인${u.source ? ` · ${esc(u.source)}` : ''}${u.resets_at ? ` · ${esc(fmtTime(u.resets_at))} 초기화` : ''}${old ? ' <span class="tag">오래된 값</span>' : ''}`
        : '아직 기록된 값이 없어요';
      return `<div class="credit">
        <div class="row"><span class="ai c-${acc}">${esc(NAMES[u.ai])}</span><span class="pct ${known ? '' : 'unknown'}">${known ? `${u.remaining_pct}%` : '미확인'}</span></div>
        <div class="bar ${known && u.remaining_pct < 20 ? 'low' : ''} c-${acc}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${known ? u.remaining_pct : 0}" aria-label="${esc(NAMES[u.ai])} 남은 사용량"><i style="width:${known ? u.remaining_pct : 0}%"></i></div>
        <div class="meta">${u.label ? `${esc(u.label)} · ` : ''}${meta}</div>
      </div>`;
    })
    .join('') + '<p class="hint">자동으로 읽을 수 없는 값이에요. Claude나 ChatGPT에게 <b>“클로드 남은 사용량 60%”</b>처럼 말하면 본부에 기록되고 벽 배터리에 바로 보여요.</p>';
}
function personHtml(kind, st) {
  const info = kind === 'chatgpt' ? st.gpt : st[kind];
  const chip = chipOf(kind, info);
  let body = `<p class="state"><span class="chip ${chip[0]}">${esc(chip[1])}</span></p>`;
  if (kind === 'ceo') {
    body += `<h3>승인 기다리는 일</h3>${approvalsHtml(info.approvals)}`;
    if (info.toCeo.length) body += `<h3>대표에게 온 인수인계 (3일)</h3>${handoffHtml(info.toCeo)}`;
    return body;
  }
  if (kind === 'help') {
    body += `<p class="why">${info.n ? `최근 24시간 본부 기록에 도우미가 <b>${info.n}</b>번 나왔어요.` : '최근 24시간 본부 기록에 도우미가 없어요.'} 도우미는 커밋·인수인계 글에 ‘도우미·에이전트·소넷’ 같은 말이 있을 때만 셉니다.</p>`;
    if (info.last) body += `<h3>마지막 도우미 기록</h3>${feedHtml([info.last])}`;
    return body;
  }
  const why = info.state === 'work' ? '15분 안에 남긴 기록이 있어요.' : info.state === 'turn' ? `마지막 기록 뒤에 받은 부탁이 ${info.asks.length}건 있어요.` : info.state === 'sleep' ? '12시간 넘게 기록이 없어요.' : info.last ? '최근 15분 안 기록은 없어요.' : '아직 기록이 없어요.';
  body += `<p class="why">${esc(why)}${info.last ? ` 마지막 기록 <b>${esc(ago(info.last.t))}</b>.` : ''}</p>`;
  if (info.state === 'work' || info.state === 'turn') body += `<p class="why">지금 자리: <span class="tag z-${ZONE_CSS[info.zone]}">${esc(ZONES[info.zone])}</span> ${info.state === 'turn' ? '— 가장 최근 부탁이 이 팀 일이라서요.' : '— 마지막 기록이 이 팀 일이라서요.'}</p>`;
  if (info.asks.length) body += `<h3>받은 부탁</h3>${handoffHtml(info.asks)}`;
  body += `<h3>최근 기록</h3>${feedHtml(st.all.filter((c) => c.who === kind).slice(0, 8))}`;
  return body;
}

const ZONE_WHY = {
  uri: '우리 캘린더 2.0 앱 저장소·웹 저장소의 커밋과, 본부 기록 중 우리 캘린더·ECHO·위젯·PWA 이야기가 여기로 와요.',
  loopa: '루파 앱 저장소의 커밋과, 본부 기록 중 루파 이야기가 여기로 와요.',
  hq: '어느 앱 이야기도 아닌 본부 기록(운영·보고·설계 등)이 여기로 와요.',
};
function zoneHtml(z) {
  const info = st.zones[z];
  const here = info.here.length
    ? info.here.map((x) => `<span class="chip ${chipOf(x.who, x)[0]}">${esc(NAMES[x.who])} · ${esc(chipOf(x.who, x)[1])}</span>`).join(' ')
    : '<span class="chip sleep">지금 이 방엔 아무도 없어요</span>';
  return `<p class="state">${here}</p><p class="why">${esc(ZONE_WHY[z])}</p>
    <h3>진행 중 업무 (${info.tasks.length})</h3>${tasksHtml(info.tasks)}
    ${info.handoff.length ? `<h3>인수인계</h3>${handoffHtml(info.handoff.slice(0, 6))}` : ''}
    <h3>최근 기록</h3>${feedHtml(info.commits.slice(0, 10), { team: false })}`;
}

/* ───────── 데이터 ───────── */
let snap = null;
let ext = [];
let busy = false;
let failed = false;
let st = null;
let openKey = null;
let mounted = false;

async function loadSnap() {
  if (busy) return;
  busy = true;
  $('refreshBtn').disabled = true;
  try {
    const { data, error } = await supa.rpc('hq_office_snapshot');
    if (error) {
      if (error.code === '42501') { await supa.auth.signOut({ scope: 'local' }); showLogin('대표 계정으로만 볼 수 있어요'); return; }
      throw error;
    }
    failed = false;
    const prev = snap;
    snap = data;
    render(prev);
  } catch (e) {
    failed = true;
    renderPill();
  } finally {
    busy = false;
    $('refreshBtn').disabled = false;
  }
}

async function loadExt() {
  try {
    const r = await fetch(`https://api.github.com/repos/${PUBLIC_REPO}/commits?per_page=20`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return;
    const list = await r.json();
    ext = list.map((c) => {
      const m = c.commit?.message || '';
      return { sha: (c.sha || '').slice(0, 7), t: c.commit?.committer?.date, who: attribute(m), msg: m.split('\n')[0].slice(0, 110), helper: HELPER_RE.test(m), src: '우리 캘린더 웹', zone: 'uri' };
    }).filter((c) => c.t);
    if (snap) render(snap);
  } catch { /* 공개 저장소를 못 읽어도 본부 기록만으로 그린다 */ }
}

function renderPill() {
  const p = $('syncPill');
  if (failed) { p.textContent = '연결 끊김 · 다시 시도 중'; p.classList.add('stale'); return; }
  if (!snap) { p.textContent = '동기화 기록 없음'; p.classList.add('stale'); return; }
  p.classList.remove('stale');
  p.textContent = `본부 반영 ${ago(snap.synced_at)} · ${snap.head || '—'}`;
}

function worldOf(d, s) {
  const usage = d.usage || [];
  const pct = (ai) => { const u = usage.find((x) => x.ai === ai); return u && u.remaining_pct != null ? u.remaining_pct : null; };
  return {
    chatgpt: { state: s.gpt.state, last: s.gpt.last, asks: s.gpt.asks, zone: s.gpt.zone, asksBy: s.gpt.asksBy },
    claude: { state: s.claude.state, last: s.claude.last, asks: s.claude.asks, zone: s.claude.zone, asksBy: s.claude.asksBy },
    ceo: { approvals: s.ceo.approvals },
    help: { n: s.help.n, state: s.help.state },
    tasks: d.tasks || [],
    credits: { claude: pct('claude'), chatgpt: pct('chatgpt') },
    handoffs: s.handoff.map((h) => ({ id: h.id, from: h.from, to: h.to, ask: h.ask, zone: h.zone })),
    zones: Object.fromEntries(Object.entries(s.zones).map(([k, z]) => [k, { tasks: z.tasks, active: z.active }])),
  };
}

function renderStatus() {
  const teams = Object.keys(ZONES).map((z) => {
    const info = st.zones[z];
    const who = info.here.map((x) => (x.who === 'chatgpt' ? 'GPT' : 'Claude')).join('·');
    return `<button type="button" class="who-btn team z-${ZONE_CSS[z]}" data-k="zone_${z}"><span class="name">${esc(ZONES[z])}</span><span class="chip ${info.active ? 'work' : 'idle'}">${who ? esc(who) + ' · ' : ''}업무 ${info.tasks.length}</span></button>`;
  });
  const items = [['chatgpt', st.gpt], ['claude', st.claude], ['help', st.help], ['ceo', st.ceo]].map(([k, info]) => {
    const c = chipOf(k, info);
    return `<button type="button" class="who-btn" data-k="${k}"><span class="name c-${COLOR[k]}">${esc(NAMES[k])}</span><span class="chip ${c[0]}">${esc(c[1])}</span></button>`;
  });
  const usage = snap.data.usage || [];
  const cr = ['claude', 'chatgpt'].map((ai) => { const u = usage.find((x) => x.ai === ai); return `${ai === 'claude' ? 'Claude' : 'GPT'} ${u?.remaining_pct != null ? u.remaining_pct + '%' : '미확인'}`; }).join(' · ');
  items.push(
    `<button type="button" class="who-btn plain" data-k="feed"><span class="name">최근 기록</span><span class="chip idle">${st.handoff[0] ? esc(st.handoff[0].id.replace(/^H-\d{4}-/, 'H-')) : '—'}</span></button>`,
    `<button type="button" class="who-btn plain" data-k="credits"><span class="name">남은 사용량</span><span class="chip idle">${esc(cr)}</span></button>`
  );
  $('status').innerHTML = `<div class="status-row teams">${teams.join('')}</div><div class="status-row">${items.join('')}</div>`;
}

const TITLES = { chatgpt: 'ChatGPT', claude: 'Claude Code', ceo: '대표', help: '도우미 에이전트', feed: '최근 기록 · 인수인계', tasks: '업무 화이트보드', credits: '남은 사용량', approvals: '대표 결재함', sync: '동기화', zone_uri: '우리 캘린더 팀', zone_loopa: '루파 팀', zone_hq: '본부' };
function drawerHtml(k) {
  const d = snap.data;
  if (['chatgpt', 'claude', 'ceo', 'help'].includes(k)) return personHtml(k, st);
  if (k.startsWith('zone_') && st.zones[k.slice(5)]) return zoneHtml(k.slice(5));
  if (k === 'feed') return `<h3>인수인계</h3>${handoffHtml(st.handoff.slice(0, 8))}<h3>커밋</h3>${feedHtml(st.all.slice(0, 14))}`;
  if (k === 'tasks') return tasksHtml(d.tasks || []);
  if (k === 'credits') return creditsHtml(d.usage || []);
  if (k === 'approvals') return approvalsHtml(d.approvals || []);
  const fd = snap.feeds || {};
  const feedLine = Object.entries(FEEDS).map(([repo, [, src]]) => `${esc(src)} ${fd[repo]?.synced_at ? esc(ago(fd[repo].synced_at)) : '아직 없음'}`).join(' · ');
  return `<p class="why">본부 저장소 <b>${esc(snap.head || '—')}</b> 기준, ${esc(ago(snap.synced_at))}에 받아 왔어요.</p><p class="why">앱 저장소 커밋: ${feedLine}</p><p class="why">정리본 만든 시각 ${esc(new Date(d.built_at).toLocaleString('ko-KR'))}. 이 화면은 20초마다 새로 확인하고, 사람들의 움직임은 커밋·인수인계 기록에서만 정해요(실시간 작업 신호가 아니에요).</p>`;
}
function openDrawer(k) {
  if (!snap?.data || !st) return;
  openKey = k;
  $('drawerTitle').textContent = TITLES[k] || '';
  $('drawerBody').innerHTML = drawerHtml(k);
  $('drawer').hidden = false;
  $('scrim').hidden = false;
  requestAnimationFrame(() => { $('drawer').classList.add('on'); $('scrim').classList.add('on'); });
  $('drawerClose').focus({ preventScroll: true });
}
function closeDrawer() {
  openKey = null;
  $('drawer').classList.remove('on');
  $('scrim').classList.remove('on');
  setTimeout(() => { if (!openKey) { $('drawer').hidden = true; $('scrim').hidden = true; } }, 220);
}

function render(prev) {
  renderPill();
  if (!snap?.data) {
    $('foot').textContent = '아직 본부에서 받은 기록이 없어요. 본부 저장소에 기록이 올라오면 1분 안에 채워져요.';
    return;
  }
  const d = snap.data;
  st = compute(d, ext, snap.feeds);
  if (!mounted) {
    mounted = true;
    Office.mount($('stage'), { onPick: openDrawer });
    const sc = $('scene');
    if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = 0;
  }
  Office.update(worldOf(d, st));
  renderStatus();
  if (openKey) $('drawerBody').innerHTML = drawerHtml(openKey);
  $('foot').textContent = `정리본 ${new Date(d.built_at).toLocaleString('ko-KR')} · 20초마다 확인 · 움직임은 커밋·인수인계 기록을 따라가요(실시간 작업 신호 아님)`;

  // 새 인수인계 → 보낸 사람이 서류를 들고 받는 사람 책상까지 걸어간다
  const h = st.handoff[0];
  const seen = store.get('kwonOffice.lastHandoff');
  if (h && seen && seen !== h.id) {
    toast(`새 인수인계 ${h.id} · ${NAMES[h.from] || h.from} → ${NAMES[h.to] || h.to}`);
    if (prev) Office.deliver(h);
  }
  if (h) store.set('kwonOffice.lastHandoff', h.id);
  if (prev?.head && prev.head !== snap.head) toast('본부에 새 기록이 올라왔어요');
}

$('status').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) openDrawer(b.dataset.k); });
$('drawerClose').onclick = closeDrawer;
$('scrim').onclick = closeDrawer;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openKey) closeDrawer(); });

/* ───────── 로그인 ───────── */
let timers = [];
function showLogin(msg) {
  timers.forEach(clearInterval);
  timers = [];
  $('app').hidden = true;
  $('topRight').hidden = true;
  $('login').hidden = false;
  $('loginErr').textContent = msg || '';
  $('loginBtn').disabled = false;
  $('loginBtn').textContent = '카카오로 로그인';
}
function showApp() {
  $('login').hidden = true;
  $('app').hidden = false;
  $('topRight').hidden = false;
  if (timers.length) return;
  loadSnap();
  loadExt();
  timers.push(setInterval(() => document.visibilityState === 'visible' && loadSnap(), POLL_MS));
  timers.push(setInterval(() => document.visibilityState === 'visible' && loadExt(), GH_MS));
  timers.push(setInterval(() => snap && render(snap), 30_000)); // '몇 분 전'·상태 시간 갱신
}
async function check(session) {
  if (!session) return showLogin('');
  if (session.user?.id !== ADMIN_ID) {
    await supa.auth.signOut({ scope: 'local' });
    return showLogin('대표 계정으로만 볼 수 있어요');
  }
  showApp();
}

$('loginBtn').onclick = async () => {
  $('loginBtn').disabled = true;
  $('loginBtn').textContent = '카카오로 이동 중…';
  const { error } = await supa.auth.signInWithOAuth({
    provider: 'kakao',
    options: { redirectTo: location.origin + location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/'), scopes: 'profile_nickname profile_image' },
  });
  if (error) showLogin('카카오 로그인을 시작하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
};
$('logoutBtn').onclick = async () => { await supa.auth.signOut({ scope: 'local' }); showLogin(''); };
$('refreshBtn').onclick = () => { loadSnap(); loadExt(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !$('app').hidden) loadSnap(); });

supa.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') check(session); });
supa.auth.getSession().then(({ data }) => check(data.session));
