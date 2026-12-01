// 우리 캘린더 V2 — 푸시 발송 Edge Function (Web Push + FCM + APNs)
// 함수 이름: send-push
// 발송 규칙(중복 방지): 한 유저가 앱(기기 토큰)을 가지고 있으면 그 유저의 웹푸시(크롬/PWA)는
//   건너뛴다 → 앱 알림 + 크롬 알림 이중 발송 방지. 앱이 없는 유저만 웹푸시로 보낸다.
// 헤드업: FCM 메시지에 고중요도 채널(uri_high) + PRIORITY_HIGH 지정.
// kind(선택): 알림 카테고리('event'|'todo'|'social' 등). 수신자 profiles.notif_prefs[kind]===false면 제외.
//   kind 미전달(구버전 클라이언트)이면 카테고리 필터 없이 기존과 동일하게 발송.
//
// [2026-08-19 v9] 플랫폼 분기 — fcm_tokens.platform 기준
//   android → FCM v1,  ios → push-apns 함수가 APNs(api.push.apple.com)로 직접 발송.
//   iOS를 FCM으로 보내려면 Firebase 콘솔에 iOS 앱 등록 + APNs 키 업로드가 선행돼야 해서
//   계속 막혀 있었다 → 콘솔을 거치지 않고 APNs로 직접 보낸다.
//
// [2026-12-01 v13] 보안 점검 — 알림을 누르면 열 주소(url)는 이 앱 안의 경로('/…')만 허용
//   ('//다른사이트' 같은 주소로 피싱 페이지를 여는 알림 막기). 제목·본문·tag 길이 제한,
//   받는 사람 수 상한(200명). 이 파일이 배포본과 같은 소스다.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY')!
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY')!
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:lsung179@gmail.com'

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE)

const MAX_RECIPIENTS = 200

// 알림 누르면 열 주소: '/' 로 시작하는 이 앱 안의 경로만. '//…'·'/\…'(다른 사이트로 해석됨)·그 외는 '/'.
function safeUrl(u: unknown): string {
  if (typeof u !== 'string') return '/'
  const s = u.trim().slice(0, 500)
  if (s.charAt(0) !== '/' || s.charAt(1) === '/' || s.charAt(1) === '\\') return '/'
  if (/[\u0000-\u001f\u007f]/.test(s)) return '/'
  try {
    const base = 'https://first-uri-calender.vercel.app'
    return new URL(s, base).origin === base ? s : '/'
  } catch (_e) { return '/' }
}

function clip(v: unknown, n: number, fb: string): string {
  const s = typeof v === 'string' ? v : (v == null ? '' : String(v))
  const t = Array.from(s).slice(0, n).join('')
  return t || fb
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

// iOS 토큰은 push-apns 함수에 넘겨 APNs로 직접 보낸다(죽은 토큰 정리도 그쪽에서).
async function sendApns(items: any[]): Promise<{ sent: number; total: number }> {
  if (!items.length) return { sent: 0, total: 0 }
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
    return { sent: Number(j?.sent ?? 0), total: items.length }
  } catch (e: any) {
    console.warn('APNs 발송 실패:', e?.message ?? e)
    return { sent: 0, total: items.length }
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    if (!authHeader.startsWith('Bearer ')) {
      return json({ error: 'Unauthorized: missing Bearer token' }, 401)
    }

    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: { user }, error: authErr } = await supabaseAuth.auth.getUser()
    if (authErr || !user) {
      return json({ error: 'Unauthorized: invalid token' }, 401)
    }

    const reqBody = await req.json()
    const user_ids = reqBody?.user_ids
    if (!Array.isArray(user_ids) || user_ids.length === 0) {
      return json({ error: 'user_ids array required' }, 400)
    }
    const title = clip(reqBody?.title, 80, '우리 캘린더')
    const body = clip(reqBody?.body, 300, '')
    const url = safeUrl(reqBody?.url)
    const tag = clip(reqBody?.tag, 64, 'wuri-calendar')
    const kind = typeof reqBody?.kind === 'string' ? reqBody.kind.slice(0, 32) : null

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: callerMems } = await supabaseAdmin
      .from('members')
      .select('room_id')
      .eq('user_id', user.id)
    const callerRoomIds = (callerMems ?? []).map((m: any) => m.room_id)

    let allowedSet = new Set<string>([user.id])
    if (callerRoomIds.length > 0) {
      const { data: roomMems } = await supabaseAdmin
        .from('members')
        .select('user_id')
        .in('room_id', callerRoomIds)
      for (const m of roomMems ?? []) if (m.user_id) allowedSet.add(m.user_id)
    }

    let allowedIds = Array.from(new Set(
      user_ids.filter((id: unknown) => typeof id === 'string' && allowedSet.has(id))
    )).slice(0, MAX_RECIPIENTS) as string[]
    if (allowedIds.length === 0) {
      return json({ error: 'Forbidden: target users not in your rooms' }, 403)
    }

    // ── 카테고리 설정 필터: notif_prefs[kind]===false 인 수신자 제외 ──
    if (kind) {
      try {
        const { data: profs } = await supabaseAdmin
          .from('profiles')
          .select('id, notif_prefs')
          .in('id', allowedIds)
        const off = new Set<string>()
        for (const p of profs ?? []) {
          if (p.notif_prefs && p.notif_prefs[kind] === false) off.add(p.id)
        }
        allowedIds = allowedIds.filter((id: string) => !off.has(id))
      } catch (_e) { /* 필터 실패 시 기존 동작(전체 발송) 유지 */ }
      if (allowedIds.length === 0) {
        return json({ message: '수신자가 모두 이 알림을 꺼둠', sent: 0, total: 0, fcmSent: 0, fcmTotal: 0, apnsSent: 0, apnsTotal: 0, kindFiltered: true })
      }
    }

    // ── 기기 토큰 조회: 앱(네이티브) 있는 유저의 웹푸시는 건너뜀(이중 알림 방지) ──
    const { data: allTokens } = await supabaseAdmin
      .from('fcm_tokens')
      .select('id, token, user_id, platform')
      .in('user_id', allowedIds)
    const deviceTokens = allTokens ?? []
    const nativeUsers = new Set<string>()
    for (const t of deviceTokens) nativeUsers.add(t.user_id)

    const iosTokens = deviceTokens.filter((t: any) => t.platform === 'ios')
    const fcmTokens = deviceTokens.filter((t: any) => t.platform !== 'ios')

    // ── push_subscriptions 조회 ──
    const { data: subs, error: subErr } = await supabaseAdmin
      .from('push_subscriptions')
      .select('id, user_id, endpoint, p256dh, auth')
      .in('user_id', allowedIds)
    if (subErr) throw subErr

    const payload = JSON.stringify({ title, body, url, tag })

    // ── Web Push (앱 있는 유저는 스킵) ──
    const results: any[] = []
    for (const sub of subs ?? []) {
      if (nativeUsers.has(sub.user_id)) { results.push({ id: sub.id, ok: true, skipped: 'has-app' }); continue }
      try {
        await webpush.sendNotification({
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        }, payload, { urgency: 'high', TTL: 86400 })
        results.push({ id: sub.id, ok: true })
        await supabaseAdmin
          .from('push_subscriptions')
          .update({ last_used_at: new Date().toISOString() })
          .eq('id', sub.id)
      } catch (e: any) {
        const statusCode = e?.statusCode ?? 0
        results.push({ id: sub.id, ok: false, statusCode, message: e?.message })
        if (statusCode === 410 || statusCode === 404) {
          await supabaseAdmin.from('push_subscriptions').delete().eq('id', sub.id)
        }
      }
    }

    // ── iOS: APNs 직접 발송 ──
    const apns = await sendApns(iosTokens.map((t: any) => ({
      id: t.id,
      token: t.token,
      title,
      body,
      url,
      tag,
    })))

    // ── Android: FCM 발송 ──
    const saRaw = Deno.env.get('FCM_SERVICE_ACCOUNT')
    let sa: any = null
    if (saRaw) { try { sa = JSON.parse(saRaw) } catch (_e) { sa = null } }
    let fcmSent = 0
    const fcmTotal = fcmTokens.length
    try {
      if (sa && fcmTokens.length) {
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
                    notification: { title, body },
                    data: { url, tag },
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
              await supabaseAdmin
                .from('fcm_tokens')
                .update({ last_used_at: new Date().toISOString() })
                .eq('id', row.id)
            } else {
              const errBody = await r.text()
              if (
                r.status === 404 ||
                errBody.includes('UNREGISTERED') ||
                errBody.includes('NOT_FOUND') ||
                errBody.includes('INVALID_ARGUMENT')
              ) {
                await supabaseAdmin.from('fcm_tokens').delete().eq('id', row.id)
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

    const sent = results.filter(r => r.ok && !r.skipped).length
    if (sent === 0 && fcmSent === 0 && apns.sent === 0 && (subs?.length ?? 0) === 0 && deviceTokens.length === 0) {
      return json({ message: '구독된 디바이스가 없습니다', sent: 0, total: 0, fcmSent: 0, fcmTotal: 0, apnsSent: 0, apnsTotal: 0 })
    }
    return json({ sent, total: results.length, fcmSent, fcmTotal, apnsSent: apns.sent, apnsTotal: apns.total, results })
  } catch (e: any) {
    return json({ error: 'push failed' }, 500)
  }
})

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
