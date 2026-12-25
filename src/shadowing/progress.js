// Progresso do shadowing: tempo de treino por dia, passadas e passo por section, meta e sections dominadas.
// Grava primeiro no aparelho (funciona sem internet) e sincroniza com o Supabase quando há login
// (tabelas shadow_log e shadow_state, scripts/shadowing/progress.sql). O progresso não é conteúdo do livro.
//
// Passada = tocar uma section inteira uma vez. Cada fala ouvida vale 1/(nº de falas da section),
// então repetir só um diálogo também conta, aos pouquinhos.
//
// Trilha (os 5 passos do livro): cada section tem uma meta de passadas por passo (REQ). Uma passada só vale
// para o passo se os controles batem com ele (stepOk). Nos passos em que se fala (3 a 5), só vale a passada
// que você avalia como "Consegui"; "Travei" num passo já concluído reabre o passo. Com os 5 concluídos,
// a section fica dominada. Os diálogos em que você travou ficam marcados como difíceis.
import { reactive, shallowRef, ref, computed, watch } from 'vue'
import { configured, user, sb, whenReady } from './store'

const KEY = 'shadow.progress'
export const DEFAULT_GOAL = { min: 10 } // 10 min por dia (o livro)
export const REQ = [1, 2, 2, 3, 2]        // passadas para concluir os passos 1 a 5 (10 no total)
export const RATED = n => n >= 3          // passos em que você fala: a passada pede autoavaliação
// os controles combinam com o passo? (2 e 4 são iguais na tela: a diferença é falar baixinho ou em voz alta)
export function stepOk(n, p) {
  return n === 1 ? p.jp && p.tr : n === 2 || n === 4 ? p.jp && !p.tr : n === 3 ? !p.jp : n === 5 ? !p.jp && p.rate >= 1 : false
}

const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const dayKey = today
export const secKey = (u, s) => `u${u}s${String(s).padStart(2, '0')}`

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    if (v && v.log) return v
  } catch (e) { /* vazio ou corrompido: começa do zero */ }
  return { device: Math.random().toString(36).slice(2, 10), log: {}, dirty: [], state: { goal: { ...DEFAULT_GOAL }, mastered: {}, trail: {}, updated: 0 }, stateDirty: false }
}
// log[dia][section] = { s: segundos, p: passadas, st: maior passo } (só deste aparelho)
const P = reactive(load())
const remote = shallowRef([]) // linhas dos outros aparelhos: { day, sec, seconds, passes, step }
export const syncState = ref('local') // local | ok | off (tabelas não criadas) | error

let saveT = 0
function persist() {
  clearTimeout(saveT)
  saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(P)) } catch (e) { /* sem storage */ } }, 400)
}

// ---------- registrar ----------
export function addPractice(u, s, { sec = 0, pass = 0, step = 0 }) {
  const d = today(), k = secKey(u, s)
  const day = (P.log[d] ||= {})
  const r = (day[k] ||= { s: 0, p: 0, st: 0 })
  r.s += sec
  r.p = Math.round((r.p + pass) * 1000) / 1000
  if (step > r.st) r.st = step
  if (!P.dirty.some(([a, b]) => a === d && b === k)) P.dirty.push([d, k])
  persist()
  scheduleSync()
}
export function setGoal(g) {
  P.state.goal = { ...P.state.goal, ...g }
  touchState()
}
export function toggleMastered(u, s) {
  const k = secKey(u, s)
  if (P.state.mastered[k]) delete P.state.mastered[k]
  else P.state.mastered[k] = today()
  touchState()
}
// ---------- trilha ----------
const trailOf = k => (P.state.trail ||= {})[k] ||= { c: [0, 0, 0, 0, 0], hard: [] }
// passada completa no passo n. rating: null (passos 1 e 2) | 'stuck' | 'almost' | 'ok'. hard: diálogos em que travou.
// Devolve { done: o passo acabou de ser concluído, reopened: um passo concluído voltou a pendente }.
export function finishPass(u, s, n, rating = null, hard = null) {
  const k = secKey(u, s), tr = trailOf(k), i = n - 1, was = tr.c[i] >= REQ[i]
  let reopened = false
  if (!RATED(n) || rating === 'ok') tr.c[i] = Math.min(REQ[i], tr.c[i] + 1)
  else if (rating === 'stuck' && was) { tr.c[i] = 0; reopened = true }
  if (hard) tr.hard = hard.slice().sort((a, b) => a - b)
  else if (rating === 'ok') tr.hard = []
  if (tr.c.every((c, j) => c >= REQ[j])) { if (!P.state.mastered[k]) P.state.mastered[k] = today() }
  else if (reopened) delete P.state.mastered[k]
  touchState()
  return { done: !was && tr.c[i] >= REQ[i], reopened }
}
export const trail = computed(() => P.state.trail || {})
export const trailFor = (u, s) => trail.value[secKey(u, s)] || { c: [0, 0, 0, 0, 0], hard: [] }
export const stepDone = (tr, n) => tr.c[n - 1] >= REQ[n - 1]
export const nextStep = tr => { const i = tr.c.findIndex((c, j) => c < REQ[j]); return i < 0 ? 0 : i + 1 } // 0 = trilha completa
// ●●◐○○: concluído, começado, não começado
export const dots = tr => tr.c.map((c, j) => (c >= REQ[j] ? '●' : c > 0 ? '◐' : '○')).join('')

function touchState() { P.state.updated = Date.now(); P.stateDirty = true; persist(); scheduleSync() }

// ---------- sincronizar (Supabase) ----------
let syncT = 0
function scheduleSync(ms = 20000) { clearTimeout(syncT); syncT = setTimeout(sync, ms) }
const online = () => configured && user.value && syncState.value !== 'off'

export async function sync() {
  clearTimeout(syncT)
  if (!online()) return
  try {
    const c = await sb(), uid = user.value.id
    if (P.dirty.length) {
      const sent = P.dirty.slice()
      const rows = sent.map(([day, sec]) => { const r = P.log[day][sec]; return { user_id: uid, device: P.device, day, sec, seconds: Math.round(r.s), passes: r.p, step: r.st } })
      const { error } = await c.from('shadow_log').upsert(rows, { onConflict: 'user_id,device,day,sec' })
      if (error) throw error
      // sai da fila só o que não mudou durante o envio (treinando, a linha volta a mudar a cada segundo)
      const same = (x, i) => { const r = P.log[x[0]][x[1]], o = rows[i]; return Math.round(r.s) === o.seconds && r.p === o.passes && r.st === o.step }
      const ok = new Set(sent.filter(same))
      P.dirty = P.dirty.filter(x => !ok.has(x))
    }
    if (P.stateDirty) {
      const { error } = await c.from('shadow_state').upsert({ user_id: uid, data: P.state, updated_at: new Date(P.state.updated).toISOString() })
      if (error) throw error
      P.stateDirty = false
    }
    persist()
    syncState.value = 'ok'
  } catch (e) { fail(e) }
}
export async function pull() {
  if (!online()) return
  try {
    const c = await sb()
    const since = today(new Date(Date.now() - 400 * 864e5))
    const [log, st] = await Promise.all([
      c.from('shadow_log').select('day,sec,seconds,passes,step').neq('device', P.device).gte('day', since),
      c.from('shadow_state').select('data,updated_at').maybeSingle(),
    ])
    if (log.error) throw log.error
    if (st.error) throw st.error
    remote.value = log.data
    const r = st.data
    if (r && new Date(r.updated_at).getTime() > P.state.updated && !P.stateDirty) {
      P.state = { goal: { ...DEFAULT_GOAL, ...r.data.goal }, mastered: r.data.mastered || {}, trail: r.data.trail || {}, updated: new Date(r.updated_at).getTime() }
      persist()
    }
    syncState.value = 'ok'
    await sync()
  } catch (e) { fail(e) }
}
// tabela inexistente (o SQL ainda não foi rodado): segue só no aparelho, sem insistir
function fail(e) { syncState.value = /relation|does not exist|schema cache|PGRST2/i.test(`${e?.message} ${e?.code}`) ? 'off' : 'error' }

whenReady(() => pull())
if (typeof window !== 'undefined') {
  // ao sair da página ou esconder o app, envia o que falta
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { try { localStorage.setItem(KEY, JSON.stringify(P)) } catch (e) { /* */ } sync() } })
}
watch(user, u => { if (!u) { remote.value = []; syncState.value = 'local' } })

// ---------- leituras (este aparelho + os outros) ----------
export const goal = computed(() => ({ ...DEFAULT_GOAL, ...P.state.goal }))
export const mastered = computed(() => P.state.mastered)

const rows = computed(() => {
  const out = remote.value.map(r => ({ day: r.day, sec: r.sec, s: r.seconds, p: +r.passes, st: r.step }))
  for (const [day, secs] of Object.entries(P.log)) for (const [sec, r] of Object.entries(secs)) out.push({ day, sec, ...r })
  return out
})
// por dia: segundos e passadas
export const days = computed(() => {
  const m = {}
  for (const r of rows.value) { const d = (m[r.day] ||= { s: 0, p: 0 }); d.s += r.s; d.p += r.p }
  return m
})
// por section: passadas, segundos, maior passo, último dia
export const bySec = computed(() => {
  const m = {}
  for (const r of rows.value) {
    const x = (m[r.sec] ||= { p: 0, s: 0, st: 0, last: '' })
    x.p += r.p; x.s += r.s; x.st = Math.max(x.st, r.st); if (r.day > x.last) x.last = r.day
  }
  return m
})
export const todayMin = computed(() => (days.value[today()]?.s || 0) / 60)
export const goalMet = computed(() => todayMin.value >= goal.value.min)

const MIN_DAY = 60 // um dia conta para a sequência com pelo menos 1 minuto de treino
const trained = d => (days.value[d]?.s || 0) >= MIN_DAY
const prevDay = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - 1); return today(x) }
// sequência: dias seguidos com treino até hoje (hoje ainda sem treino não quebra: conta até ontem)
export const streak = computed(() => {
  let d = today(), n = 0
  if (!trained(d)) d = prevDay(d)
  while (trained(d)) { n++; d = prevDay(d) }
  return n
})
export const best = computed(() => {
  const list = Object.keys(days.value).filter(trained).sort()
  let b = 0, run = 0, prev = ''
  for (const d of list) { run = prev && prevDay(d) === prev ? run + 1 : 1; b = Math.max(b, run); prev = d }
  return b
})

// sugestão do dia: continuar a última section (se ainda não chegou na meta), revisar uma parada há 7+ dias,
// ou começar a próxima que nunca foi treinada. order = [[unit, section], ...] na ordem do livro.
export function suggest(order) {
  const info = bySec.value
  const key = ([u, s]) => secKey(u, s)
  const doneSec = x => !!mastered.value[key(x)]
  const extra = x => { const tr = trail.value[key(x)] || { c: [0, 0, 0, 0, 0], hard: [] }; return { step: nextStep(tr), hard: tr.hard } }
  const touched = order.filter(x => info[key(x)])
  const last = touched.slice().sort((a, b) => (info[key(b)].last > info[key(a)].last ? 1 : -1))[0]
  if (last && !doneSec(last)) return { kind: 'continue', at: last, ...extra(last) }
  const old = today(new Date(Date.now() - 7 * 864e5))
  const review = touched.filter(x => info[key(x)].last <= old).sort((a, b) => (info[key(a)].last > info[key(b)].last ? 1 : -1))[0]
  if (review) return { kind: 'review', at: review, ...extra(review) }
  const fresh = order.find(x => !info[key(x)])
  if (fresh) return { kind: 'start', at: fresh, step: 1, hard: [] }
  return last ? { kind: 'review', at: last, ...extra(last) } : null
}
