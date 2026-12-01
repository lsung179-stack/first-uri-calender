// 우리 캘린더 — 보안 감시. 함수 이름: sec-watch (2026-12-01)
// 1시간마다(pg_cron 'sec-watch') 최근 활동에서 해킹·악용 신호를 찾아 관리자 휴대폰에 바로 알린다
// (앱 푸시 + 앱 안 알림 목록). 읽기만 하고 사용자 데이터는 고치지 않는다.
// 같은 신호는 하루 한 번만 알린다(app_config 'sec_watch_state').
// 기준은 2026-12-01 지난 30일 실제 최댓값의 몇 배로 잡았다 — 가입 2명/시간, 한 사람 일정 150개/시간,
// 알림 52개/시간, 초대 보상 1번/일, 방 입장 1개/시간. 숫자를 바꾸면 docs/SECURITY.md 표도 함께.
// service_role 키로 부른 요청만 받는다. 시험: body {"test":true} → 시험 알림 한 번.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ADMIN = '3bc13a8b-618d-4d47-abea-1eec4d682ec0'
const KINDS = new Set(['ad', 'adjust', 'grant', 'invite', 'purchase', 'refund', 'spend'])

function isServiceRole(req: Request): boolean {
  const h = req.headers.get('Authorization') ?? ''
  const tok = h.startsWith('Bearer ') ? h.slice(7).trim() : ''
  if (!tok) return false
  const envKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  if (envKey && tok === envKey) return true
  try {
    let s = tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    while (s.length % 4) s += '='
    return JSON.parse(atob(s))?.role === 'service_role'
  } catch (_e) { return false }
}

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } })
}

async function fetchAll(build: () => any): Promise<any[]> {
  const out: any[] = []
  for (let i = 0; i < 20; i++) {
    const { data, error } = await build().range(i * 1000, i * 1000 + 999)
    if (error) throw error
    out.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }
  return out
}

function countBy(rows: any[], f: (r: any) => string): Map<string, number> {
  const m = new Map<string, number>()
  for (const r of rows) { const k = f(r); if (k) m.set(k, (m.get(k) ?? 0) + 1) }
  return m
}
const short = (id: string) => String(id || '').slice(0, 8)

// ── 관리자 휴대폰으로 푸시(안드로이드 FCM · iPhone 은 push-apns) ──
async function fcmToken(sa: any): Promise<string> {
  const jose = await import('npm:jose@5')
  const now = Math.floor(Date.now() / 1000)
  const pk = await jose.importPKCS8(sa.private_key, 'RS256')
  const assertion = await new jose.SignJWT({ scope: 'https://www.googleapis.com/auth/firebase.messaging' })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(sa.client_email).setSubject(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now).setExpirationTime(now + 600)
    .sign(pk)
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  const j = await r.json()
  if (!j.access_token) throw new Error('fcm auth')
  return j.access_token
}

async function pushAdmin(supa: any, title: string, body: string): Promise<{ fcm: number; apns: number }> {
  const { data: toks } = await supa.from('fcm_tokens').select('id, token, platform').eq('user_id', ADMIN)
  const list = toks ?? []
  let fcm = 0, apns = 0
  const ios = list.filter((t: any) => t.platform === 'ios')
  if (ios.length) {
    try {
      const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/push-apns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}` },
        body: JSON.stringify({ items: ios.map((t: any) => ({ id: t.id, token: t.token, title, body, url: '/', tag: 'sec-watch' })) }),
      })
      apns = Number((await r.json())?.sent ?? 0)
    } catch (_e) { /* 무시 */ }
  }
  const and = list.filter((t: any) => t.platform !== 'ios')
  let sa: any = null
  try { sa = JSON.parse(Deno.env.get('FCM_SERVICE_ACCOUNT') ?? '') } catch (_e) { sa = null }
  if (sa && and.length) {
    try {
      const at = await fcmToken(sa)
      for (const t of and) {
        const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: {
            token: t.token,
            notification: { title, body },
            data: { url: '/', tag: 'sec-watch' },
            android: { priority: 'high', notification: { default_sound: true, channel_id: 'uri_high', notification_priority: 'PRIORITY_HIGH' } },
          } }),
        })
        if (r.ok) fcm++
      }
    } catch (_e) { /* 무시 */ }
  }
  return { fcm, apns }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok')
  if (!isServiceRole(req)) return json({ error: 'Forbidden' }, 403)
  const body = await req.json().catch(() => ({}))
  const supa = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const now = Date.now()
  const h1 = new Date(now - 3600_000).toISOString()
  const d1 = new Date(now - 86400_000).toISOString()
  const found: { key: string; msg: string }[] = []
  const errs: string[] = []

  // ① 가입 폭주(봇 가입)
  try {
    const { count } = await supa.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', h1)
    if ((count ?? 0) >= 15) found.push({ key: 'signup', msg: `지난 1시간 새 가입 ${count}명(평소 최대 2명) — 봇 가입 의심` })
  } catch (_e) { errs.push('signup') }

  // ② 한 사람이 일정을 대량으로 만듦(스팸·자동화)
  try {
    const rows = await fetchAll(() => supa.from('events').select('user_id').gte('created_at', h1).order('id'))
    for (const [u, n] of countBy(rows, (r) => r.user_id)) {
      if (n >= 600) found.push({ key: 'events:' + u, msg: `한 계정(${short(u)}…)이 1시간에 일정 ${n}개 생성 — 자동화·스팸 의심` })
    }
  } catch (_e) { errs.push('events') }

  // ③ 한 사람이 알림을 대량으로 보냄(알림 스팸)
  try {
    const rows = await fetchAll(() => supa.from('notifications').select('actor_user_id').gte('created_at', h1).not('actor_user_id', 'is', null).order('id'))
    for (const [u, n] of countBy(rows, (r) => r.actor_user_id)) {
      if (u !== ADMIN && n >= 200) found.push({ key: 'notif:' + u, msg: `한 계정(${short(u)}…)이 1시간에 알림 ${n}개 발생 — 알림 스팸 의심` })
    }
  } catch (_e) { errs.push('notif') }

  // ④ 한 사람이 방에 마구 들어감(초대 코드 맞히기 성공 등)
  try {
    const rows = await fetchAll(() => supa.from('members').select('user_id').gte('joined_at', h1).eq('is_virtual', false).order('id'))
    for (const [u, n] of countBy(rows, (r) => r.user_id)) {
      if (n >= 8) found.push({ key: 'joins:' + u, msg: `한 계정(${short(u)}…)이 1시간에 방 ${n}개 입장 — 초대 코드 맞히기 의심` })
    }
  } catch (_e) { errs.push('joins') }

  // ⑤ 틀린 초대 코드 폭주 — 서버 전용 함수(sec_code_miss_stats), 아직 없으면 건너뜀
  try {
    const { data, error } = await supa.rpc('sec_code_miss_stats')
    const st = Array.isArray(data) ? data[0] : data
    if (!error && st) {
      const total = Number(st.total ?? 0), top = Number(st.top ?? 0)
      if (total >= 300 || top >= 100) found.push({ key: 'codemiss', msg: `지난 1시간 틀린 초대 코드 ${total}번(한 곳 최대 ${top}번) — 코드 맞히기 공격 의심(자동으로 막히는 중)` })
    }
  } catch (_e) { /* 없음 */ }

  // ⑥ 코인: 모르는 종류 · 큰 금액 · 초대 보상 몰림
  try {
    const rows = await fetchAll(() => supa.from('coin_ledger').select('user_id,delta,kind').gte('created_at', d1).order('id'))
    for (const r of rows) {
      if (!KINDS.has(r.kind)) found.push({ key: 'coinkind:' + r.kind, msg: `처음 보는 코인 기록 종류 '${String(r.kind).slice(0, 20)}' — 확인 필요` })
      if (r.delta >= 1000 && r.kind !== 'grant') found.push({ key: 'coinbig:' + r.user_id, msg: `한 계정(${short(r.user_id)}…)에 코인 ${r.delta}개가 한 번에 들어감(${r.kind}) — 확인 필요` })
    }
    for (const [u, n] of countBy(rows.filter((r: any) => r.kind === 'invite'), (r) => r.user_id)) {
      if (n >= 3) found.push({ key: 'invite:' + u, msg: `한 계정(${short(u)}…)이 하루에 초대 보상 ${n}번(평소 최대 1번) — 가짜 계정으로 코인 모으기 의심` })
    }
  } catch (_e) { errs.push('coins') }

  // ⑦ 관리자가 아닌 계정이 준 수동 구독
  try {
    const { data } = await supa.from('subscriptions').select('user_id,granted_by').eq('is_manual', true).gte('granted_at', d1)
    for (const r of data ?? []) {
      if (r.granted_by && r.granted_by !== ADMIN) found.push({ key: 'manualsub:' + r.user_id, msg: `관리자가 아닌 계정이 수동 구독을 줌(${short(r.user_id)}…) — 즉시 확인` })
    }
  } catch (_e) { errs.push('subs') }

  if (body?.test === true) found.push({ key: 'test:' + now, msg: '보안 감시 시험 알림이에요. 이 알림이 보이면 정상이에요.' })

  // 같은 신호는 하루 한 번만
  let state: Record<string, number> = {}
  try {
    const { data } = await supa.from('app_config').select('value').eq('key', 'sec_watch_state').maybeSingle()
    if (data?.value) state = JSON.parse(data.value)
  } catch (_e) { state = {} }
  for (const k of Object.keys(state)) if (now - state[k] > 7 * 86400_000) delete state[k]
  const fresh = found.filter((f) => !state[f.key] || now - state[f.key] > 86400_000)
  if (!fresh.length) return json({ ok: true, signals: found.length, alerted: 0, errs })
  for (const f of fresh) if (!f.key.startsWith('test:')) state[f.key] = now
  await supa.from('app_config').upsert({ key: 'sec_watch_state', value: JSON.stringify(state), updated_at: new Date().toISOString() })

  const title = fresh.length === 1 ? '🔒 보안 감시: 확인이 필요해요' : `🔒 보안 감시: ${fresh.length}건 확인이 필요해요`
  const full = fresh.map((f) => '· ' + f.msg).join('\n').slice(0, 900)
  await supa.from('notifications').insert({ user_id: ADMIN, title, body: full, type: 'admin', read: false })
  await supa.from('audit_log').insert({ action_type: 'sec_watch_alert', target_type: 'system', meta: { items: fresh.map((f) => f.key) } })
  const pushed = await pushAdmin(supa, title, fresh[0].msg + (fresh.length > 1 ? ` 외 ${fresh.length - 1}건` : ''))
  return json({ ok: true, signals: found.length, alerted: fresh.length, pushed, errs })
})
