// Gera as chaves dos lembretes (Web Push) uma única vez:
//   node scripts/shadowing/push-keys.mjs <pasta de dados>
// - par de chaves VAPID (P-256) e um CRON_SECRET aleatório, gravados no <pasta>/.env (privado, fora do git);
// - <pasta>/push-setup.sql: push.sql com <REF> e <CRON_SECRET> preenchidos, para colar no SQL Editor.
// Mostra na tela só a chave PÚBLICA (vai em VITE_VAPID_PUBLIC_KEY). A privada e o segredo ficam só no .env.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { webcrypto as crypto } from 'node:crypto'

const dir = process.argv[2]
if (!dir || !existsSync(dir)) { console.error('uso: node scripts/shadowing/push-keys.mjs <pasta de dados>'); process.exit(1) }
const envPath = join(dir, '.env')
const env = existsSync(envPath) ? readFileSync(envPath, 'utf8') : ''
const get = k => (env.match(new RegExp('^' + k + '=(.*)$', 'm')) || [])[1]?.trim()
const b64u = b => Buffer.from(b).toString('base64url')

let pub = get('VAPID_PUBLIC_KEY'), secret = get('CRON_SECRET')
if (pub && get('VAPID_PRIVATE_KEY') && secret) {
  console.log('As chaves já existem no .env: nada foi trocado (apague-as de lá para gerar outras).')
} else {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  pub = b64u(await crypto.subtle.exportKey('raw', kp.publicKey))            // 65 bytes, formato do applicationServerKey
  const priv = (await crypto.subtle.exportKey('jwk', kp.privateKey)).d      // 32 bytes em base64url
  secret = b64u(crypto.getRandomValues(new Uint8Array(32)))
  const add = ['', '# Lembretes do shadowing (Web Push): segredos da Edge Function shadow-push',
    `VAPID_PUBLIC_KEY=${pub}`, `VAPID_PRIVATE_KEY=${priv}`, 'VAPID_SUBJECT=mailto:voce@exemplo.com', `CRON_SECRET=${secret}`, ''].join('\n')
  writeFileSync(envPath, env.replace(/\s*$/, '\n') + add)
  console.log(`Chaves gravadas em ${envPath} (troque VAPID_SUBJECT pelo seu e-mail).`)
}

const url = get('SUPABASE_URL') || ''
const ref = (url.match(/https:\/\/([a-z0-9]+)\.supabase\.co/) || [])[1]
if (!ref) console.warn('SUPABASE_URL não está no .env: troque <REF> à mão em push-setup.sql.')
const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'push.sql'), 'utf8')
  .replaceAll('<REF>', ref || '<REF>').replaceAll('<CRON_SECRET>', secret)
writeFileSync(join(dir, 'push-setup.sql'), sql)
console.log(`SQL pronto: ${join(dir, 'push-setup.sql')}`)
console.log(`\nChave pública (VITE_VAPID_PUBLIC_KEY no .env.local e no Render):\n${pub}`)
