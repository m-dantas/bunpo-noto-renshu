// Lembretes do shadowing (Web Push): incluído no service worker do PWA (vite.config.js → workbox.importScripts).
// A mensagem vem criptografada da Edge Function shadow-push: { title, body, url, tag }.
self.addEventListener('push', event => {
  let m = {}
  try { m = event.data ? event.data.json() : {} } catch (e) { m = { body: event.data && event.data.text() } }
  event.waitUntil(self.registration.showNotification(m.title || '文法ノート', {
    body: m.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: m.tag || 'shadow',       // o aviso novo substitui o anterior do mesmo tipo
    renotify: true,
    data: { url: m.url || '/#/shadowing' },
  }))
})

// tocar na notificação: abre (ou traz para frente) o app no shadowing
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/#/shadowing', self.registration.scope).href
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) { await w.focus(); return w.navigate(url) }
    }
    return self.clients.openWindow(url)
  })())
})
