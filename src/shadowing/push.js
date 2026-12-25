// Lembretes do shadowing por Web Push (8h e 20h, hora deste aparelho). O aparelho se inscreve no navegador e a
// inscrição vai para a tabela shadow_push (scripts/shadowing/push.sql); quem envia é a Edge Function shadow-push,
// chamada de hora em hora pelo agendador do Supabase. O service worker que mostra o aviso: public/push-sw.js.
import { ref } from 'vue'
import { configured, user, sb } from './store'

const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY // chave pública (vai no JS do site, como a do Supabase)
export const pushReady = !!VAPID && configured
export const pushSupported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const pushOn = ref(false)
export const pushPerm = ref(pushSupported ? Notification.permission : 'unsupported') // default | granted | denied

const key = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0))
// o service worker só existe no app publicado (build); em desenvolvimento não há registro
async function registration() {
  const r = await navigator.serviceWorker.getRegistration()
  if (!r) throw Object.assign(new Error('sem service worker'), { code: 'nosw' })
  return r
}

export async function checkPush() {
  if (!pushSupported || !pushReady) return
  pushPerm.value = Notification.permission
  try { pushOn.value = !!(await (await registration()).pushManager.getSubscription()) } catch (e) { pushOn.value = false }
}

export async function enablePush(lang) {
  const perm = await Notification.requestPermission()
  pushPerm.value = perm
  if (perm !== 'granted') throw Object.assign(new Error('permissão negada'), { code: 'denied' })
  const r = await registration()
  const s = (await r.pushManager.getSubscription()) || (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(VAPID) }))
  const j = s.toJSON()
  const { error } = await (await sb()).from('shadow_push').upsert({
    endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_id: user.value.id,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo', lang: lang === 'pt' ? 'pt' : 'en', // a função escreve em português ou inglês
  })
  if (error) { await s.unsubscribe(); throw error }
  pushOn.value = true
}

export async function disablePush() {
  const s = await (await registration()).pushManager.getSubscription()
  if (s) {
    await (await sb()).from('shadow_push').delete().eq('endpoint', s.endpoint)
    await s.unsubscribe()
  }
  pushOn.value = false
}

// aviso de teste: a função manda só para os aparelhos desta conta
export async function testPush() {
  const { data, error } = await (await sb()).functions.invoke('shadow-push', { body: { test: true } })
  if (error) {
    // a função responde { error } com o motivo; sem isso o supabase-js só diz "non-2xx status code"
    let why = ''
    try { const r = error.context; why = r ? `${r.status} ${(await r.clone().json()).error || ''}` : '' } catch (e) { try { why = `${error.context.status} ${await error.context.text()}` } catch (e2) {} }
    throw Object.assign(new Error(why ? `shadow-push ${why}` : error.message), { code: error.context?.status === 401 ? 'auth' : undefined })
  }
  // a função respondeu, mas o serviço de push (Google, no Chrome) pode ter recusado: 201 = aceito
  const bad = (data?.status || []).filter(st => st < 200 || st >= 300)
  if (bad.length) throw new Error(`serviço de push respondeu ${bad.join(', ')}`)
  return data
}
