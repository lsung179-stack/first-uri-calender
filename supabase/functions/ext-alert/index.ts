// 우리 캘린더 — 외부 캘린더 연결 오류 푸시. 함수 이름: ext-alert (2026-12-28)
// DB 의 app_private.ext_alert_run()(pg_cron 'ext-alert', 15분마다)이 알릴 것이 있을 때만 부른다.
// 앱 안 알림 줄은 DB 가 이미 넣었고 여기서는 휴대폰 푸시만 보낸다. 보내는 규칙은 push-cron pushToUser 와 같다
// (앱이 있으면 웹푸시는 건너뜀 · iPhone 은 push-apns · 안드로이드는 FCM). service_role 키로 부른 요청만 받는다.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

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

const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } })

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

type Item = { user_id: string; title: string; body: string; url: string; tag: string }

async function pushOne(supa: any, it: Item, sa: any, at: { v?: string }) {
  const { title, body, url, tag } = it
  const { data: toks } = await supa.from('fcm_tokens').select('id, token, platform').eq('user_id', it.user_id)
  const list = toks ?? []
  let web = 0, fcm = 0, apns = 0
  if (!list.length) {
    const { data: subs } = await supa.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', it.user_id)
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title, body, url, tag }), { urgency: 'high', TTL: 86400 })
        web++
      } catch (e: any) {
        if (e?.statusCode === 410 || e?.statusCode === 404) await supa.from('push_subscriptions').delete().eq('id', s.id)
      }
    }
  }
  const ios = list.filter((t: any) => t.platform === 'ios')
  if (ios.length) {
    try {
      const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/push-apns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}` },
        body: JSON.stringify({ items: ios.map((t: any) => ({ id: t.id, token: t.token, title, body, url, tag })) }),
      })
      apns = Number((await r.json())?.sent ?? 0)
    } catch (e: any) { console.warn('apns', e?.message ?? e) }
  }
  const and = list.filter((t: any) => t.platform !== 'ios')
  if (sa && and.length) {
    try {
      at.v ??= await fcmToken(sa)
      for (const t of and) {
        const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${at.v}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: {
            token: t.token,
            notification: { title, body },
            data: { url, tag },
            android: { priority: 'high', notification: { default_sound: true, channel_id: 'uri_high', notification_priority: 'PRIORITY_HIGH' } },
          } }),
        })
        if (r.ok) fcm++
        else console.warn('fcm', r.status, (await r.text()).slice(0, 120))
      }
    } catch (e: any) { console.warn('fcm', e?.message ?? e) }
  }
  return { web, fcm, apns }
}

Deno.serve(async (req) => {
  if (!isServiceRole(req)) return json({ error: 'Forbidden' }, 403)
  const b = await req.json().catch(() => ({}))
  const items = (Array.isArray(b?.items) ? b.items : [])
    .filter((x: any) => typeof x?.user_id === 'string' && typeof x?.title === 'string' && typeof x?.url === 'string' && /^\/(?![\/\\])/.test(x.url))
    .slice(0, 500) as Item[]
  if (!items.length) return json({ ok: true, items: 0 })
  const vp = Deno.env.get('VAPID_PUBLIC_KEY'), vk = Deno.env.get('VAPID_PRIVATE_KEY')
  if (vp && vk) webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'https://first-uri-calender.vercel.app', vp, vk)
  let sa: any = null
  try { sa = JSON.parse(Deno.env.get('FCM_SERVICE_ACCOUNT') ?? '') } catch (_e) { sa = null }
  const supa = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const at: { v?: string } = {}
  const sum = { ok: true, items: items.length, web: 0, fcm: 0, apns: 0 }
  for (const it of items) {
    const r = await pushOne(supa, it, sa, at)
    sum.web += r.web; sum.fcm += r.fcm; sum.apns += r.apns
  }
  return json(sum)
})
