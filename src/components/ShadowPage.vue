<script setup>
// Shadowing (シャドーイング 初中級): área com login. Mostra o login, a lista de sections ou o player.
// O conteúdo vem do Supabase (src/shadowing/store.js); nada do livro está no código.
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { configured, user, started, index, indexFail, start, login, loadIndex, loadGuide } from '../shadowing/store'
import ShadowPlayer from './ShadowPlayer.vue'
import CardGrid from './CardGrid.vue'
import ShadowGuide from './ShadowGuide.vue'
import ShadowProgress from './ShadowProgress.vue'
import { goal, todayMin, goalMet, streak, mastered, secKey, suggest, trail, dots } from '../shadowing/progress'

const props = defineProps({ unit: Number, section: Number, progress: Boolean })
const emit = defineEmits(['select', 'progress'])
const { t, locale } = useI18n()
const nf = (x, d = 1) => x.toLocaleString(locale.value, { maximumFractionDigits: d })

onMounted(() => start().catch(() => {}))

const email = ref(''), password = ref(''), busy = ref(false), err = ref('')
async function submit() {
  busy.value = true; err.value = ''
  try { await login(email.value.trim(), password.value); password.value = '' } catch (e) {
    err.value = /invalid/i.test(e?.message || '') ? t('shadow.badLogin') : t('shadow.loginFail', { msg: e?.message || e })
  } finally { busy.value = false }
}
const retry = () => loadIndex().catch(() => {})

// como usar (método do livro): aberto na primeira visita, depois fica recolhido
const guide = ref(null)
watch(index, v => { if (v?.guide && !guide.value) loadGuide().then(g => { guide.value = g }).catch(() => {}) }, { immediate: true })
const GSEEN = 'shadow.guideSeen'
const guideOpen = ref((() => { try { return !localStorage.getItem(GSEEN) } catch (e) { return true } })())
const onGuide = e => { guideOpen.value = e.target.open; try { localStorage.setItem(GSEEN, '1') } catch (err) { /* sem storage */ } }
// sections de uma unit no padrão de cartões do app
// (com o progresso: a trilha dos 5 passos ●●◐○○ e ✓ quando dominada)
const cards = u => u.sections.map(s => {
  const k = secKey(u.unit, s.section), tr = trail.value[k], d = tr ? dots(tr) : ''
  return { key: s.section, label: `section ${s.section}`, title: s.preview, lang: 'ja', badge: mastered.value[k] ? '✓' : '',
    sub: t('shadow.track', { n: String(s.track).padStart(2, '0') }) + ' · ' + t('shadow.dialogs', { n: s.items }) + (d && d !== '○○○○○' ? ' · ' + d : '') }
})
const order = computed(() => (index.value ? index.value.units.flatMap(u => u.sections.map(s => [u.unit, s.section])) : []))
const sug = computed(() => suggest(order.value))

const found = computed(() => {
  if (!index.value || props.unit == null) return null
  const u = index.value.units.find(x => x.unit === props.unit)
  return u && u.sections.find(s => s.section === props.section) ? { unit: props.unit, section: props.section } : null
})
</script>

<template>
  <section class="shadow">
    <p v-if="!configured" class="bad">{{ t('shadow.notConfigured') }}</p>
    <p v-else-if="!started">{{ t('shadow.loading') }}</p>

    <!-- login: o bucket só libera a leitura para a conta autorizada -->
    <form v-else-if="!user" class="topic login" @submit.prevent="submit">
      <h2>{{ t('shadow.loginTitle') }}</h2>
      <p class="lead">{{ t('shadow.loginLead') }}</p>
      <label class="fld">{{ t('shadow.email') }}<input v-model="email" type="email" autocomplete="username" required></label>
      <label class="fld">{{ t('shadow.password') }}<input v-model="password" type="password" autocomplete="current-password" required></label>
      <p v-if="err" class="bad" role="alert">{{ err }}</p>
      <button type="submit" :disabled="busy">{{ t(busy ? 'shadow.entering' : 'shadow.enter') }}</button>
    </form>

    <template v-else>
      <p v-if="indexFail" class="bad">{{ t('shadow.loadFail') }} <button class="linkbtn" @click="retry">{{ t('shadow.retry') }}</button></p>
      <p v-else-if="!index">{{ t('shadow.loading') }}</p>

      <ShadowProgress v-else-if="progress" :index="index" @select="(u, s) => emit('select', u, s)" />
      <ShadowPlayer v-else-if="found" :key="unit + '-' + section" :unit="unit" :section="section" :index="index" @select="(u, s) => emit('select', u, s)" />

      <template v-else>
        <p v-if="unit != null" class="bad">{{ t('shadow.notFound') }}</p>
        <details v-if="guide" class="howto" :open="guideOpen" @toggle="onGuide">
          <summary>{{ guide.title }}</summary>
          <ShadowGuide :guide="guide" />
        </details>
        <!-- resumo do dia: meta, sequência e sugestão -->
        <div class="topic daybox">
          <p class="dl">
            <b v-if="goalMet" class="ok">✓ {{ t('prog.goalDoneShort') }}</b>
            <b v-else-if="todayMin < 1">{{ t('prog.notYet') }}</b>
            <b v-else>{{ t('prog.left', { n: nf(goal.min - todayMin, 0) }) }}</b>
            <span class="muted"> · {{ t('prog.todayOf', { n: nf(todayMin, 0), g: goal.min }) }}<template v-if="streak"> · 🔥 {{ t('prog.streakN', { n: streak }) }}</template></span>
          </p>
          <p v-if="sug" class="dl">{{ t('prog.sug.' + sug.kind) }}: <button type="button" class="linkbtn" @click="emit('select', ...sug.at)">Unit {{ sug.at[0] }} · section {{ sug.at[1] }}</button><template v-if="sug.step"> · {{ t('shadow.step') }} {{ sug.step }}</template><template v-if="sug.hard.length"> · {{ t('trail.hardShort', { list: sug.hard.join(', ') }) }}</template></p>
          <button type="button" class="back" @click="emit('progress')">{{ t('prog.see') }} →</button>
        </div>
        <p class="lead">{{ t('shadow.choose') }}</p>
        <div v-for="u in index.units" :key="u.unit">
          <h2 class="go">Unit {{ u.unit }}</h2>
          <CardGrid :items="cards(u)" @pick="k => emit('select', u.unit, k)" />
        </div>
      </template>

    </template>
  </section>
</template>

<style scoped>
.login .fld { display: flex; flex-direction: column; align-items: stretch; gap: 4px; margin: 0 0 12px; }
.login input { font: inherit; font-size: 1.1rem; padding: 8px 12px; border: 1.5px solid var(--line); border-radius: 10px; background: var(--paper); color: var(--ink); }
.login input:focus { border-color: var(--accent); outline: none; }
.daybox { padding: 12px 16px; }
.daybox .dl { margin: 0 0 6px; }
.daybox .ok { color: var(--ok); }
</style>
