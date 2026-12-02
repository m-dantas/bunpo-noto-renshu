<script setup>
// 活用 · conjugação por tabela: um grupo e uma forma por sessão, para dar foco. A questão mostra o
// verbo (辞書形 ou ます形) e pede a forma; a resposta é conferida pela tabela daquela forma.
// Grupo I: modo rápido (escolher a terminação) ou escrever. Grupos II e III: só escrever.
import { ref, reactive, computed, nextTick, watch, onMounted, onUnmounted } from 'vue'
import KanaInput from './KanaInput.vue'
import SpeakButton from './SpeakButton.vue'
import AudioBar from './AudioBar.vue'
import { FKEYS, baseOf, srcOf, cellsOf, countRows, buildSet } from '../utils/formDrill'
import { VFORMS } from '../utils/conjDrill'
import { flush } from '../utils/kana'
import { furi } from '../utils/ruby'
import { kanaOf, speak, speaking, auto, stop } from '../utils/speech'
import { useEnter } from '../utils/useEnter'
import { useI18n } from 'vue-i18n'
import { tc } from '../i18n'

const { t } = useI18n()
const GROUPS = ['u', 'ru', 'irr']

// ---------- configuração (lembrada no aparelho) ----------
// cells: células marcadas do grupo I, por tabela base (as formas da mesma base têm as mesmas células)
const KEY = 'tableCfg'
const allCells = b => cellsOf({ i: 'masu', u: 'dict', te: 'te', nai: 'nai' }[b], 'u').map(c => c.id)
const DEF = { group: 'u', form: 'te', cells: Object.fromEntries(['i', 'u', 'te', 'nai'].map(b => [b, allCells(b)])), mode: 'quick', count: 20, furi: true }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}')
    const c = { ...DEF, ...s, cells: { ...DEF.cells, ...(s.cells || {}) } }
    if (!VFORMS[c.form]) c.form = DEF.form
    if (!GROUPS.includes(c.group)) c.group = DEF.group
    return c
  } catch (e) { return { ...DEF } }
}
const cfg = reactive(load())
watch(cfg, v => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch (e) { /* sem storage */ } }, { deep: true })

const base = computed(() => baseOf(cfg.form))
const cells = computed(() => cellsOf(cfg.form, cfg.group))
const counts = computed(() => countRows(cfg.form, cfg.group))
const isI = computed(() => cfg.group === 'u')
const sel = computed(() => cfg.cells[base.value])
const nVerbs = computed(() => cells.value.reduce((n, c) => n + (!isI.value || sel.value.includes(c.id) ? counts.value[c.id] || 0 : 0), 0))
const allOn = computed(() => cells.value.every(c => !counts.value[c.id] || sel.value.includes(c.id)))
function toggleAll() {
  const ids = cells.value.filter(c => counts.value[c.id]).map(c => c.id)
  cfg.cells[base.value] = allOn.value ? [] : ids
}
const ready = computed(() => nVerbs.value > 0)
const quick = computed(() => isI.value && cfg.mode === 'quick') // II e III: só escrever

// ---------- sessão ----------
const stage = ref('setup') // setup | run | done
const queue = ref([]), idx = ref(0), results = ref([])
const answer = ref(''), picked = ref(null), answered = ref(false), good = ref(false)
const streak = ref(0), best = ref(0)
const inp = ref(null), go = ref(null)
const run = reactive({ form: 'te', group: 'u', quick: true }) // fixos durante a sessão

const q = computed(() => queue.value[idx.value])
const html = (k, r) => (cfg.furi ? furi(k, r) : k)
// tabela do treino: a do grupo (no modo rápido, todas as células do grupo I viram botões)
const table = computed(() => cellsOf(run.form, run.group))
const cellById = id => table.value.find(c => c.id === id)
const okCount = computed(() => results.value.filter(r => r.good).length)
const misses = computed(() => results.value.filter(r => !r.good).map(r => r.q))
const byRow = computed(() => {
  const m = {}
  results.value.forEach(r => { const k = r.q.row; (m[k] ||= { cell: cellById(k), ok: 0, n: 0 }).n++; if (r.good) m[k].ok++ })
  return Object.values(m).sort((a, b) => a.ok / a.n - b.ok / b.n)
})
const runTag = computed(() => `${srcOf(run.form)} → ${VFORMS[run.form][0]}`)

function begin(list) {
  if (!list.length) return
  queue.value = list
  idx.value = 0
  results.value = []
  streak.value = 0
  stage.value = 'run'
  resetQ()
}
function start() {
  Object.assign(run, { form: cfg.form, group: cfg.group, quick: quick.value })
  begin(buildSet(cfg.form, cfg.group, sel.value, cfg.count))
}
const retry = () => begin(misses.value.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]))
function resetQ() {
  answer.value = ''; picked.value = null; answered.value = false
  nextTick(() => !run.quick && inp.value && inp.value.focus())
}
function finish(g) {
  answered.value = true
  good.value = g
  speak(kanaOf(q.value.ans), { auto: true }) // ao responder, já fala a pronúncia (e trava o "Próximo")
  results.value.push({ q: q.value, good: g })
  if (g) { streak.value++; best.value = Math.max(best.value, streak.value) } else streak.value = 0
  nextTick(() => go.value && go.value.focus())
}
function choose(id) {
  if (answered.value) return
  picked.value = id
  finish(id === q.value.row)
}
function check() {
  const v = flush(answer.value).normalize('NFKC').replace(/[\s。、]/g, '')
  if (!v) return
  finish(q.value.ans.includes(v))
}
function next() {
  stop()
  if (idx.value + 1 >= queue.value.length) { stage.value = 'done'; return }
  idx.value++
  resetQ()
}
const locked = computed(() => answered.value && speaking.value && auto.value)
watch(locked, (v, was) => { if (was && !v && answered.value) nextTick(() => go.value && go.value.focus()) })
const primary = () => { if (locked.value) return; if (answered.value) next(); else if (!run.quick) check() }
useEnter(primary, () => stage.value === 'run' && (answered.value || !run.quick))

// modo rápido: as teclas 1–9 (e 0 = 10ª) escolhem a terminação
const KEYS = '1234567890'
const onKey = e => {
  if (stage.value !== 'run' || !run.quick || answered.value || e.ctrlKey || e.metaKey || e.altKey) return
  const i = KEYS.indexOf(e.key)
  if (i >= 0 && table.value[i]) { e.preventDefault(); choose(table.value[i].id) }
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => { window.removeEventListener('keydown', onKey); stop() })

const cellCls = c => answered.value && { right: c.id === q.value.row, wrong: c.id === picked.value && !good.value }
</script>

<template>
  <!-- configuração -->
  <section v-if="stage === 'setup'">
    <h2 class="go" style="margin-top: 0">{{ t('form.title') }}</h2>
    <p class="lead">{{ t('form.lead') }}</p>
    <div class="sheet">
      <fieldset class="first">
        <legend>{{ t('form.group') }}</legend>
        <div class="modes">
          <button v-for="g in GROUPS" :key="g" type="button" :class="{ on: cfg.group === g }" :aria-pressed="cfg.group === g" @click="cfg.group = g">{{ t('conj.g.' + g) }}</button>
        </div>
      </fieldset>

      <fieldset v-for="(keys, grp) in FKEYS" :key="grp">
        <legend>{{ t('conj.vForms.' + grp) }}</legend>
        <label v-for="f in keys" :key="f"><input v-model="cfg.form" type="radio" name="tform" :value="f" /><span lang="ja">{{ VFORMS[f][0] }}</span>&nbsp;<small class="muted">{{ t('conj.f.' + f) }}</small></label>
      </fieldset>

      <fieldset>
        <legend><span lang="ja">{{ srcOf(cfg.form) }} → {{ VFORMS[cfg.form][0] }}</span> · {{ t('form.cells') }}
          <button v-if="isI" type="button" class="linkbtn" @click="toggleAll">{{ allOn ? t('conj.none') : t('conj.all') }}</button>
        </legend>
        <div v-if="isI" class="ftable pick">
          <label v-for="c in cells" :key="c.id" class="fcell" :class="{ off: !counts[c.id] }">
            <input v-model="cfg.cells[base]" type="checkbox" :value="c.id" :disabled="!counts[c.id]" />
            <span lang="ja">{{ c.from }}<b>→ {{ c.to }}</b></span>
            <small class="muted">{{ t('form.n', { n: counts[c.id] || 0 }) }}</small>
          </label>
        </div>
        <div v-else class="ftable pick">
          <div v-for="c in cells" :key="c.id" class="fcell"><span lang="ja">{{ c.from }}<b>→ {{ c.to }}</b></span><small class="muted">{{ t('form.n', { n: counts[c.id] || 0 }) }}</small></div>
        </div>
      </fieldset>

      <fieldset>
        <legend>{{ t('form.mode') }}</legend>
        <template v-if="isI">
          <label><input v-model="cfg.mode" type="radio" value="quick" />{{ t('form.m.quick') }}</label>
          <label><input v-model="cfg.mode" type="radio" value="type" />{{ t('form.m.type') }}</label>
        </template>
        <p v-else class="rule" style="margin: 0">{{ t('form.typeOnly') }}</p>
      </fieldset>

      <fieldset>
        <legend>{{ t('mix.session') }}</legend>
        <label>{{ t('mix.questions') }}
          <select v-model.number="cfg.count"><option :value="10">10</option><option :value="20">20</option><option :value="30">30</option><option :value="50">50</option></select>
        </label>
        <label>{{ t('common.furigana') }}
          <select v-model="cfg.furi"><option :value="true">{{ t('common.withFuri') }}</option><option :value="false">{{ t('common.noFuri') }}</option></select>
        </label>
        <span class="lead">{{ t('form.n', { n: nVerbs }) }}</span>
      </fieldset>
      <p v-if="!ready" class="bad">{{ t('form.empty') }}</p>
      <div class="row" style="margin-top: 16px"><button :disabled="!ready" @click="start">{{ t('mix.start') }}</button></div>
    </div>
    <p class="hint">{{ t('form.hint') }}</p>
  </section>

  <!-- treino -->
  <section v-else-if="stage === 'run' && q">
    <button class="back" @click="stop(); stage = 'setup'">{{ t('mix.stop') }}</button>
    <div class="stats">
      <div>{{ t('common.question') }}<b>{{ idx + 1 }}/{{ queue.length }}</b></div>
      <div>{{ t('common.hits') }}<b>{{ okCount }}</b></div>
      <div>{{ t('common.streak') }}<b>{{ streak }}</b></div>
    </div>
    <div class="bar"><span :style="{ width: (idx / queue.length) * 100 + '%' }"></span></div>

    <div class="sheet">
      <div class="tags"><span class="tag">{{ t('conj.cat.' + run.group) }}</span><span class="tag" lang="ja">{{ runTag }}</span><span class="tag">{{ t('conj.f.' + run.form) }}</span></div>
      <div class="word" lang="ja" v-html="html(q.k, q.r)"></div>
      <div class="pt">{{ tc(q.pt) }}</div>

      <!-- rápido: as terminações viram botões; depois de responder, a tabela completa aparece -->
      <div v-if="run.quick" class="ftable" :class="{ done: answered, many: table.length > 6 }">
        <button v-for="(c, i) in table" :key="c.id" type="button" class="fcell" :class="cellCls(c)" :disabled="answered" @click="choose(c.id)">
          <small class="k">{{ KEYS[i] }}</small>
          <span v-if="answered" lang="ja" class="from">{{ c.from }}</span>
          <b lang="ja">{{ answered ? '→ ' : '' }}{{ c.to }}</b>
        </button>
      </div>
      <div v-else class="row">
        <KanaInput ref="inp" v-model="answer" :disabled="answered" />
        <button ref="go" class="wait" :disabled="locked" @click="primary">{{ answered ? t('common.next') : t('common.check') }}</button>
      </div>

      <AudioBar />
      <div class="fb" aria-live="polite">
        <template v-if="answered">
          <div class="big" :class="good ? 'ok' : 'bad'">{{ good ? t('common.correct') : t('common.almost') }}</div>
          <div v-if="!good && !run.quick" class="rule">{{ t('common.youWrote', { a: answer }) }}</div>
          <div lang="ja" class="ans"><span v-html="html(q.k, q.r)"></span> → <b>{{ q.ans[0] }}</b><template v-if="q.ans[1]"> ({{ q.ans[1] }})</template><SpeakButton :text="kanaOf(q.ans)" /></div>
          <div v-if="!run.quick" class="ftable done" style="margin-top: 10px">
            <div v-for="c in table" :key="c.id" class="fcell" :class="{ right: c.id === q.row }"><span lang="ja" class="from">{{ c.from }}</span><b lang="ja">→ {{ c.to }}</b></div>
          </div>
        </template>
      </div>
      <!-- modo rápido: os botões da tabela respondem; o "Próximo" aparece depois, embaixo -->
      <div v-if="run.quick && answered" class="row" style="justify-content: flex-end"><button ref="go" class="wait" :disabled="locked" @click="next">{{ t('common.next') }}</button></div>
    </div>
  </section>

  <!-- resultado -->
  <section v-else-if="stage === 'done'">
    <h2 class="go" style="margin-top: 0">{{ t('mix.result') }}</h2>
    <div class="sheet">
      <div class="tags" style="justify-content: center"><span class="tag">{{ t('conj.cat.' + run.group) }}</span><span class="tag" lang="ja">{{ runTag }}</span></div>
      <div class="word" style="font-size: 3rem">{{ okCount }}/{{ results.length }}</div>
      <div class="pt">{{ t('mix.pct', { n: Math.round((okCount / results.length) * 100) }) }} · {{ t('conj.best', { n: best }) }}</div>
      <div v-if="byRow.length > 1" style="overflow-x: auto">
        <table class="g">
          <thead><tr><th>{{ t('form.cell') }}</th><th>{{ t('common.hits') }}</th></tr></thead>
          <tbody>
            <tr v-for="b in byRow" :key="b.cell.id"><td lang="ja">{{ b.cell.from }} → {{ b.cell.to }}</td><td>{{ b.ok }}/{{ b.n }}</td></tr>
          </tbody>
        </table>
      </div>
      <template v-if="misses.length">
        <h2 class="go">{{ t('mix.review') }}</h2>
        <ul class="kwords"><li v-for="(m, i) in misses" :key="i"><span class="kw" lang="ja"><span v-html="html(m.k, m.r)"></span> → {{ m.ans[0] }}</span></li></ul>
      </template>
    </div>
    <div style="margin-top: 16px">
      <button v-if="misses.length" class="choice" @click="retry"><b>{{ t('mix.retry') }}</b><span>{{ t('mix.retryDesc', { n: misses.length }) }}</span></button>
      <button class="choice" @click="start"><b>{{ t('mix.again') }}</b><span>{{ t('conj.againDesc', { n: cfg.count }) }}</span></button>
      <button class="choice" @click="stage = 'setup'"><b>{{ t('mix.change') }}</b><span>{{ t('mix.changeDesc') }}</span></button>
    </div>
  </section>
</template>
