<script setup>
// Player de shadowing de uma section: texto com furigana, tradução e o áudio cortado por fala
// (os tempos de cada fala vêm do JSON, gerados por scripts/shadowing/shadowing.py sync).
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { loadSection, loadNotes, loadGuide, audioUrl } from '../shadowing/store'
import { addPractice, bySec, goal, todayMin, goalMet, mastered, toggleMastered, secKey, finishPass, trailFor, stepDone, nextStep, dots, REQ, RATED, stepOk } from '../shadowing/progress'

const props = defineProps({ unit: Number, section: Number, index: Object })
const emit = defineEmits(['select'])
const { t, locale } = useI18n()

const meta = computed(() => props.index.units.find(u => u.unit === props.unit))
const track = computed(() => meta.value.sections.find(s => s.section === props.section).track)
const sec = ref(null), notes = ref(null), fail = ref(false), src = ref(''), audioFail = ref(false)
const audio = ref(null)

// ---------- preferências (salvas no aparelho) ----------
const PREF = 'shadow.prefs'
const RATES = [0.6, 0.75, 0.9, 1, 1.15]
const read = () => { try { return JSON.parse(localStorage.getItem(PREF)) || {} } catch (e) { return {} } }
const prefs = ref({ rate: 1, loop: false, gap: false, jp: true, furi: true, tr: true, step: 0, ...read() })
watch(prefs, v => { try { localStorage.setItem(PREF, JSON.stringify(v)) } catch (e) { /* sem storage */ } }, { deep: true })
watch(() => prefs.value.rate, r => { if (audio.value) audio.value.playbackRate = r })

// passos do método do livro (guide.json): cada passo ajusta os controles; dá para mexer depois
const PRESETS = {
  1: { jp: true, furi: true, tr: true, gap: false, loop: false }, // leia e entenda
  2: { jp: true, furi: true, tr: false, gap: false },              // silent shadowing: ouvir lendo
  3: { jp: false, tr: false, gap: false },                         // mumbling: sem texto
  4: { jp: true, tr: false, gap: false },                          // shadowing com o texto
  5: { jp: false, tr: false, gap: false, rate: 1 },                // prosody / content: sem texto, 1×
}
const guide = ref(null)
const setStep = n => { prefs.value = { ...prefs.value, ...(prefs.value.step === n ? {} : PRESETS[n]), step: prefs.value.step === n ? 0 : n } }
const goStep = n => { prefs.value = { ...prefs.value, ...PRESETS[n], step: n } } // escolhe o passo (sem desmarcar)
const curStep = computed(() => guide.value?.steps.find(s => s.n === prefs.value.step)) // passo escolhido (texto)

// ---------- conteúdo ----------
onMounted(async () => {
  try {
    const [s, url] = await Promise.all([loadSection(props.unit, props.section), audioUrl(track.value)])
    sec.value = s
    src.value = url
    goStep(nextStep(tl.value) || 5) // abre no próximo passo pendente da trilha (completa: passo 5, para revisar)
  } catch (e) { fail.value = true }
  if (meta.value.notes) loadNotes(props.unit).then(n => { notes.value = n }).catch(() => {})
  if (props.index.guide) loadGuide().then(g => { guide.value = g }).catch(() => {})
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => { stop(); clock(false); clearTimeout(toastT); window.removeEventListener('keydown', onKey) })

// todas as falas da section numa lista só: k = posição na lista
const flat = computed(() => (sec.value ? sec.value.items.flatMap((it, i) => it.lines.map((ln, j) => ({ ...ln, item: i, j }))) : []))
const startOf = computed(() => { // posição da 1ª fala de cada diálogo
  const out = []; let k = 0
  for (const it of sec.value?.items || []) { out.push(k); k += it.lines.length }
  return out
})
const ks = i => sec.value.items[i].lines.map((_, j) => startOf.value[i] + j)

// 漢字《かんじ》 → rubi (como no script: números, ヶ e letras também podem ter leitura); [3] → botão da nota 3
const RUBY = /([一-鿿々ヶ0-9０-９A-Za-zＡ-Ｚ-]+)《([^》]+)》/g
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const jpHtml = s => esc(s).replace(RUBY, '<ruby>$1<rt>$2</rt></ruby>')
  .replace(/\[(\d+)\]/g, (_, n) => `<button type="button" class="nref" data-n="${n}" aria-label="${esc(t('shadow.note', { n }))}">${n}</button>`)
const plain = s => s.replace(RUBY, '$1').replace(/\[\d+\]/g, '')
const tr = x => (locale.value === 'en' && x.en ? x.en : x.pt)
const note = n => notes.value?.notes.find(x => x.n === +n)

// ---------- reprodução: uma fila de falas ----------
const TAIL = 0.15 // segundos depois do fim marcado (o corte não engole o fim da fala)
const cur = ref(-1)        // fala tocando (ou a próxima, na pausa entre elas)
const playing = ref(false) // tocando ou na pausa para repetir
let queue = [], qi = 0, timer = null, raf = 0
let qKind = 'all'          // 'all' (section), 'hard' (só os difíceis) ou 'one' (um diálogo ou uma fala)
const resumeK = ref(0)     // onde o botão principal continua (fala k)

function stop() {
  clearTimeout(timer); timer = null
  cancelAnimationFrame(raf)
  audio.value?.pause()
  playing.value = false
}
function playQueue(list, kind = 'one', from = 0) {
  stop()
  queue = list; qi = from; qKind = kind
  seekPlay(queue[qi])
}
function seekPlay(k) {
  const a = audio.value
  if (!a) return
  timer = null
  cur.value = k
  a.currentTime = flat.value[k].t[0]
  a.playbackRate = prefs.value.rate
  playing.value = true
  a.play().then(() => { raf = requestAnimationFrame(step) }).catch(() => { playing.value = false })
}
function step() {
  const a = audio.value
  if (!a || a.paused) return
  if (a.currentTime >= flat.value[queue[qi]].t[1] + TAIL) return endOfLine()
  raf = requestAnimationFrame(step)
}
function endOfLine() {
  const a = audio.value, ln = flat.value[queue[qi]], last = qi === queue.length - 1
  addPractice(props.unit, props.section, { pass: 1 / flat.value.length, step: prefs.value.step }) // fala ouvida
  heardLine(queue[qi])
  if (last && !prefs.value.loop) {
    // fila terminou: o botão principal segue da fala seguinte (fim da section → começo)
    resumeK.value = queue[qi] + 1 < flat.value.length ? queue[qi] + 1 : 0
    stop(); queue = []; return
  }
  qi = last ? 0 : qi + 1
  const next = queue[qi]
  // pausa para repetir: o mesmo tempo da fala (na velocidade atual) + um respiro
  const wait = prefs.value.gap ? (ln.t[1] - ln.t[0]) / prefs.value.rate + 0.6 : last ? 0.8 : 0
  // fala seguinte logo adiante no áudio: deixa tocar a pausa natural entre as duas
  if (!wait && flat.value[next].t[0] >= a.currentTime - 0.05) {
    cur.value = next
    raf = requestAnimationFrame(step)
    return
  }
  a.pause()
  cur.value = next
  timer = setTimeout(() => seekPlay(next), wait * 1000)
}

const allKs = () => flat.value.map((_, k) => k)
// botão principal: pausa; ou toca a section a partir de onde você está (a fala pausada, ou a seguinte
// ao que acabou de ouvir pelo ▶ de um diálogo). "Só os difíceis" pausado no meio continua nesse modo.
function toggle() {
  if (playing.value) { stop(); if (queue.length) resumeK.value = queue[qi]; return }
  if (queue.length && qKind === 'hard') return playQueue(queue, 'hard', qi)
  playQueue(allKs(), 'all', Math.min(resumeK.value, flat.value.length - 1))
}
// diálogo de onde o botão principal vai continuar (para mostrar no botão)
const resumeItem = computed(() => (playing.value || !flat.value.length || (queue.length && qKind === 'hard') ? 0 : sec.value.items[flat.value[Math.min(resumeK.value, flat.value.length - 1)].item].n))
function clickLine(e, k) {
  const btn = e.target.closest('.nref') // número de nota: abre/fecha a nota em vez de tocar
  if (btn) { openNote.value = openNote.value?.k === k && openNote.value.n === btn.dataset.n ? null : { k, n: btn.dataset.n }; return }
  playQueue([k])
}
function onKey(e) {
  if (e.target.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey || !flat.value.length) return
  if (e.key === ' ') { e.preventDefault(); toggle() }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    const k = Math.min(flat.value.length - 1, Math.max(0, (cur.value < 0 ? -1 : cur.value) + (e.key === 'ArrowRight' ? 1 : -1)))
    playQueue([k])
  }
}
// o link do áudio vale 2 horas: se expirar (erro ao tocar), pede outro uma vez
let renewed = false
async function onAudioError() {
  if (renewed) { audioFail.value = true; return }
  renewed = true
  try { src.value = await audioUrl(track.value) } catch (e) { audioFail.value = true }
}

const openNote = ref(null)

// ---------- progresso: tempo de treino (tocando ou na pausa para repetir, com a tela à vista) ----------
let tick = 0, lastT = 0
function clock(on) {
  if (tick) { lap(); clearInterval(tick); tick = 0 }
  if (on) { lastT = Date.now(); tick = setInterval(lap, 1000) }
}
function lap() {
  const now = Date.now(), dt = Math.min(now - lastT, 3000) / 1000 // pausa longa do navegador não vira treino
  lastT = now
  if (document.visibilityState === 'visible') addPractice(props.unit, props.section, { sec: dt, step: prefs.value.step })
}
watch(playing, clock)
const mine = computed(() => bySec.value[secKey(props.unit, props.section)] || { p: 0, st: 0 })

// ---------- trilha: passada completa no passo escolhido (todas as falas ouvidas com os controles do passo) ----------
const tl = computed(() => trailFor(props.unit, props.section)) // trilha desta section
const mismatch = computed(() => prefs.value.step > 0 && !stepOk(prefs.value.step, prefs.value))
let heard = new Set()
watch(() => prefs.value.step, () => { heard = new Set() })
function heardLine(k) {
  const n = prefs.value.step
  if (!n || mismatch.value) return
  heard.add(k)
  if (heard.size < flat.value.length) return
  heard = new Set()
  if (RATED(n)) { rating.value = { n }; hardSel.value = [] } // pede a autoavaliação
  else report(n, finishPass(props.unit, props.section, n))
}
const rating = ref(null)  // { n }: painel "Como foi?" aberto
const hardSel = ref([])   // diálogos marcados como difíceis no painel
const msg = ref(null)     // resultado: { n, done, reopened }
const toggleHard = n => { hardSel.value = hardSel.value.includes(n) ? hardSel.value.filter(x => x !== n) : [...hardSel.value, n] }
function rate(r) {
  const n = rating.value.n
  rating.value = null
  report(n, finishPass(props.unit, props.section, n, r, hardSel.value.length ? hardSel.value : null))
}
function report(n, res) { msg.value = { n, ...res } }
const nextAfter = computed(() => (msg.value?.done ? nextStep(tl.value) : 0))
// treinar só os diálogos difíceis, em repetição
function playHard() {
  const list = sec.value.items.flatMap((it, i) => (tl.value.hard.includes(it.n) ? ks(i) : []))
  if (!list.length) return
  prefs.value.loop = true
  msg.value = null
  playQueue(list, 'hard')
}
const isMastered = computed(() => !!mastered.value[secKey(props.unit, props.section)])
const nf = (x, d = 1) => x.toLocaleString(locale.value, { maximumFractionDigits: d })
// meta do dia cumprida agora: comemora
const toast = ref(false)
let toastT = 0
watch(goalMet, (v, old) => { if (v && !old) { toast.value = true; clearTimeout(toastT); toastT = setTimeout(() => { toast.value = false }, 6000) } })
// fala atual sempre visível (ao tocar tudo, a tela acompanha)
watch(cur, k => {
  if (k < 0 || queue.length < 2) return
  document.querySelector(`.ln[data-k="${k}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
})

// ---------- navegação entre sections ----------
const order = computed(() => props.index.units.flatMap(u => u.sections.map(s => [u.unit, s.section])))
const pos = computed(() => order.value.findIndex(([u, s]) => u === props.unit && s === props.section))
const prev = computed(() => order.value[pos.value - 1])
const next = computed(() => order.value[pos.value + 1])
const STYLE = { C: 'casual', D: 'diff', F: 'formal' }
</script>

<template>
  <div class="player" :class="{ nofuri: !prefs.furi, nojp: !prefs.jp }">
    <h2 class="go" style="margin-top: 0">Unit {{ unit }} · section {{ section }} <small class="muted">{{ t('shadow.track', { n: String(track).padStart(2, '0') }) }}</small></h2>
    <p class="mystat muted">
      {{ t('prog.passesN', { n: nf(mine.p) }) }} · {{ t('trail.name') }} <span class="dots" :aria-label="t('trail.dotsLabel')">{{ dots(tl) }}</span>
      · {{ t('prog.todayOf', { n: nf(todayMin, 0), g: goal.min }) }}<template v-if="isMastered"> · <b class="ok">✓ {{ t('prog.mastered') }}</b></template>
    </p>
    <p v-if="toast" class="toast" role="status">🎉 {{ t('prog.goalDone', { g: goal.min }) }}</p>
    <p v-if="fail" class="bad">{{ t('shadow.loadFail') }}</p>
    <p v-else-if="!sec">{{ t('shadow.loading') }}</p>

    <template v-else>
      <audio ref="audio" :src="src" preload="auto" @error="onAudioError" @pause="playing = !!timer" @play="playing = true"></audio>
      <p v-if="audioFail" class="bad">{{ t('shadow.audioFail') }}</p>

      <!-- passos e opções (no topo, rolam com a página); tocar e velocidade ficam no rodapé (.dock) -->
      <div class="ctrl">
        <div v-if="guide" class="row0" role="group" :aria-label="t('shadow.step')">
          <span class="muted">{{ t('shadow.step') }}</span>
          <button v-for="s in guide.steps" :key="s.n" type="button" :class="{ on: prefs.step === s.n, done: stepDone(tl, s.n) }" :aria-pressed="prefs.step === s.n"
            :title="s.title + ' · ' + t('trail.req', { c: tl.c[s.n - 1], r: REQ[s.n - 1] })" @click="setStep(s.n)">{{ s.n }}<small>{{ stepDone(tl, s.n) ? '✓' : tl.c[s.n - 1] + '/' + REQ[s.n - 1] }}</small></button>
        </div>
        <div class="row2">
          <label><input v-model="prefs.loop" type="checkbox"> {{ t('shadow.loop') }}</label>
          <label><input v-model="prefs.gap" type="checkbox"> {{ t('shadow.gap') }}</label>
          <span class="sep" aria-hidden="true">|</span>
          <label><input v-model="prefs.jp" type="checkbox"> {{ t('shadow.jp') }}</label>
          <label><input v-model="prefs.furi" type="checkbox"> {{ t('shadow.furi') }}</label>
          <label><input v-model="prefs.tr" type="checkbox"> {{ t('shadow.tr') }}</label>
        </div>
      </div>
      <p v-if="curStep" class="stepnote"><b>{{ t('shadow.step') }} {{ curStep.n }} · {{ curStep.title }}</b><span v-if="curStep.method" class="muted"> ({{ curStep.method }})</span><br>{{ curStep.text }} <span class="app">{{ curStep.app }}</span>
        <br><span v-if="mismatch" class="warn">⚠ {{ t('trail.noCount', { n: curStep.n }) }}</span>
        <span v-else class="muted">{{ stepDone(tl, curStep.n) ? '✓ ' + t('trail.stepDone') : t(RATED(curStep.n) ? 'trail.howCountRated' : 'trail.howCount', { c: tl.c[curStep.n - 1], r: REQ[curStep.n - 1] }) }}</span></p>
      <p v-else class="hint">{{ t('shadow.howTo') }}</p>

      <p v-if="tl.hard.length" class="hardbar">⚠ {{ t('trail.hardList', { list: tl.hard.join(', ') }) }}
        <button type="button" class="back" @click="playHard">▶ {{ t('trail.playHard') }}</button></p>

      <article v-for="(it, i) in sec.items" :key="i" class="topic dlg" :class="{ hard: tl.hard.includes(it.n) }">
        <div class="dh">
          <span v-if="it.style" class="tag" :title="t('shadow.style.' + STYLE[it.style])">{{ it.style }} · {{ t('shadow.style.' + STYLE[it.style]) }}</span>
          <span v-if="tl.hard.includes(it.n)" class="tag hardtag">⚠ {{ t('trail.hard') }}</span>
          <!-- à direita: alcance do polegar direito -->
          <button type="button" class="num" :title="t('shadow.playItem', { n: it.n })" :aria-label="t('shadow.playItem', { n: it.n })" @click="playQueue(ks(i))">▶ {{ it.n }}</button>
        </div>
        <p v-if="it.scene" class="scene"><span lang="ja" class="jp" v-html="'（' + jpHtml(it.scene.jp) + '）'"></span> <span v-if="prefs.tr">{{ tr(it.scene) }}</span></p>
        <div v-for="(ln, j) in it.lines" :key="j" class="ln" :class="{ on: cur === startOf[i] + j }" :data-k="startOf[i] + j" @click="clickLine($event, startOf[i] + j)">
          <b class="who">{{ ln.who }}</b>
          <div>
            <p class="jp" lang="ja" v-html="jpHtml(ln.jp)"></p>
            <p v-if="prefs.tr" class="trl">{{ tr(ln) }}</p>
            <p v-if="openNote && openNote.k === startOf[i] + j && note(openNote.n)" class="note" @click.stop>
              <b>{{ openNote.n }} · <span lang="ja">{{ plain(note(openNote.n).term) }}</span></b> {{ tr(note(openNote.n)) }}
            </p>
          </div>
        </div>
      </article>

      <details v-if="notes" class="notes">
        <summary>{{ t('shadow.notes', { n: unit }) }}</summary>
        <p v-for="n in notes.notes" :key="n.n"><b>{{ n.n }} · <span lang="ja" v-html="jpHtml(n.term)"></span></b><br>{{ tr(n) }}</p>
      </details>
      <details v-if="notes && notes.column" class="notes">
        <summary>{{ t('shadow.column') }} · <span lang="ja" v-html="jpHtml(notes.column.title)"></span></summary>
        <p>{{ notes.column.intro_pt }}</p>
        <div v-for="(x, i) in notes.column.items" :key="i" class="ex">
          <p class="jp" lang="ja">{{ x.kana }}</p>
          <p v-if="x.jp !== x.kana" class="tr" lang="ja" v-html="jpHtml(x.jp)"></p>
          <p class="tr">{{ x.pt }}</p>
        </div>
      </details>

      <div v-if="rating" class="panel" role="dialog" :aria-label="t('trail.howWas')">
        <p><b>{{ t('trail.passDone', { n: rating.n }) }}</b> {{ t('trail.howWas') }}</p>
        <div class="rates">
          <button type="button" class="back" @click="rate('stuck')">😣 {{ t('trail.stuck') }}</button>
          <button type="button" class="back" @click="rate('almost')">🙂 {{ t('trail.almost') }}</button>
          <button type="button" @click="rate('ok')">😎 {{ t('trail.ok') }}</button>
        </div>
        <p class="muted small">{{ t('trail.whichHard') }}</p>
        <div class="chips">
          <button v-for="it in sec.items" :key="it.n" type="button" class="chip" :class="{ on: hardSel.includes(it.n) }" :aria-pressed="hardSel.includes(it.n)" @click="toggleHard(it.n)">{{ it.n }}</button>
        </div>
      </div>
      <div v-else-if="msg" class="panel" role="status">
        <p v-if="msg.reopened"><b>{{ t('trail.reopened', { n: msg.n }) }}</b></p>
        <p v-else-if="msg.done"><b>🎉 {{ t('trail.done', { n: msg.n }) }}</b> <span v-if="!nextAfter">{{ t('trail.allDone') }}</span></p>
        <p v-else>{{ t('trail.counted', { n: msg.n, c: tl.c[msg.n - 1], r: REQ[msg.n - 1] }) }}</p>
        <div class="rates">
          <button v-if="nextAfter" type="button" @click="goStep(nextAfter); msg = null">{{ t('trail.goNext', { n: nextAfter }) }} →</button>
          <button v-if="tl.hard.length" type="button" class="back" @click="playHard">▶ {{ t('trail.playHard') }}</button>
          <button type="button" class="back" @click="msg = null">{{ t('trail.close') }}</button>
        </div>
      </div>

      <div class="master">
        <button type="button" :class="isMastered ? 'back' : ''" :aria-pressed="isMastered" @click="toggleMastered(unit, section)">{{ isMastered ? '✓ ' + t('prog.mastered') : t('prog.markMastered') }}</button>
        <small class="muted">{{ t('prog.masterHint') }}</small>
      </div>

      <div class="pager">
        <button v-if="prev" class="back" @click="emit('select', ...prev)">← {{ prev[0] === unit ? '' : 'Unit ' + prev[0] + ' · ' }}section {{ prev[1] }}</button><span v-else></span>
        <button v-if="next" class="back" @click="emit('select', ...next)">{{ next[0] === unit ? '' : 'Unit ' + next[0] + ' · ' }}section {{ next[1] }} →</button>
      </div>

      <!-- rodapé preso na tela: velocidade à esquerda, tocar à direita (polegar direito) -->
      <div class="dock">
        <label class="sp"><span class="lbl">{{ t('shadow.speed') }}</span>
          <select v-model.number="prefs.rate" :aria-label="t('shadow.speed')"><option v-for="r in RATES" :key="r" :value="r">{{ r }}×</option></select>
        </label>
        <button type="button" class="big" @click="toggle">{{ playing ? '⏸ ' + t('shadow.pause') : '▶ ' + t('shadow.play') }}<small v-if="resumeItem > 1" class="from">{{ t('shadow.fromItem', { n: resumeItem }) }}</small></button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ctrl { background: var(--sheet); border: 1.5px solid var(--line); border-radius: 12px; padding: 10px 14px; box-shadow: 0 2px 10px rgba(30, 45, 60, .07); }
.row0 { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; font-size: .9rem; }
.row0 button { min-width: 2.2rem; padding: 3px 10px; background: var(--sheet); color: var(--ink); border-color: var(--line); font-weight: 400; }
.row0 button.on { background: var(--accent); border-color: var(--accent); color: var(--on-accent); font-weight: 700; }
.stepnote { background: var(--sheet); border-left: 4px solid var(--accent); border-radius: 8px; padding: 8px 12px; margin: 12px 0; font-size: .95rem; line-height: 1.6; }
.stepnote .app { color: var(--accent); }
.dock { position: sticky; bottom: 10px; z-index: 7; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 10px; margin-top: 16px;
  background: var(--sheet); border: 1.5px solid var(--line); border-radius: 14px; padding: 8px; box-shadow: 0 4px 18px rgba(30, 45, 60, .18); }
.dock .sp { margin: 0 0 0 6px; gap: 6px; white-space: nowrap; }
/* o tocar preenche o espaço que sobra e nunca passa da borda */
.dock .big { width: 100%; min-width: 0; margin: 0; min-height: 3rem; padding: 6px 12px; font-size: 1.05rem; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.2; overflow: hidden; }
.dock .big, .dock .from { white-space: nowrap; text-overflow: ellipsis; }
@media (max-width: 360px) { .dock .sp .lbl { display: none; } } /* tela muito estreita: só o seletor */
.dock .from { font-size: .75rem; font-weight: 400; opacity: .9; }
.sp { margin: 0; }
.row2 { display: flex; flex-wrap: wrap; align-items: center; gap: 0 4px; font-size: .92rem; }
.row2 label { margin: 2px 12px 2px 0; gap: 6px; }
.sep { color: var(--line); margin-right: 12px; }
.dlg { padding: 10px 16px; }
.dh { display: flex; align-items: center; gap: 10px; margin-bottom: 2px; }
.num { margin-left: auto; min-width: 3.2rem; min-height: 2.3rem; padding: 2px 14px; font-size: .95rem; }
.tag { font-size: .8rem; padding: 1px 10px; }
.scene { margin: 4px 0 0 !important; color: var(--ok); }
.ln { display: grid; grid-template-columns: 1.4em 1fr; gap: 0 8px; padding: 6px 8px; margin: 2px -8px; border-radius: 10px; cursor: pointer; border: 1.5px solid transparent; }
.ln:hover { border-color: var(--line); }
.ln.on { background: var(--chip); border-color: var(--accent); }
.who { color: var(--muted); line-height: 2.2; }
.jp { font-size: 1.35rem; line-height: 2.1; margin: 0 !important; }
.jp :deep(rt) { font-size: .62rem; color: var(--muted); }
.nofuri :deep(rt) { visibility: hidden; }
.nojp .ln .jp, .nojp .scene .jp { filter: blur(7px); transition: filter .15s; }
.nojp .ln:hover .jp { filter: none; }
.trl { color: var(--muted); margin: 0 !important; font-size: 1rem; line-height: 1.5; }
:deep(.nref) { font-size: .65rem; padding: 0 5px; margin: 0 2px; border-radius: 999px; vertical-align: super; line-height: 1.3; background: var(--sheet); color: var(--accent); border: 1.5px solid var(--accent); }
.note { background: var(--paper); border-radius: 8px; padding: 6px 10px; margin: 6px 0 2px !important; font-size: .95rem; line-height: 1.6; cursor: default; }
.notes p { margin: 10px 0; }
.mystat { margin: -4px 0 12px; font-size: .92rem; }
.dots { letter-spacing: 2px; color: var(--accent); }
.row0 button { display: inline-flex; flex-direction: column; align-items: center; line-height: 1.15; }
.row0 button small { font-size: .68rem; opacity: .85; }
.row0 button.done:not(.on) { border-color: var(--ok); color: var(--ok); }
.warn { color: var(--bad); }
.hardbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
.dlg.hard { border-left: 4px solid var(--bad); }
.hardtag { color: var(--bad); border-color: var(--bad); }
.panel { position: sticky; bottom: 82px; z-index: 6; background: var(--sheet); border: 2px solid var(--accent); border-radius: 14px; padding: 10px 14px; margin: 14px 0; box-shadow: 0 4px 18px rgba(30, 45, 60, .18); }
.panel p { margin: 4px 0; }
.rates, .chips { display: flex; flex-wrap: wrap; gap: 6px 8px; margin: 6px 0; }
.chip { min-width: 2.4rem; padding: 3px 10px; background: var(--sheet); color: var(--ink); border-color: var(--line); font-weight: 400; }
.chip.on { background: var(--bad); border-color: var(--bad); color: var(--sheet); font-weight: 700; }
.small { font-size: .88rem; }
.mystat .ok { color: var(--ok); }
.toast { position: sticky; top: calc(var(--bar-h) + 6px); z-index: 6; background: var(--ok); color: var(--sheet); border-radius: 12px; padding: 10px 14px; font-weight: 700; text-align: center; }
.master { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; margin: 18px 0 4px; }
.notes .ex .jp { font-size: 1.2rem; }
</style>
