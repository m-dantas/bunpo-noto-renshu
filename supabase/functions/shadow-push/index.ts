// Edge Function "shadow-push": lembretes do shadowing por Web Push às 8h e às 20h (hora local de cada aparelho).
//
// Chamada de dois jeitos:
//  - pelo agendador (pg_cron, de hora em hora, header x-cron-secret): para cada aparelho inscrito cuja hora local
//    é 8 ou 20 e que ainda não recebeu o aviso dessa hora hoje, confere o treino do dia e manda (ou não) o lembrete;
//  - pelo app, logado (Authorization: Bearer <token do usuário>, body { test: true }): manda um aviso de teste
//    só para os aparelhos desse usuário.
//
// Arquivo único e sem dependências (Web Crypto + fetch): dá para colar no editor do painel do Supabase.
// Segredos (Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET.
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o Supabase já fornece. Nenhum texto do livro passa por aqui.

// deno-lint-ignore no-explicit-any
const Deno = (globalThis as any).Deno as { env: { get(k: string): string | undefined }; serve(h: (r: Request) => Promise<Response>): void } | undefined

const HOURS = [8, 20]
const MIN_DAY = 60 // segundos: um dia conta para a sequência com 1 minuto de treino (como no app)

// ---------- base64url ----------
export const b64u = {
  enc: (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0)),
}
const te = new TextEncoder()
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o }
async function hmac(key: Uint8Array, data: Uint8Array) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data))
}

// ---------- VAPID (RFC 8292): JWT ES256 assinado com a chave privada do servidor ----------
export async function vapidAuth(endpoint: string, pub: string, priv: string, subject: string) {
  const raw = b64u.dec(pub) // 65 bytes: 0x04 || x || y
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64u.enc(raw.slice(1, 33)), y: b64u.enc(raw.slice(33, 65)), d: priv, ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const head = b64u.enc(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const body = b64u.enc(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })))
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(`${head}.${body}`)) // r || s (64 bytes)
  return `vapid t=${head}.${body}.${b64u.enc(sig)}, k=${pub}`
}

// ---------- criptografia da mensagem (RFC 8291, aes128gcm) ----------
export async function encrypt(payload: Uint8Array, p256dh: string, auth: string) {
  const ua = b64u.dec(p256dh), secret = b64u.dec(auth)
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey))
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256))
  const prkKey = await hmac(secret, shared)
  const ikm = (await hmac(prkKey, cat(te.encode('WebPush: info\0'), ua, asPub, new Uint8Array([1])))).slice(0, 32)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const prk = await hmac(salt, ikm)
  const cek = (await hmac(prk, cat(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16)
  const nonce = (await hmac(prk, cat(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12)
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(payload, new Uint8Array([2]))))
  const rs = new Uint8Array([0, 0, 16, 0]) // tamanho do registro: 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct)
}

export type Sub = { endpoint: string; p256dh: string; auth: string }
export async function sendPush(sub: Sub, msg: object, vapid: { pub: string; priv: string; subject: string }) {
  const body = await encrypt(te.encode(JSON.stringify(msg)), sub.p256dh, sub.auth)
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { Authorization: await vapidAuth(sub.endpoint, vapid.pub, vapid.priv, vapid.subject), TTL: '14400', Urgency: 'normal',
      'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' },
    body,
  })
  return r.status
}

// ---------- o que dizer: depende do treino de hoje ----------
// minutes: treino de hoje; goal: meta (min); streak: dias seguidos até ontem/hoje. null = não mandar nada.
export function message(hour: number, minutes: number, goal: number, streak: number, lang = 'pt') {
  if (minutes >= goal) return null // meta cumprida: sem aviso
  const en = lang === 'en', left = Math.max(1, Math.ceil(goal - minutes))
  if (hour < 12) {
    return en
      ? { title: 'Good morning! Time for shadowing', body: `Today's goal: ${goal} min.` + (streak ? ` 🔥 ${streak}-day streak, keep it going!` : ' Start a new streak today.') }
      : { title: 'Bom dia! Hora do shadowing', body: `Meta de hoje: ${goal} min.` + (streak ? ` 🔥 Sequência de ${streak} dias, continue!` : ' Comece uma sequência hoje.') }
  }
  if (minutes < 1) {
    return en
      ? { title: "You haven't practiced today yet", body: streak ? `Your ${streak}-day streak is at risk. ${goal} min is enough.` : `How about ${goal} minutes of shadowing before bed?` }
      : { title: 'Você ainda não treinou hoje', body: streak ? `Sua sequência de ${streak} dias está em risco. ${goal} min resolvem.` : `Que tal ${goal} minutos de shadowing antes de dormir?` }
  }
  return en
    ? { title: 'Almost there!', body: `${left} min left to reach today's goal.` }
    : { title: 'Quase lá!', body: `Faltam ${left} min para atingir sua meta de hoje.` }
}

// data e hora locais num fuso (ex.: America/Sao_Paulo)
export function localNow(tz: string, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(now).map(x => [x.type, x.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour }
}
const prevDay = (d: string) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10) }
// sequência como no app: hoje ainda sem treino não quebra (conta até ontem)
export function streakOf(secByDay: Record<string, number>, today: string) {
  let d = today, n = 0
  if ((secByDay[d] || 0) < MIN_DAY) d = prevDay(d)
  while ((secByDay[d] || 0) >= MIN_DAY) { n++; d = prevDay(d) }
  return n
}

// ---------- banco (PostgREST com a chave de serviço) ----------
const env = (k: string) => Deno?.env.get(k) || ''
async function db(path: string, init: RequestInit = {}) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, {
    ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  })
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`)
  return r.status === 204 ? null : r.json()
}
type Row = Sub & { user_id: string; tz: string; lang: string; last_sent: Record<string, string> }

async function userStats(uid: string, today: string) {
  const since = new Date(Date.parse(today) - 120 * 864e5).toISOString().slice(0, 10)
  const [logs, state] = await Promise.all([
    db(`shadow_log?select=day,seconds&user_id=eq.${uid}&day=gte.${since}`),
    db(`shadow_state?select=data&user_id=eq.${uid}`),
  ])
  const byDay: Record<string, number> = {}
  for (const r of logs) byDay[r.day] = (byDay[r.day] || 0) + r.seconds
  return { minutes: (byDay[today] || 0) / 60, goal: state[0]?.data?.goal?.min || 10, streak: streakOf(byDay, today) }
}

async function deliver(row: Row, msg: object, vapid: { pub: string; priv: string; subject: string }) {
  const st = await sendPush(row, msg, vapid)
  if (st === 404 || st === 410) await db(`shadow_push?endpoint=eq.${encodeURIComponent(row.endpoint)}`, { method: 'DELETE' }) // inscrição expirada
  return st
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (o: object, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

// qualquer erro volta como { error } (com CORS), para o app mostrar o motivo; o detalhe também vai para os Logs da função
export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try { return await route(req) } catch (e) {
    console.error(e)
    return json({ error: String((e as Error)?.message || e) }, 500)
  }
}

async function route(req: Request): Promise<Response> {
  const vapid = { pub: env('VAPID_PUBLIC_KEY'), priv: env('VAPID_PRIVATE_KEY'), subject: env('VAPID_SUBJECT') || 'mailto:admin@example.com' }
  if (!vapid.pub || !vapid.priv) return json({ error: 'VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY não configurados' }, 500)

  // agendador: de hora em hora
  const cron = env('CRON_SECRET')
  if (cron && req.headers.get('x-cron-secret') === cron) {
    const rows: Row[] = await db('shadow_push?select=endpoint,p256dh,auth,user_id,tz,lang,last_sent')
    const out = []
    for (const row of rows) {
      const { day, hour } = localNow(row.tz || 'America/Sao_Paulo')
      if (!HOURS.includes(hour) || row.last_sent?.[hour] === day) continue
      const s = await userStats(row.user_id, day)
      const msg = message(hour, s.minutes, s.goal, s.streak, row.lang)
      let st = 0
      if (msg) st = await deliver(row, { ...msg, url: '/#/shadowing', tag: 'shadow-' + hour }, vapid)
      if (st !== 404 && st !== 410) {
        await db(`shadow_push?endpoint=eq.${encodeURIComponent(row.endpoint)}`, { method: 'PATCH', body: JSON.stringify({ last_sent: { ...row.last_sent, [hour]: day } }) })
      }
      out.push({ hour, sent: !!msg, status: st })
    }
    return json({ ok: true, checked: rows.length, out })
  }

  // teste pelo app: só os aparelhos do próprio usuário
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  // confere o login com a chave que o próprio app mandou (publicável); serve para chaves antigas e novas do Supabase
  const apikey = req.headers.get('apikey') || env('SUPABASE_ANON_KEY') || env('SUPABASE_SERVICE_ROLE_KEY')
  const u = token ? await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, { headers: { apikey, Authorization: `Bearer ${token}` } }) : null
  if (!u?.ok) return json({ error: `não autorizado (login: ${u ? u.status + ' ' + (await u.text()).slice(0, 200) : 'sem token'})` }, 401)
  const uid = (await u.json()).id
  const rows: Row[] = await db(`shadow_push?select=endpoint,p256dh,auth,user_id,tz,lang,last_sent&user_id=eq.${uid}`)
  const en = rows[0]?.lang === 'en'
  const status = []
  for (const row of rows) {
    status.push(await deliver(row, { title: en ? 'Reminders are on 🔔' : 'Lembretes ativados 🔔', body: en ? "You'll get reminders at 8am and 8pm when you haven't reached your goal." : 'Você vai receber avisos às 8h e às 20h quando ainda não tiver batido a meta.', url: '/#/shadowing/progress', tag: 'shadow-test' }, vapid))
  }
  return json({ ok: true, devices: rows.length, status })
}

if (Deno) Deno.serve(handler)
