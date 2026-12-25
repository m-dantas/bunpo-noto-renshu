<script setup>
// Meu progresso no shadowing: hoje e a meta, sequência, calendário das últimas 12 semanas, sections por unit.
// Dados em src/shadowing/progress.js (aparelho + Supabase).
import { computed, ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { goal, setGoal, todayMin, goalMet, streak, best, days, bySec, mastered, secKey, dayKey, syncState, suggest, trail, dots, nextStep, REQ } from '../shadowing/progress'

import { pushReady, pushSupported, pushOn, pushPerm, checkPush, enablePush, disablePush, testPush } from '../shadowing/push'

const props = defineProps({ index: Object })
const emit = defineEmits(['select'])
const { t, locale } = useI18n()
const nf = (x, d = 1) => x.toLocaleString(locale.value, { maximumFractionDigits: d })

const order = computed(() => props.index.units.flatMap(u => u.sections.map(s => [u.unit, s.section])))
const sug = computed(() => suggest(order.value))
const pct = computed(() => Math.min(100, (todayMin.value / goal.value.min) * 100))

// meta (o campo só grava números válidos)
const gMin = ref(goal.value.min)
const saveGoal = () => {
  const min = Math.round(+gMin.value)
  if (min >= 1 && min <= 240) setGoal({ min })
  gMin.value = goal.value.min
}

// calendário: 12 semanas, colunas = semanas (domingo em cima), hoje na última coluna
const WEEKS = 12
const cal = computed(() => {
  const end = new Date(), start = new Date()
  start.setDate(end.getDate() - end.getDay() - (WEEKS - 1) * 7)
  const cols = [], fmt = new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short' })
  for (let w = 0; w < WEEKS; w++) {
    const col = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + w * 7 + i)
      const k = dayKey(d), future = d > end
      const r = days.value[k], min = (r?.s || 0) / 60
      // nível: 0 nada · 1 menos da metade da meta · 2 até a meta · 3 meta cumprida
      const lv = future || min < 1 ? 0 : min >= goal.value.min ? 3 : min >= goal.value.min / 2 ? 2 : 1
      col.push({ k, future, lv, tip: `${fmt.format(d)}: ${t('prog.tipDay', { m: nf(min, 0), p: nf(r?.p || 0) })}` })
    }
    cols.push(col)
  }
  return cols
})
const daysMet = computed(() => cal.value.flat().filter(c => c.lv === 3).length)

// por unit e section
const units = computed(() => props.index.units.map(u => {
  const secs = u.sections.map(s => {
    const k = secKey(u.unit, s.section), x = bySec.value[k], tr = trail.value[k] || { c: [0, 0, 0, 0, 0], hard: [] }
    return { s: s.section, preview: s.preview, p: x?.p || 0, last: x?.last || '', m: !!mastered.value[k], dots: dots(tr), next: nextStep(tr), hard: tr.hard }
  })
  return { unit: u.unit, secs, mast: secs.filter(x => x.m).length, started: secs.filter(x => x.p > 0 || x.dots !== '○○○○○').length }
}))
// lembretes (push): ativar, desativar e testar
const pBusy = ref(false), pMsg = ref('')
onMounted(checkPush)
async function pushAct(fn) {
  pBusy.value = true; pMsg.value = ''
  try {
    const r = await fn()
    if (fn === testPush) pMsg.value = r?.devices ? t('push.testSent') : t('push.noDevice')
  } catch (e) {
    pMsg.value = e?.code === 'denied' ? t('push.denied') : e?.code === 'nosw' ? t('push.noSw') : e?.code === 'auth' ? t('push.relogin') : t('push.fail', { msg: e?.message || e })
  } finally { pBusy.value = false }
}
const ago = d => {
  if (!d) return '—'
  const n = Math.round((new Date(dayKey() + 'T12:00:00') - new Date(d + 'T12:00:00')) / 864e5)
  return n === 0 ? t('prog.today') : n === 1 ? t('prog.yesterday') : t('prog.daysAgo', { n })
}
</script>

<template>
  <div class="prog">
    <!-- hoje -->
    <div class="topic today">
      <div class="big">
        <span class="n">{{ nf(todayMin, 0) }}</span><span class="of"> / {{ goal.min }} min</span>
        <div class="bar" role="progressbar" :aria-valuenow="Math.round(todayMin)" aria-valuemin="0" :aria-valuemax="goal.min" :aria-label="t('prog.todayLabel')"><i :style="{ width: pct + '%' }"></i></div>
        <p class="muted">{{ goalMet ? '✓ ' + t('prog.goalDoneShort') : todayMin < 1 ? t('prog.notYet') : t('prog.left', { n: nf(goal.min - todayMin, 0) }) }}</p>
      </div>
      <div class="stat"><span class="n">🔥 {{ streak }}</span><small class="muted">{{ t('prog.streak') }}</small></div>
      <div class="stat"><span class="n">{{ best }}</span><small class="muted">{{ t('prog.best') }}</small></div>
    </div>

    <p v-if="sug" class="sug">
      <b>{{ t('prog.sug.' + sug.kind) }}:</b> Unit {{ sug.at[0] }} · section {{ sug.at[1] }}<template v-if="sug.step"> · {{ t('shadow.step') }} {{ sug.step }}</template><template v-if="sug.hard.length"> · {{ t('trail.hardShort', { list: sug.hard.join(', ') }) }}</template>
      <button type="button" class="linkbtn" @click="emit('select', ...sug.at)">{{ t('prog.open') }} →</button>
    </p>

    <!-- calendário -->
    <h2 class="go">{{ t('prog.calendar') }}</h2>
    <div class="cal" role="img" :aria-label="t('prog.calLabel', { n: daysMet, w: WEEKS })">
      <div v-for="(col, w) in cal" :key="w" class="col">
        <span v-for="c in col" :key="c.k" class="cell" :class="['l' + c.lv, { fut: c.future, now: c.k === dayKey() }]" :title="c.future ? '' : c.tip"></span>
      </div>
    </div>
    <p class="legend muted">
      <span class="cell l0"></span> {{ t('prog.lv0') }}
      <span class="cell l1"></span> {{ t('prog.lv1') }}
      <span class="cell l2"></span> {{ t('prog.lv2') }}
      <span class="cell l3"></span> {{ t('prog.lv3') }}
    </p>

    <!-- sections -->
    <h2 class="go">{{ t('prog.sections') }}</h2>
    <p class="muted">{{ t('trail.lead', { r: REQ.join(' · ') }) }}</p>
    <details v-for="u in units" :key="u.unit" class="unit" :open="u.started > 0">
      <summary>
        <b>Unit {{ u.unit }}</b>
        <span class="ubar" aria-hidden="true"><i :style="{ width: (u.mast / u.secs.length) * 100 + '%' }"></i></span>
        <span class="muted">{{ t('trail.unitSum', { m: u.mast, n: u.secs.length, s: u.started }) }}</span>
      </summary>
      <table>
        <thead><tr><th>section</th><th>{{ t('trail.name') }}</th><th>{{ t('prog.colPasses') }}</th><th>{{ t('prog.colLast') }}</th><th></th></tr></thead>
        <tbody>
          <tr v-for="x in u.secs" :key="x.s" :class="{ dim: !x.p && !x.m }" @click="emit('select', u.unit, x.s)">
            <td><button type="button" class="linkbtn">{{ x.s }}</button> <span class="pv" lang="ja">{{ x.preview }}</span></td>
            <td><span class="dots" :title="x.next ? t('trail.nextIs', { n: x.next }) : t('prog.mastered')">{{ x.dots }}</span><span v-if="x.hard.length" class="hard" :title="t('trail.hardShort', { list: x.hard.join(', ') })"> ⚠</span></td>
            <td>{{ nf(x.p) }}</td>
            <td>{{ ago(x.last) }}</td>
            <td><b v-if="x.m" class="ok" :title="t('prog.mastered')">✓</b></td>
          </tr>
        </tbody>
      </table>
    </details>

    <!-- meta -->
    <h2 class="go">{{ t('prog.goalTitle') }}</h2>
    <form class="goal" @submit.prevent="saveGoal">
      <label>{{ t('prog.goalMin') }} <input v-model="gMin" type="number" min="1" max="240" inputmode="numeric" @change="saveGoal"> min</label>
    </form>
    <p class="muted small">{{ t('prog.passHelp') }}</p>

    <!-- lembretes -->
    <h2 class="go">{{ t('push.title') }}</h2>
    <p class="muted">{{ t('push.lead') }}</p>
    <p v-if="!pushReady" class="muted small">{{ t('push.notReady') }}</p>
    <p v-else-if="!pushSupported" class="muted small">{{ t('push.unsupported') }}</p>
    <template v-else>
      <p v-if="pushPerm === 'denied'" class="bad small">{{ t('push.denied') }}</p>
      <div class="pushrow">
        <button v-if="!pushOn" type="button" :disabled="pBusy || pushPerm === 'denied'" @click="pushAct(() => enablePush(locale))">🔔 {{ t('push.enable') }}</button>
        <template v-else>
          <span class="ok">✓ {{ t('push.on') }}</span>
          <button type="button" class="back" :disabled="pBusy" @click="pushAct(testPush)">{{ t('push.test') }}</button>
          <button type="button" class="back" :disabled="pBusy" @click="pushAct(disablePush)">{{ t('push.disable') }}</button>
        </template>
      </div>
      <p v-if="pMsg" class="small" role="status">{{ pMsg }}</p>
    </template>
    <p class="muted small">{{ t('prog.sync.' + syncState) }}</p>
  </div>
</template>

<style scoped>
.today { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 32px; }
.big { flex: 1 1 240px; }
.n { font-size: 2rem; font-weight: 700; line-height: 1.1; }
.of { color: var(--muted); }
.bar, .ubar { display: block; height: 10px; border-radius: 999px; background: var(--chip); overflow: hidden; margin: 8px 0 4px; }
.bar i, .ubar i { display: block; height: 100%; border-radius: 999px; background: var(--accent); transition: width .3s; }
.big p { margin: 0; }
.stat { display: flex; flex-direction: column; align-items: center; min-width: 5.5rem; }
.sug { background: var(--sheet); border-left: 4px solid var(--accent); border-radius: 8px; padding: 8px 12px; }
.cal { display: flex; gap: 3px; overflow-x: auto; padding: 2px; }
.col { display: flex; flex-direction: column; gap: 3px; }
.cell { display: inline-block; width: 16px; height: 16px; border-radius: 4px; vertical-align: middle; }
.l0 { background: var(--chip); }
.l1 { background: color-mix(in srgb, var(--accent) 35%, var(--sheet)); }
.l2 { background: color-mix(in srgb, var(--accent) 65%, var(--sheet)); }
.l3 { background: var(--accent); }
.fut { background: transparent; }
.now { outline: 2px solid var(--ink); outline-offset: 1px; }
.legend { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; font-size: .88rem; }
.legend .cell { margin-left: 8px; }
.unit { margin: 8px 0; }
.unit summary { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; cursor: pointer; }
.ubar { width: 120px; margin: 0; }
table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: .95rem; }
th { text-align: left; font-weight: 600; color: var(--muted); font-size: .85rem; padding: 4px 6px; }
td { padding: 5px 6px; border-top: 1px solid var(--line); cursor: pointer; }
tr:hover td { background: var(--chip); }
.dim td { color: var(--muted); }
.pv { color: var(--muted); font-size: .85rem; display: inline-block; max-width: 14em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: bottom; }
.ok { color: var(--ok); }
.dots { letter-spacing: 2px; color: var(--accent); }
.hard { color: var(--bad); }
.goal { display: flex; flex-wrap: wrap; gap: 8px 24px; }
.goal input { width: 5em; font: inherit; padding: 4px 8px; border: 1.5px solid var(--line); border-radius: 8px; background: var(--paper); color: var(--ink); }
.small { font-size: .88rem; }
.pushrow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.pushrow .back { margin: 0; }
@media (max-width: 560px) { .pv { display: none; } }
</style>
