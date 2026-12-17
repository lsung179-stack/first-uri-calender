// 우리 캘린더 V2 — 매일 오전 다이제스트 + 1시간 전 리마인더 + 빈 방 안내 + 생일 축하
// 함수 이름: push-cron
// 발송 규칙(중복 방지): 한 유저가 앱(기기 토큰)을 가지고 있으면 그 유저의 웹푸시는
//   건너뛴다(앱 알림으로 대체). 앱이 없는 유저만 웹푸시.
// 헤드업: FCM 메시지에 고중요도 채널(uri_high) + PRIORITY_HIGH 지정.
// 카테고리 설정(v13): profiles.notif_prefs[key]===false 인 유저는 해당 모드 알림(인앱 row+푸시 모두) 스킵.
//   daily→'daily', reminder→'reminder', empty-rooms→'nudge', birthday→'birthday'.
// v14: 여러 방에 '복사한 일정'(같은 multi_group_id)은 한 유저에게 알림이 중복으로 가지 않도록
//   daily/reminder에서 유저별 multi_group_id 1회만 발송(reminder_sent_at은 복사본 전체에 기록).
// v15(2026-08-19): 플랫폼 분기 — fcm_tokens.platform 이 'ios' 인 토큰은 FCM 이 아니라
//   push-apns 함수를 통해 APNs(api.push.apple.com)로 직접 보낸다. iOS 를 FCM 으로 보내려면
//   Firebase 콘솔에 iOS 앱 등록 + APNs 키 업로드가 선행돼야 해서 계속 막혀 있었기 때문.
//   모든 발송이 pushToUser() 하나를 지나가므로 분기도 그 함수 안에만 있다.
// [2026-09-26 보안] pg_cron(Vault 의 service_role 키)만 부를 수 있다 — verify_jwt=true + role 확인.
//   예전엔 인증이 전혀 없어 누구나 {mode:'daily'} 등을 보내 전 사용자에게 알림을 반복 발송시킬 수 있었다.
// v20(2026-10-10): 같은 일정 판단에 '제목·시간이 같음'도 더한다 — 묶음 표시(multi_group_id) 없이
//   여러 방에 따로 만든 같은 일정이 아침 다이제스트에 '창게스탄, 창게스탄'처럼 두 번 나오던 것(사용자 제보).
//   daily(목록·개수)와 reminder(1시간 전 알림) 모두 유저별로 sameEventKeys() 중 하나라도 겹치면 1회만.
// v21(2026-10-21): 반복 일정을 넣는다 — 예전엔 .eq('date', today) 라 반복 일정은 처음 시작한 날에만 아침 요약·
//   1시간 전 알림에 나오고, 반복 일정만 있는 방은 '오늘 일정 없어요' 안내까지 받았다(사용자 이탈 점검).
//   eventsOn() = 오늘 날짜 줄 + 오늘 이전에 시작한 반복 줄 중 오늘 발생하는 것(recur.ts — 앱과 같은 규칙, 실데이터 224개·2년치 대조 일치).
//   1시간 전 알림은 reminder_sent_at 이 '오늘(KST)'이면 보낸 것으로 본다(반복 줄은 한 줄로 날마다 보내야 해서).
// v25(2026-12-17): 맞춤 알림 보낸 기록에 시작 시각(at_min)도 — 같은 날 시작 시간을 바꾸면 새 시각 알림이 다시 간다(예전 줄 at_min=-1 은 어느 시각이든 보낸 것으로).
// v24(2026-12-17): 아침 요약(daily) 문구를 ECHO 말투로 — '이름님, 좋은 아침이에요! 오늘 일정 N개' + 첫 일정 시각·이어지는 일정(echoDigest).
// v23(2026-12-16): 맞춤 알림 — events.reminders / todos.reminders(시작 몇 분 전, 최대 5개·7일). 일정은 reminders 가 null 일 때만
//   예전 1시간 전 알림, 값이 있으면(빈 목록 = 알림 없음) 그 시간에만. 할 일은 정한 것만. pg_cron 1분마다로 바꾸고
//   1시간 전 알림 창도 '60~50분 전, 그날 한 번'으로(늦게 돌아도 놓치지 않게). 보낸 기록 public.reminder_log(10일 뒤 지움).
// v22(2026-10-29): mode 'trial-end' — 무료 체험이 12~36시간 뒤 끝나는 사람에게 한 번 알림(subscriptions.trial_reminded_at), pg_cron 매일 11:17 KST.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import KoreanLunarCalendar from 'npm:korean-lunar-calendar@0.4.0'
import { occursOn } from './recur.ts'

const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY')!
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY')!
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:lsung179@gmail.com'

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE)

// [SEC-GUARD 2026-09-26] 서버 내부 전용 — service_role 키로 부른 요청만 받는다.
// (게이트웨이 verify_jwt=true 가 서명을 확인한 뒤이므로 role 클레임을 믿을 수 있다)
function isServiceRole(req: Request): boolean {
  const h = req.headers.get('Authorization') ?? ''
  const tok = h.startsWith('Bearer ') ? h.slice(7).trim() : ''
  if (!tok) return false
  const envKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  if (envKey && tok === envKey) return true
  try {
    let s = tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    while (s.length % 4) s += '='
    const p = JSON.parse(atob(s))
    return p?.role === 'service_role'
  } catch (_e) { return false }
}
// [/SEC-GUARD]

// v20: 한 유저에게 '같은 일정'으로 볼 열쇠들 — 하나라도 겹치면 알림·다이제스트에 1회만.
//   ① 여러 방 복사본(같은 multi_group_id)  ② 제목(앞뒤·중복 공백 정리)과 시간이 같은 일정
function sameEventKeys(ev: any): string[] {
  const title = String(ev.title ?? '').trim().replace(/\s+/g, ' ')
  const keys = ['t:' + title + '|' + (ev.time || '')]
  if (ev.multi_group_id) keys.push('m:' + ev.multi_group_id)
  return keys
}

let _fcmAccessToken: { token: string; exp: number } | null = null

async function getFcmAccessToken(sa: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  if (_fcmAccessToken && _fcmAccessToken.exp - 60 > now) return _fcmAccessToken.token
  const jose = await import('npm:jose@5')
  const privateKey = await jose.importPKCS8(sa.private_key, 'RS256')
  const assertion = await new jose.SignJWT({ scope: 'https://www.googleapis.com/auth/firebase.messaging' })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(sa.client_email)
    .setSubject(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(privateKey)
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })
  const tok = await res.json()
  if (!tok.access_token) throw new Error('FCM access token 발급 실패: ' + JSON.stringify(tok))
  _fcmAccessToken = { token: tok.access_token, exp: now + (tok.expires_in || 3600) }
  return tok.access_token
}

let _fcmSA: any | null | undefined = undefined
function getFcmSA(): any | null {
  if (_fcmSA !== undefined) return _fcmSA
  const raw = Deno.env.get('FCM_SERVICE_ACCOUNT')
  if (!raw) { _fcmSA = null; return null }
  try { _fcmSA = JSON.parse(raw) } catch (e) { console.warn('FCM_SERVICE_ACCOUNT 파싱 실패:', (e as any)?.message); _fcmSA = null }
  return _fcmSA
}

// iOS 토큰은 push-apns 함수에 넘겨 APNs로 직접 보낸다(죽은 토큰 정리도 그쪽에서).
async function sendApns(items: any[]): Promise<number> {
  if (!items.length) return 0
  try {
    const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/push-apns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({ items }),
    })
    const j = await res.json()
    if (j && j.configured === false) console.warn('APNs 미설정:', j.message)
    return Number(j?.sent ?? 0)
  } catch (e: any) {
    console.warn('APNs 발송 실패:', e?.message ?? e)
    return 0
  }
}

serve(async (req) => {
  if (!isServiceRole(req)) return json({ error: 'Forbidden' }, 403)
  try {
    const body = await req.json().catch(() => ({}))
    const mode = body.mode || 'daily'

    const supa = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    if (mode === 'daily') return await handleDaily(supa)
    if (mode === 'reminder') return await handleReminder(supa)
    if (mode === 'empty-rooms') return await handleEmptyRooms(supa)
    if (mode === 'birthday') return await handleBirthday(supa)
    if (mode === 'trial-end') return await handleTrialEnd(supa)
    return json({ error: 'invalid mode (use daily, reminder, empty-rooms, birthday or trial-end)' }, 400)
  } catch (e) {
    console.error('push-cron error:', e)
    return json({ error: (e as any)?.message ?? 'unknown' }, 500)
  }
})

// 카테고리 설정이 '꺼짐(false)'인 유저 집합. 조회 실패 시 빈 집합(=전체 발송, 기존 동작).
async function prefOffSet(supa: any, userIds: string[], key: string): Promise<Set<string>> {
  const off = new Set<string>()
  if (!userIds.length) return off
  try {
    const { data } = await supa
      .from('profiles')
      .select('id, notif_prefs')
      .in('id', userIds)
    for (const p of data ?? []) {
      if (p.notif_prefs && p.notif_prefs[key] === false) off.add(p.id)
    }
  } catch (_e) { /* noop */ }
  return off
}

// ── 아침 요약 ECHO 말투(2026-12-17) ──
async function profileNames(supa: any, ids: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supa.from('profiles').select('id, name').in('id', ids.slice(i, i + 200))
    for (const p of data ?? []) out[p.id] = p.name ?? ''
  }
  return out
}
function cutChars(s: string, n: number): string {
  const a = Array.from(s ?? '')
  return a.length > n ? a.slice(0, n).join('') + '…' : a.join('')
}
function hm12(t: string): string {
  const [h, m] = t.split(':').map((x) => parseInt(x, 10))
  const ap = h < 12 ? '오전' : '오후'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${ap} ${h12}:${String(m || 0).padStart(2, '0')}`
}
function echoDigest(name: string | undefined, evs: any[]): { title: string; body: string } {
  const nm = (name ?? '').trim()
  const call = nm && nm !== '나' ? `${cutChars(nm, 8)}님, ` : ''
  const count = evs.length
  const title = `${call}좋은 아침이에요! 오늘 일정 ${count}개`
  const q = (e: any) => `"${cutChars(e.title ?? '', 20)}"`
  const first = evs[0]
  const t0 = first.time ? String(first.time).slice(0, 5) : ''
  let body: string
  if (count === 1) {
    body = t0 ? `${hm12(t0)} ${q(first)} 하나 있어요.` : `${q(first)} 하나 있어요.`
  } else if (t0) {
    const rest = evs.slice(1, 3).map((e: any) => cutChars(e.title ?? '', 20)).join(', ')
    const more = count > 3 ? ` 외 ${count - 3}개` : ''
    body = `첫 일정은 ${hm12(t0)} ${q(first)}. 이어서 ${rest}${more}.`
  } else {
    const more = count > 3 ? ` 외 ${count - 3}개` : ''
    body = `오늘은 ${evs.slice(0, 3).map(q).join(', ')}${more}.`
  }
  if (count >= 5) body += ' 바쁜 하루네요, 힘내요!'
  return { title, body }
}

async function handleDaily(supa: any) {
  const today = kstDateStr()

  const events = await eventsOn(supa, today, 'id, user_id, title, time, room_id, multi_group_id')

  if (!events || events.length === 0) {
    return json({ mode: 'daily', message: 'no events today', sent: 0 })
  }

  const filtered = await filterByNotifEnabled(supa, events)
  if (filtered.length === 0) {
    return json({ mode: 'daily', message: 'all users muted', sent: 0 })
  }

  const byUser: Record<string, any[]> = {}
  const seen: Record<string, Set<string>> = {}   // 유저별 같은 일정(복사본·같은 제목과 시간) 중복 제거
  for (const ev of filtered) {
    if (!byUser[ev.user_id]) { byUser[ev.user_id] = []; seen[ev.user_id] = new Set<string>() }
    const keys = sameEventKeys(ev)
    if (keys.some((k) => seen[ev.user_id].has(k))) continue  // 같은 일정 → 1회만 집계
    for (const k of keys) seen[ev.user_id].add(k)
    byUser[ev.user_id].push(ev)
  }

  const off = await prefOffSet(supa, Object.keys(byUser), 'daily')
  const names = await profileNames(supa, Object.keys(byUser).filter((u) => !off.has(u)))

  let totalSent = 0
  let totalFcm = 0
  for (const userId of Object.keys(byUser)) {
    if (off.has(userId)) continue
    const evs = byUser[userId]
    const count = evs.length
    evs.sort((a: any, b: any) => (a.time || 'zz').localeCompare(b.time || 'zz'))
    const firstRoomId = evs[0].room_id
    // ECHO 말투(2026-12-17) — '좋은 아침이에요! 오늘 일정 3개' + '첫 일정은 오전 10:00 "회의". 이어서 …' (제목 뒤 조사는 받침을 몰라 안 붙임)
    const { title, body } = echoDigest(names[userId], evs)

    await supa.from('notifications').insert({
      user_id: userId,
      title,
      body,
      type: 'digest',
      room_id: firstRoomId,
      event_date: today,
      actor_user_id: userId,
      read: false,
    })

    const result = await pushToUser(supa, userId, {
      title,
      body,
      url: `/?room=${firstRoomId}&date=${today}`,
      tag: `daily-${today}`,
    })
    totalSent += result.sent
    totalFcm += result.fcmSent
  }

  return json({ mode: 'daily', users: Object.keys(byUser).length, prefOff: off.size, sent: totalSent, fcmSent: totalFcm })
}

async function handleEmptyRooms(supa: any) {
  const today = kstDateStr()

  const todayEvents = await eventsOn(supa, today, 'id, room_id')
  const roomsWithEvents = new Set<string>((todayEvents ?? []).map((e: any) => e.room_id))

  const { data: mems } = await supa
    .from('members')
    .select('user_id, room_id, notifications_enabled, is_virtual')
  if (!mems || mems.length === 0) {
    return json({ mode: 'empty-rooms', message: 'no members', sent: 0 })
  }

  const allRoomIds = [...new Set(mems.map((m: any) => m.room_id))]
  const { data: rooms } = await supa
    .from('rooms')
    .select('id, name')
    .in('id', allRoomIds)
  const roomName: Record<string, string> = {}
  for (const r of rooms ?? []) roomName[r.id] = r.name || '방'

  const emptyByUser: Record<string, string[]> = {}
  for (const m of mems) {
    if (m.is_virtual === true) continue
    if (!m.user_id) continue
    if (m.notifications_enabled === false) continue
    if (roomsWithEvents.has(m.room_id)) continue
    if (!emptyByUser[m.user_id]) emptyByUser[m.user_id] = []
    emptyByUser[m.user_id].push(m.room_id)
  }

  const off = await prefOffSet(supa, Object.keys(emptyByUser), 'nudge')

  let totalSent = 0
  let totalFcm = 0
  let userCount = 0
  for (const userId of Object.keys(emptyByUser)) {
    if (off.has(userId)) continue
    const roomIds = emptyByUser[userId]
    if (!roomIds || roomIds.length === 0) continue
    userCount++
    const names = roomIds.map((id) => roomName[id] || '방')
    const firstRoomId = roomIds[0]

    const title = '오늘 일정을 등록해볼까요?'
    let bodyMsg: string
    if (names.length === 1) {
      bodyMsg = `오늘 '${names[0]}'에 등록된 일정이 없어요. 소중한 하루, 일정을 남겨보세요 📅`
    } else {
      const shown = names.slice(0, 2).map((n) => `'${n}'`).join(', ')
      const more = names.length > 2 ? ` 외 ${names.length - 2}곳` : ''
      bodyMsg = `오늘 ${shown}${more}에 등록된 일정이 없어요. 일정을 등록해보세요 📅`
    }

    await supa.from('notifications').insert({
      user_id: userId,
      title,
      body: bodyMsg,
      type: 'empty',
      room_id: firstRoomId,
      event_date: today,
      actor_user_id: userId,
      read: false,
    })

    const result = await pushToUser(supa, userId, {
      title,
      body: bodyMsg,
      url: `/?room=${firstRoomId}&date=${today}`,
      tag: `empty-${today}`,
    })
    totalSent += result.sent
    totalFcm += result.fcmSent
  }

  return json({ mode: 'empty-rooms', users: userCount, prefOff: off.size, sent: totalSent, fcmSent: totalFcm })
}

async function handleBirthday(supa: any) {
  const today = kstDateStr()          // YYYY-MM-DD (KST)
  const mmdd = today.slice(5)         // MM-DD

  const { data: bdayUsers } = await supa
    .from('profiles')
    .select('id, name')
    .eq('birthday', mmdd)
  if (!bdayUsers || bdayUsers.length === 0) {
    return json({ mode: 'birthday', message: 'no birthdays today', sent: 0 })
  }
  const bdayIds = bdayUsers.map((u: any) => u.id)
  const nameById: Record<string, string> = {}
  for (const u of bdayUsers) nameById[u.id] = u.name || '멤버'

  const { data: bdayMems } = await supa
    .from('members')
    .select('user_id, room_id')
    .in('user_id', bdayIds)
  const roomsOfBday: Record<string, Set<string>> = {}
  const firstRoomOf: Record<string, string> = {}
  const allRoomIds = new Set<string>()
  for (const m of bdayMems ?? []) {
    if (!m.room_id) continue
    allRoomIds.add(m.room_id)
    if (!roomsOfBday[m.room_id]) roomsOfBday[m.room_id] = new Set<string>()
    roomsOfBday[m.room_id].add(m.user_id)
    if (!firstRoomOf[m.user_id]) firstRoomOf[m.user_id] = m.room_id
  }

  let totalSent = 0
  let totalFcm = 0
  let recipCount = 0

  if (allRoomIds.size > 0) {
    const { data: roomMems } = await supa
      .from('members')
      .select('user_id, room_id, notifications_enabled, is_virtual')
      .in('room_id', [...allRoomIds])
    const recipMap: Record<string, { names: Set<string>; room: string }> = {}
    for (const m of roomMems ?? []) {
      if (m.is_virtual === true || !m.user_id) continue
      if (m.notifications_enabled === false) continue
      const bset = roomsOfBday[m.room_id]
      if (!bset) continue
      for (const bId of bset) {
        if (bId === m.user_id) continue
        if (!recipMap[m.user_id]) recipMap[m.user_id] = { names: new Set<string>(), room: m.room_id }
        recipMap[m.user_id].names.add(nameById[bId] || '멤버')
      }
    }
    const offRecip = await prefOffSet(supa, Object.keys(recipMap), 'birthday')
    for (const rid of Object.keys(recipMap)) {
      if (offRecip.has(rid)) continue
      const { names, room } = recipMap[rid]
      const arr = [...names]
      const nameStr = arr.length === 1
        ? arr[0]
        : arr.slice(0, 2).join(', ') + (arr.length > 2 ? ` 외 ${arr.length - 2}명` : '')
      const title = `🎂 ${nameStr}님의 생일이에요`
      const body = `오늘은 ${nameStr}님의 생일! 축하 메시지를 남겨보세요 🎉`
      await supa.from('notifications').insert({
        user_id: rid, title, body, type: 'birthday', room_id: room,
        event_date: today, actor_user_id: rid, read: false,
      })
      const r = await pushToUser(supa, rid, { title, body, url: `/?room=${room}`, tag: `bday-${today}` })
      totalSent += r.sent; totalFcm += r.fcmSent; recipCount++
    }
  }

  const offSelf = await prefOffSet(supa, bdayIds, 'birthday')
  for (const b of bdayUsers) {
    if (offSelf.has(b.id)) continue
    const title = '🎂 생일 축하해요!'
    const body = '오늘은 특별한 날이에요. 우리 캘린더가 함께 축하할게요 🎉'
    const room = firstRoomOf[b.id]
    if (room) {
      await supa.from('notifications').insert({
        user_id: b.id, title, body, type: 'birthday_self', room_id: room,
        event_date: today, actor_user_id: b.id, read: false,
      })
    }
    const r = await pushToUser(supa, b.id, { title, body, url: `/`, tag: `bday-self-${today}` })
    totalSent += r.sent; totalFcm += r.fcmSent
  }

  return json({ mode: 'birthday', birthdays: bdayUsers.length, recipients: recipCount, sent: totalSent, fcmSent: totalFcm })
}

/* 무료 체험 종료 하루 전 알림(v22, 2026-10-29 — 사용자 "구독 결제하게 만들 방법" 2번).
   스토어 체험(period_type TRIAL, 실결제 환경)이 12~36시간 뒤 끝나는 사람에게 한 번만(subscriptions.trial_reminded_at).
   자동 갱신을 이미 끈 사람(rc_last_event_type CANCELLATION)에겐 '다시 켜면 그대로' 문구. 결제·계정 안내라 카테고리 설정과 무관. */
async function handleTrialEnd(supa: any) {
  const now = Date.now()
  const from = new Date(now + 12 * 3600e3).toISOString()
  const to = new Date(now + 36 * 3600e3).toISOString()
  const { data: rows } = await supa
    .from('subscriptions')
    .select('id, user_id, expires_at, rc_last_event_type, environment')
    .eq('period_type', 'TRIAL')
    .eq('status', 'active')
    .gte('expires_at', from)
    .lte('expires_at', to)
    .is('trial_reminded_at', null)
  const list = (rows ?? []).filter((r: any) => r.user_id && r.environment !== 'SANDBOX')
  let totalSent = 0, totalFcm = 0
  const seen = new Set<string>()
  for (const r of list) {
    if (seen.has(r.user_id)) continue
    seen.add(r.user_id)
    const cancelled = r.rc_last_event_type === 'CANCELLATION'
    const title = '무료 체험이 내일 끝나요'
    const body = cancelled
      ? '꾸며 둔 테마·스티커·D-day는 구독을 다시 켜면 그대로 이어서 쓸 수 있어요.'
      : '내일부터 정기 구독으로 이어져 테마·스티커·D-day를 계속 쓸 수 있어요. 원하지 않으면 스토어 구독 관리에서 해지할 수 있어요.'
    const p = await pushToUser(supa, r.user_id, { title, body, url: '/', tag: `trial-end-${r.id}` })
    totalSent += p.sent; totalFcm += p.fcmSent
  }
  if (list.length) {
    await supa.from('subscriptions').update({ trial_reminded_at: new Date().toISOString() }).in('id', list.map((r: any) => r.id))
  }
  return json({ mode: 'trial-end', trials: list.length, users: seen.size, sent: totalSent, fcmSent: totalFcm })
}

async function handleReminder(supa: any) {
  const today = kstDateStr()
  const nowKstMin = kstMinutesOfDay()

  // 맞춤 알림(v23) — 정한 일정·할 일은 그 시간에만(실패해도 기본 알림은 보낸다)
  let custom: any
  try { custom = await remindCustom(supa, today, nowKstMin) } catch (e) { custom = { error: String((e as any)?.message ?? e) } }

  // 오늘 이미 보낸 것(reminder_sent_at 이 오늘 KST)은 뺀다 — 반복 줄은 한 줄이라 날마다 다시 보낼 수 있어야 한다
  // 맞춤 알림을 정한 일정(reminders 가 null 아님 — 빈 목록 = 알림 없음)은 1시간 전 기본 알림을 보내지 않는다
  const events = (await eventsOn(supa, today, 'id, user_id, title, time, date, room_id, multi_group_id, reminder_sent_at, reminders', true))
    .filter((e: any) => kstDateOf(e.reminder_sent_at) !== today && (e.reminders === null || e.reminders === undefined))

  if (!events || events.length === 0) {
    return json({ mode: 'reminder', message: 'nothing to remind', sent: 0, custom })
  }

  // 1분마다 돈다 — 시작 60~50분 전 사이 처음 돈 때 한 번(그날 보냈으면 reminder_sent_at 으로 건너뜀)
  const windowStart = nowKstMin + 50
  const windowEnd = nowKstMin + 60

  const targets: any[] = []
  for (const ev of events) {
    const t = String(ev.time)
    const [h, m] = t.split(':').map((s: string) => parseInt(s, 10))
    if (isNaN(h) || isNaN(m)) continue
    const startMin = h * 60 + m
    if (startMin >= windowStart && startMin <= windowEnd) {
      targets.push(ev)
    }
  }

  if (targets.length === 0) {
    return json({ mode: 'reminder', message: 'no events in window', sent: 0, custom })
  }

  const filtered = await filterByNotifEnabled(supa, targets)
  const off = await prefOffSet(supa, [...new Set(filtered.map((e: any) => e.user_id))], 'reminder')

  let totalSent = 0
  let totalFcm = 0
  let reminded = 0

  // 같은 일정(여러 방 복사본 = 같은 multi_group_id, 또는 같은 제목·시간)은 한 유저에게 알림 1회만.
  // (reminder_sent_at은 아래에서 처리한 일정 전체에 기록 → 건너뛴 쪽이 다음 실행에 재알림되지 않음)
  const seen = new Set<string>()
  for (const ev of filtered) {
    if (off.has(ev.user_id)) continue
    const keys = sameEventKeys(ev).map((k) => ev.user_id + '|' + k)
    if (keys.some((k) => seen.has(k))) continue
    for (const k of keys) seen.add(k)
    reminded++

    await supa.from('notifications').insert({
      user_id: ev.user_id,
      title: '1시간 후 일정',
      body: `${ev.title} · ${ev.time}`,
      type: 'reminder',
      room_id: ev.room_id,
      event_date: ev.date,
      actor_user_id: ev.user_id,
      read: false,
    })

    const result = await pushToUser(supa, ev.user_id, {
      title: '1시간 후 일정',
      body: `${ev.title} · ${ev.time}`,
      url: `/?room=${ev.room_id}&date=${ev.date}`,
      tag: `reminder-${ev.multi_group_id || ev.id}`,
    })
    totalSent += result.sent
    totalFcm += result.fcmSent
  }

  const allProcessedIds = targets.map((t: any) => t.id)
  if (allProcessedIds.length > 0) {
    await supa
      .from('events')
      .update({ reminder_sent_at: new Date().toISOString() })
      .in('id', allProcessedIds)
  }

  return json({ mode: 'reminder', processed: allProcessedIds.length, reminded, prefOff: off.size, sent: totalSent, fcmSent: totalFcm, custom })
}

// ───────── 맞춤 알림(v23) ─────────
const REM_MAX_MIN = 10080          // 7일
const REM_GRACE_MIN = 10           // 늦게 돌았을 때 이만큼 지난 것까지는 보낸다

function addDaysKey(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + n))
  return dt.toISOString().slice(0, 10)
}
function dayIndex(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 86400000)
}
function hmMin(t: any): number | null {
  const mm = String(t ?? '').match(/^(\d{1,2}):(\d{2})/)
  if (!mm) return null
  const h = parseInt(mm[1], 10), mi = parseInt(mm[2], 10)
  return h > 23 || mi > 59 ? null : h * 60 + mi
}
function remLabel(m: number): string {
  if (m < 60) return `${m}분`
  if (m % 1440 === 0) return `${m / 1440}일`
  if (m % 60 === 0) return `${m / 60}시간`
  return `${Math.floor(m / 60)}시간 ${m % 60}분`
}
const DOW_KO = ['일', '월', '화', '수', '목', '금', '토']
function remBody(title: string, day: string, time: string, today: string): string {
  const hm = String(time).slice(0, 5)
  if (day === today) return `${title} · ${hm}`
  const [y, m, d] = day.split('-').map(Number)
  const dow = DOW_KO[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${title} · ${m}/${d}(${dow}) ${hm}`
}
function remList(v: any): number[] {
  if (!Array.isArray(v)) return []
  return [...new Set(v.map((x: any) => Number(x)).filter((x: number) => Number.isInteger(x) && x >= 0 && x <= REM_MAX_MIN))]
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type RemCand = { kind: 'e' | 't'; item_id: string; occ: string; minutes: number; at_min: number; user_id: string; room_id: string;
  title: string; time: string; multi_group_id?: string | null }

// 지금 보낼 맞춤 알림 — 오늘~7일 뒤 발생 중 '시작 - N분' 이 지금(10분 안 지난 것까지)인 것
async function remindCustom(supa: any, today: string, nowMin: number) {
  const nowAbs = dayIndex(today) * 1440 + nowMin
  const days: string[] = []
  for (let i = 0; i <= 7; i++) days.push(addDaysKey(today, i))
  const last = days[days.length - 1]
  const cands: RemCand[] = []
  const due = (kind: 'e' | 't', row: any, day: string, time: any, mins: number[], users: string[]) => {
    const st = hmMin(time)
    if (st === null) return
    const startAbs = dayIndex(day) * 1440 + st
    for (const m of mins) {
      const fire = startAbs - m
      if (nowAbs >= fire && nowAbs - fire <= REM_GRACE_MIN) {
        for (const u of users) {
          cands.push({ kind, item_id: row.id, occ: day, minutes: m, at_min: st, user_id: u, room_id: row.room_id,
            title: String(row.title ?? ''), time: String(time).slice(0, 5), multi_group_id: row.multi_group_id ?? null })
        }
      }
    }
  }

  // 일정 — 오늘~7일 뒤 날짜 줄 + 그 전에 시작한 반복 줄
  const evs = await fetchAll(() => supa.from('events')
    .select(`id, user_id, title, time, date, room_id, multi_group_id, reminders, ${REPEAT_COLS}`)
    .not('reminders', 'is', null).not('time', 'is', null).lte('date', last)
    .or(`date.gte.${today},repeat_type.in.(daily,weekly,monthly,yearly,lunar),recurring_yearly.eq.true`))
  // 기간 일정(range_group_id)은 첫날 줄만 — 날마다 알리지 않는다
  const gids = [...new Set(evs.map((e: any) => e.range_group_id).filter(Boolean))]
  const firstOf: Record<string, string> = {}
  if (gids.length) {
    const rows = await fetchAll(() => supa.from('events').select('id, range_group_id, date').in('range_group_id', gids))
    for (const r of rows) if (!firstOf[r.range_group_id] || r.date < firstOf[r.range_group_id]) firstOf[r.range_group_id] = r.date
  }
  for (const e of evs) {
    const mins = remList(e.reminders)
    if (!mins.length) continue
    if (e.range_group_id && firstOf[e.range_group_id] && e.date !== firstOf[e.range_group_id]) continue
    for (const d of days) if (occursOn(e, d, lunarToSolar)) due('e', e, d, e.time, mins, [e.user_id])
  }

  // 할 일 — 시작 시간이 있는 것. 한 번짜리는 시작일(여러 날은 고른 날마다), 반복은 발생일마다. 끝낸 할 일은 안 보냄.
  const tds = await fetchAll(() => supa.from('todos')
    .select('id, user_id, room_id, title, todo_type, start_date, end_date, multi_dates, start_time, is_done, member_keys, multi_group_id, reminders, repeat_type, repeat_weekdays, repeat_monthly_mode, repeat_nth_week, repeat_until, repeat_interval, repeat_count, repeat_lunar_month, repeat_lunar_day, repeat_except')
    .not('reminders', 'is', null).not('start_time', 'is', null))
  for (const t of tds) {
    const mins = remList(t.reminders)
    if (!mins.length || !t.start_date) continue
    const rep = t.repeat_type && t.repeat_type !== 'none'
    if (!rep && t.is_done) continue
    const users = [...new Set([t.user_id, ...(Array.isArray(t.member_keys) ? t.member_keys : []).filter((k: string) => UUID_RE.test(String(k)))])]
      .filter(Boolean) as string[]
    for (const d of days) {
      let on = false
      if (rep) on = occursOn({ ...t, date: t.start_date }, d, lunarToSolar)
      else if (t.todo_type === 'multi' && Array.isArray(t.multi_dates)) on = t.multi_dates.includes(d)
      else on = t.start_date === d
      if (on) due('t', t, d, t.start_time, mins, users)
    }
  }
  if (!cands.length) return { due: 0, sent: 0 }

  // 이미 보낸 것 빼기
  const ids = [...new Set(cands.map((c) => c.item_id))]
  const { data: logged } = await supa.from('reminder_log').select('kind, item_id, occ, minutes, user_id, at_min')
    .in('item_id', ids).gte('occ', today)
  // 같은 시작 시각에 보낸 것만 '보냄' — 시작 시간을 바꾸면 새 시각으로 다시(예전 줄 at_min=-1 은 어느 시각이든 보냄)
  const done = new Set((logged ?? []).map((r: any) => `${r.kind}|${r.item_id}|${r.occ}|${r.minutes}|${r.user_id}|${r.at_min ?? -1}`))
  const fresh = cands.filter((c) => {
    const k = `${c.kind}|${c.item_id}|${c.occ}|${c.minutes}|${c.user_id}`
    return !done.has(`${k}|${c.at_min}`) && !done.has(`${k}|-1`)
  })
  if (!fresh.length) return { due: cands.length, sent: 0 }

  // 그 방 알림을 끈 사람·'일정 알림' 을 끈 사람은 빼고(기록은 남겨 다시 보지 않게)
  const enabledRows = await filterByNotifEnabled(supa, fresh)
  const enabled = new Set(enabledRows)
  const off = await prefOffSet(supa, [...new Set(fresh.map((c) => c.user_id))], 'reminder')

  let sent = 0, fcm = 0, reminded = 0
  const seen = new Set<string>()
  for (const c of fresh) {
    if (!enabled.has(c) || off.has(c.user_id)) continue
    // 여러 방 복사본·같은 제목·시간은 한 사람에게 한 번
    const keys = (c.kind === 'e' ? sameEventKeys(c) : ['t:' + c.title + '|' + c.time, ...(c.multi_group_id ? ['m:' + c.multi_group_id] : [])])
      .map((k) => `${c.user_id}|${c.kind}|${c.occ}|${c.minutes}|${k}`)
    if (keys.some((k) => seen.has(k))) continue
    for (const k of keys) seen.add(k)
    reminded++
    const what = c.kind === 'e' ? '일정' : '할 일'
    const title = c.minutes === 0 ? `지금 시작하는 ${what}` : `${remLabel(c.minutes)} 후 ${what}`
    const body = remBody(c.title, c.occ, c.time, today)
    await supa.from('notifications').insert({
      user_id: c.user_id, title, body, type: 'reminder', room_id: c.room_id, event_date: c.occ,
      actor_user_id: c.user_id, read: false,
    })
    const r = await pushToUser(supa, c.user_id, {
      title, body, url: `/?room=${c.room_id}&date=${c.occ}`,
      tag: `reminder-${c.multi_group_id || c.item_id}-${c.occ}-${c.minutes}`,
    })
    sent += r.sent
    fcm += r.fcmSent
  }
  const logRows = fresh.map((c) => ({ kind: c.kind, item_id: c.item_id, occ: c.occ, minutes: c.minutes, user_id: c.user_id, at_min: c.at_min }))
  await supa.from('reminder_log').upsert(logRows, { onConflict: 'kind,item_id,occ,minutes,user_id,at_min', ignoreDuplicates: true })
  return { due: cands.length, fresh: fresh.length, reminded, sent, fcmSent: fcm }
}

async function filterByNotifEnabled(supa: any, events: any[]): Promise<any[]> {
  if (events.length === 0) return []
  const userIds = [...new Set(events.map(e => e.user_id))]
  const roomIds = [...new Set(events.map(e => e.room_id))]
  const { data: mems } = await supa
    .from('members')
    .select('user_id, room_id, notifications_enabled')
    .in('user_id', userIds)
    .in('room_id', roomIds)

  const enabled = new Set<string>()
  for (const m of mems ?? []) {
    if (m.notifications_enabled !== false) {
      enabled.add(`${m.user_id}|${m.room_id}`)
    }
  }

  return events.filter(ev => enabled.has(`${ev.user_id}|${ev.room_id}`))
}

// 반환 fcmSent = '앱으로 보낸 수'(안드로이드 FCM + iOS APNs 합계). 호출부 집계 이름은 그대로 둔다.
async function pushToUser(supa: any, userId: string, payload: any): Promise<{ sent: number; fcmSent: number }> {
  const payloadStr = JSON.stringify(payload)
  const sa = getFcmSA()

  // 기기 토큰 조회 — platform 으로 iOS(APNs) / 그 외(FCM) 를 가른다.
  // ⚠️ 예전엔 FCM 시크릿(sa)이 없으면 조회 자체를 건너뛰었는데, 그러면 iOS 도 같이 막힌다.
  const { data: allTokens } = await supa
    .from('fcm_tokens')
    .select('id, token, platform')
    .eq('user_id', userId)
  const deviceTokens = allTokens ?? []
  const iosTokens = deviceTokens.filter((t: any) => t.platform === 'ios')
  const fcmTokens = deviceTokens.filter((t: any) => t.platform !== 'ios')
  const hasApp = deviceTokens.length > 0     // 앱이 있으면 웹푸시는 건너뜀(이중 알림 방지)

  let sent = 0
  if (!hasApp) {
    const { data: subs } = await supa
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', userId)

    const toDelete: number[] = []
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payloadStr,
          { urgency: 'high', TTL: 86400 }
        )
        sent++
      } catch (e: any) {
        if (e?.statusCode === 410 || e?.statusCode === 404) {
          toDelete.push(s.id)
        } else {
          console.warn('push fail user=', userId, 'endpoint=', s.endpoint, e?.statusCode)
        }
      }
    }
    if (toDelete.length > 0) {
      await supa.from('push_subscriptions').delete().in('id', toDelete)
    }
  }

  // ── iOS: APNs 직접 발송 ──
  const apnsSent = await sendApns(iosTokens.map((t: any) => ({
    id: t.id,
    token: t.token,
    title: payload.title || '우리 캘린더',
    body: payload.body || '',
    url: payload.url || '/',
    tag: payload.tag || 'wuri-calendar',
  })))

  // ── Android: FCM 발송 ──
  let fcmSent = 0
  try {
    if (sa && fcmTokens.length > 0) {
      const accessToken = await getFcmAccessToken(sa)
      for (const row of fcmTokens) {
        try {
          const r = await fetch(
            `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                message: {
                  token: row.token,
                  notification: { title: payload.title || '우리 캘린더', body: payload.body || '' },
                  data: { url: String(payload.url || '/'), tag: String(payload.tag || 'wuri-calendar') },
                  android: {
                    priority: 'high',
                    notification: {
                      default_sound: true,
                      channel_id: 'uri_high',
                      notification_priority: 'PRIORITY_HIGH',
                    },
                  },
                },
              }),
            }
          )
          if (r.ok) {
            fcmSent++
            await supa.from('fcm_tokens').update({ last_used_at: new Date().toISOString() }).eq('id', row.id)
          } else {
            const errBody = await r.text()
            if (
              r.status === 404 ||
              errBody.includes('UNREGISTERED') ||
              errBody.includes('NOT_FOUND') ||
              errBody.includes('INVALID_ARGUMENT')
            ) {
              await supa.from('fcm_tokens').delete().eq('id', row.id)
            }
            console.warn('FCM 발송 실패:', r.status, errBody.slice(0, 200))
          }
        } catch (e: any) {
          console.warn('FCM 단건 발송 예외:', e?.message ?? e)
        }
      }
    }
  } catch (e: any) {
    console.warn('FCM 발송 블록 스킵:', e?.message ?? e)
  }

  return { sent, fcmSent: fcmSent + apnsSent }
}

// ── 오늘 보이는 일정(반복 포함) ──
const REPEAT_COLS = 'repeat_type, recurring_yearly, repeat_weekdays, repeat_monthly_mode, repeat_nth_week, repeat_until, repeat_interval, repeat_count, repeat_lunar_month, repeat_lunar_day, repeat_except, range_group_id'

function lunarToSolar(ly: number, lm: number, ld: number) {
  try {
    const c = new (KoreanLunarCalendar as any)()
    if (!c.setLunarDate(ly, lm, ld, false)) return null
    const s = c.getSolarCalendar()
    return s && s.year ? { year: s.year, month: s.month, day: s.day } : null
  } catch (_e) { return null }
}

// 한 번에 1000줄 제한을 넘어 끝까지(id 순)
async function fetchAll(build: () => any): Promise<any[]> {
  const out: any[] = []
  for (let i = 0; i < 50; i++) {
    const { data, error } = await build().order('id').range(i * 1000, i * 1000 + 999)
    if (error) throw error
    out.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }
  return out
}

// day 에 보이는 일정 — 그날 줄(건너뛴 날 제외) + 그 전에 시작한 반복 줄의 그날 발생(date 를 day 로 바꿔 돌려준다).
// 기간+반복(같은 range_group_id 여러 줄)은 사이클 시작일에만 — 이어지는 날마다 알리지 않는다.
async function eventsOn(supa: any, day: string, cols: string, onlyTimed = false): Promise<any[]> {
  const sel = `${cols}, ${REPEAT_COLS}`
  const sameDay = await fetchAll(() => {
    let q = supa.from('events').select(sel).eq('date', day)
    if (onlyTimed) q = q.not('time', 'is', null)
    return q
  })
  const reps = await fetchAll(() => {
    let q = supa.from('events').select(sel).lt('date', day)
      .or('repeat_type.in.(daily,weekly,monthly,yearly,lunar),recurring_yearly.eq.true')
    if (onlyTimed) q = q.not('time', 'is', null)
    return q
  })
  const span: Record<string, number> = {}
  const gids = [...new Set(reps.map((e: any) => e.range_group_id).filter(Boolean))]
  if (gids.length) {
    const rows = await fetchAll(() => supa.from('events').select('id, range_group_id').in('range_group_id', gids))
    for (const r of rows) span[r.range_group_id] = (span[r.range_group_id] ?? 0) + 1
  }
  const out = sameDay.filter((e: any) => occursOn(e, day, lunarToSolar))
  for (const e of reps) {
    const sd = e.range_group_id ? Math.max(1, span[e.range_group_id] ?? 1) : 1
    if (occursOn(e, day, lunarToSolar, sd)) out.push({ ...e, date: day, origin_date: e.date })
  }
  return out
}

function kstDateOf(ts: string | null | undefined): string | null {
  if (!ts) return null
  const t = new Date(ts).getTime()
  if (isNaN(t)) return null
  return new Date(t + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

function kstDateStr() {
  const now = new Date()
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000)
  return kst.toISOString().slice(0, 10)
}
function kstMinutesOfDay() {
  const now = new Date()
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000)
  return kst.getUTCHours() * 60 + kst.getUTCMinutes()
}

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
