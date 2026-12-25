// Shadowing: conteúdo privado (livro com direitos autorais), guardado num bucket PRIVADO do Supabase.
// Nada do livro fica no repositório nem no build: tudo é baixado depois do login, e a regra do bucket
// (scripts/shadowing/supabase.sql) só deixa UM usuário ler. Este arquivo é o único que fala com o Supabase.
//
// No bucket "shadowing":  index.json  ·  guide.json  ·  json/u1s01.json  ·  json/notes-u1.json  ·  audio/01.mp3
// O supabase-js só é baixado quando o shadowing é aberto (import dinâmico): o resto do app não pesa mais.
import { ref, shallowRef } from 'vue'

const SB_URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const BUCKET = 'shadowing'

export const configured = !!(SB_URL && KEY)

// Sessão salva pelo supabase-js no aparelho (chave sb-<projeto>-auth-token). Ler direto daqui deixa o
// botão da conta (barra do topo) saber quem está logado sem baixar a biblioteca em toda visita.
// É só uma prévia: ao abrir o shadowing, start() confere a sessão de verdade e corrige se tiver expirado.
function peekUser() {
  try {
    const proj = new URL(SB_URL).hostname.split('.')[0]
    return JSON.parse(localStorage.getItem(`sb-${proj}-auth-token`))?.user || null
  } catch (e) { return null }
}
export const user = ref(configured ? peekUser() : null) // usuário logado (null = ninguém)
export const started = ref(false)      // já leu a sessão salva no aparelho
export const index = shallowRef(null)  // lista de units e sections (index.json)
export const indexFail = ref(false)

let client = null
export async function sb() { // cliente do Supabase (o progresso também usa)
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js')
    client = createClient(SB_URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } })
    client.auth.onAuthStateChange((_ev, session) => {
      user.value = session?.user || null
      if (!user.value) { index.value = null; cache.clear() }
    })
  }
  return client
}

// abre o shadowing: lê a sessão salva (se houver) e, logado, baixa a lista de sections
let starting = null
export function start() {
  if (!configured) { started.value = true; return Promise.resolve() }
  return (starting ||= (async () => {
    const c = await sb()
    const { data, error } = await c.auth.getSession()
    // sessão salva que não renova mais (refresh token inválido, 400): sai de vez e mostra o login,
    // em vez de parecer logado e falhar depois (progresso, lembretes). Sem internet (erro "retryable") a sessão fica.
    const dead = error && error.name !== 'AuthRetryableFetchError'
    if (dead) await c.auth.signOut({ scope: 'local' }).catch(() => {})
    user.value = dead ? null : data.session?.user || peekUser()
    started.value = true
    if (user.value) await loadIndex()
    onStart.forEach(f => f())
  })())
}

export async function login(email, password) {
  const { error } = await (await sb()).auth.signInWithPassword({ email, password })
  if (error) throw error
  await loadIndex()
  onStart.forEach(f => f())
}
const onStart = [] // quem quer saber que a sessão está pronta (o progresso sincroniza aqui)
export const whenReady = f => onStart.push(f)

export async function logout() {
  await (await sb()).auth.signOut()
}

const cache = new Map() // caminho → JSON já baixado (só na memória; some ao sair ou recarregar)
async function getJSON(path) {
  if (cache.has(path)) return cache.get(path)
  const { data, error } = await (await sb()).storage.from(BUCKET).download(path)
  if (error) throw error
  const json = JSON.parse(await data.text())
  cache.set(path, json)
  return json
}

export async function loadIndex() {
  indexFail.value = false
  try { index.value = await getJSON('index.json') } catch (e) { indexFail.value = true; throw e }
}

export const sectionFile = (u, s) => `json/u${u}s${String(s).padStart(2, '0')}.json`
export const loadSection = (u, s) => getJSON(sectionFile(u, s))
export const loadNotes = u => getJSON(`json/notes-u${u}.json`)
export const loadGuide = () => getJSON('guide.json') // como usar: o método do livro, em português

// link temporário do MP3 (o bucket não tem link público). 2 horas: dá para estudar sem o link expirar.
export async function audioUrl(track) {
  const { data, error } = await (await sb()).storage.from(BUCKET).createSignedUrl(`audio/${String(track).padStart(2, '0')}.mp3`, 7200)
  if (error) throw error
  return data.signedUrl
}
