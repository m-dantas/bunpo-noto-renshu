<script setup>
import { ref, shallowRef, computed, watch, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppBar from './components/AppBar.vue'
import Crumbs from './components/Crumbs.vue'
import CardGrid from './components/CardGrid.vue'
import TopicNav from './components/TopicNav.vue'
import LessonPage from './components/LessonPage.vue'
import GrammarDrill from './components/GrammarDrill.vue'
import SentenceBuilder from './components/SentenceBuilder.vue'
import ExtraDrill from './components/ExtraDrill.vue'
import ChapterPage from './components/ChapterPage.vue'
import KanjiDrill from './components/KanjiDrill.vue'
import PracticeMix from './components/PracticeMix.vue'
import ConjPractice from './components/ConjPractice.vue'
import ConjRules from './components/ConjRules.vue'
import FormDrill from './components/FormDrill.vue'
import HomePage from './components/HomePage.vue'
import ShadowPage from './components/ShadowPage.vue'
import { BOOKS, bookOf, bookBySlug, loadBook, currentBook } from './books'
import { bookPath, kanjiPath, conjPath, shadowPath, PROGRESS_PATH, partOf } from './router'
import { KCHAPTERS } from './data/kanji'
import { useI18n } from 'vue-i18n'
import { tc } from './i18n'

const { t, locale } = useI18n()

// Onde você está vem da URL (src/router.js); as ações abaixo só navegam.
// Navegação: cartões (início e listas de lições/capítulos/sections) + breadcrumb no topo de cada página.
const route = useRoute(), router = useRouter()
const P = x => (x === undefined || x === '' ? null : x) // parâmetro opcional ausente
const book = computed(() => (route.name === 'shadowProg' ? 'shadow' : ['bunpo', 'kanji', 'conj', 'mix', 'shadow'].includes(route.name) ? route.name : 'home')) // home | bunpo | kanji | conj | mix | shadow
const sProg = computed(() => route.name === 'shadowProg') // meu progresso no shadowing
const sUnit = computed(() => (book.value === 'shadow' && P(route.params.unit) != null ? +route.params.unit : null))
const sSection = computed(() => (sUnit.value == null ? null : +route.params.section))
const cur = computed(() => { // lição (bunpo) ou capítulo (kanji)
  const x = book.value === 'bunpo' ? P(route.params.lesson) : book.value === 'kanji' ? P(route.params.chapter) : null
  return x == null ? null : +x
})
const tab = computed(() => partOf(P(route.params.part))) // parte/seção (0..n) ou 'all'
const view = computed(() => { // home (lista) | menu (página da lição) | drill | build | num | cue | kdrill
  if (cur.value == null) return 'home'
  const m = P(route.params.mode)
  return !m ? 'menu' : book.value === 'kanji' ? 'kdrill' : m
})
const kmode = computed(() => (book.value === 'kanji' && P(route.params.mode)) || 'reading')
const conjTab = computed(() => P(route.params.tab) || 'practice') // 活用: practice | form | rules

// livro de gramática escolhido (A1–A2, A2–B1…; salvo no aparelho) e o conteúdo dele, carregado sob demanda.
// Uma URL de livro (/a2-b1/…) também escolhe o livro.
const gbook = currentBook
watch(() => route.params.book, slug => { const b = slug && bookBySlug(slug); if (b) gbook.value = b.id }, { immediate: true })
const bdata = shallowRef(null)
const bfail = ref(false)
watch(gbook, async id => {
  bfail.value = false
  try { const d = await loadBook(id); if (id === gbook.value) bdata.value = d } catch (e) { bfail.value = true }
}, { immediate: true })
const ready = computed(() => !!bdata.value && bdata.value.id === gbook.value) // conteúdo do livro atual já carregado
const B = computed(() => bookOf(gbook.value))

// última lição/capítulo aberto em cada livro: fica destacado na grade ao voltar para a lista
const last = reactive({})
const memKey = () => (book.value === 'bunpo' ? 'bunpo:' + gbook.value : book.value)
watch(cur, v => { if (v != null) last[memKey()] = v }, { immediate: true })

// ---------- listas (o mesmo padrão de cartões para lições e capítulos) ----------
const lessonCards = computed(() => B.value.lessons.map((l, i) => {
  const ok = B.value.ready.includes(i + 1)
  return { key: i + 1, label: `第${i + 1}課`, title: l.title, lang: 'ja', sub: ok ? tc(l.pt) : t('menu.soon'), disabled: !ok }
}))
const reviewCard = computed(() => {
  const r = B.value.review
  return r ? [{ key: 'review', label: '復習', title: t('menu.review', { lessons: r.lessons }), sub: t('menu.reviewSub'), href: import.meta.env.BASE_URL + r.href }] : []
})
const chapterCards = computed(() => KCHAPTERS.map(c => ({ key: c.n, label: `${c.n}章`, title: c.title, lang: 'ja', sub: c.ready ? tc(c.pt) : t('menu.soon'), disabled: !c.ready })))

const labels = computed(() => { // partes da lição / seções do capítulo
  if (cur.value == null) return []
  if (book.value === 'bunpo') return ready.value ? bdata.value.grammar[cur.value].map(x => tc(x[0])) : []
  return KCHAPTERS.find(c => c.n === cur.value).sections.map(s => tc(s.t))
})
const topic = computed(() => (tab.value === 'all' ? null : tab.value)) // null = tudo
const lessonName = computed(() => {
  if (cur.value == null) return ''
  if (book.value === 'bunpo') return `第${cur.value}課 ${B.value.lessons[cur.value - 1].title}`
  return `${cur.value}章 ${KCHAPTERS.find(c => c.n === cur.value).title}`
})
const partName = computed(() => (tab.value === 'all' ? t('common.all') : labels.value[tab.value] || ''))
const modeName = computed(() => {
  if (view.value === 'kdrill') return t('kanji.modes.' + kmode.value)
  return { drill: t('lesson.drill'), build: t('lesson.build'), cue: t('common.cue'), num: t('common.num') }[view.value] || ''
})

// ---------- breadcrumb, título e subtítulo ----------
const crumbs = computed(() => {
  if (book.value === 'home') return []
  const c = [{ label: t('nav.home'), to: '/' }]
  if (book.value === 'conj') return [...c, { label: '活用 · ' + t('conj.name'), to: conjPath() }]
  if (book.value === 'mix') return [...c, { label: '練習 · ' + t('menu.mix'), to: '/renshu' }]
  if (book.value === 'shadow') {
    c.push({ label: '影読 · ' + t('shadow.name'), to: shadowPath() })
    if (sUnit.value != null) c.push({ label: `Unit ${sUnit.value} · section ${sSection.value}`, to: shadowPath(sUnit.value, sSection.value) })
    if (sProg.value) c.push({ label: t('prog.title'), to: PROGRESS_PATH })
    return c
  }
  const isB = book.value === 'bunpo'
  c.push({ label: isB ? '文法 · ' + B.value.name : '漢字 · ' + t('nav.kanji'), to: isB ? bookPath(gbook.value) : kanjiPath() })
  if (cur.value == null) return c
  c.push({ label: lessonName.value, to: isB ? bookPath(gbook.value, cur.value) : kanjiPath(cur.value) })
  if (labels.value.length > 1) c.push({ label: partName.value, to: isB ? bookPath(gbook.value, cur.value, tab.value) : kanjiPath(cur.value, tab.value) })
  if (view.value !== 'menu') c.push({ label: modeName.value, to: route.fullPath })
  return c
})
const title = computed(() => {
  if (book.value === 'home') return '文法ノート'
  if (book.value === 'conj') return '活用 · ' + t('conj.name')
  if (book.value === 'mix') return '練習 · ' + t('app.mixName')
  if (book.value === 'shadow') return sProg.value ? t('prog.title') : 'シャドーイング 初中級'
  if (cur.value == null) return book.value === 'bunpo' ? B.value.title : '漢字 hop! step! jump!'
  return lessonName.value
})
const sub = computed(() => {
  if (book.value === 'home') return t('app.sub.home')
  if (book.value === 'mix') return t('app.sub.mix')
  if (book.value === 'conj') return t('conj.sub')
  if (book.value === 'shadow') return t('shadow.sub')
  if (cur.value == null) return book.value === 'bunpo' ? 'わたしの文法ノート' : '初級 I · WEWORLD'
  return (book.value === 'bunpo' ? 'わたしの文法ノート · ' + B.value.name : '漢字 hop! step! jump!') + (view.value !== 'menu' && labels.value.length > 1 ? ' · ' + partName.value : '')
})
// telas de escolha (início e listas) usam a largura toda; páginas de lição e treinos, a coluna de leitura
const wide = computed(() => book.value === 'home' || ((book.value === 'bunpo' || book.value === 'kanji') && cur.value == null) || (book.value === 'shadow' && sUnit.value == null))
const showTopics = computed(() => view.value === 'menu' && labels.value.length > 1 && (book.value === 'bunpo' || book.value === 'kanji'))

// ---------- ações (só navegam) ----------
const pick = n => router.push(book.value === 'bunpo' ? bookPath(gbook.value, n) : kanjiPath(n))
const setGbook = id => router.push(bookPath(id))
const setTab = n => router.push(book.value === 'bunpo' ? bookPath(gbook.value, cur.value, n) : kanjiPath(cur.value, n))
// abre um treino (v: drill | build | num | cue | kdrill; mode: o treino de kanji)
const go = (v, mode) => router.push(book.value === 'bunpo' ? bookPath(gbook.value, cur.value, tab.value, v) : kanjiPath(cur.value, tab.value, mode))
// "voltar à lição" de dentro de um treino: se você veio da lição, é o mesmo que o voltar do navegador
// (assim o histórico não acumula idas e vindas); se abriu o treino por um link, vai para a lição
function back() {
  const to = book.value === 'bunpo' ? bookPath(gbook.value, cur.value, tab.value) : kanjiPath(cur.value, tab.value)
  if (window.history.state && window.history.state.back === to) router.back()
  else router.replace(to)
}
const setConj = m => router.push(conjPath(m))
</script>

<template>
  <div class="shell">
    <AppBar @login="router.push(shadowPath())" />
    <div class="wrap">
      <div v-if="showTopics" class="topics-col">
        <TopicNav :tab="tab" :labels="labels" :title="t(book === 'bunpo' ? 'app.parts' : 'app.sections')" @update:tab="setTab" />
      </div>
      <main :class="{ wide }">
        <Crumbs v-if="crumbs.length" :items="crumbs" />
        <h1>{{ title }}</h1>
        <p class="sub">{{ sub }}</p>
        <!-- os treinos geram as questões já no idioma escolhido: ao trocar de idioma, recomeçam (:key) -->
        <HomePage v-if="book === 'home'" @open="p => router.push(p)" />
        <PracticeMix v-else-if="book === 'mix'" :key="'mix-' + locale" />
        <ShadowPage v-else-if="book === 'shadow'" :unit="sUnit" :section="sSection" :progress="sProg" @select="(u, x) => router.push(shadowPath(u, x))" @progress="router.push(PROGRESS_PATH)" />
        <template v-else-if="book === 'conj'">
          <div class="modes" role="tablist" :aria-label="t('conj.name')">
            <button v-for="m in ['practice', 'form', 'rules']" :key="m" type="button" role="tab" :aria-selected="conjTab === m" :class="{ on: conjTab === m }" @click="setConj(m)">{{ t('rules.tab.' + m) }}</button>
          </div>
          <!-- v-show: trocar para as regras no meio do treino não perde a sessão -->
          <ConjPractice v-show="conjTab === 'practice'" :key="'conj-' + locale" />
          <FormDrill v-show="conjTab === 'form'" :key="'form-' + locale" />
          <ConjRules v-if="conjTab === 'rules'" />
        </template>

        <!-- listas: lições do livro de gramática e capítulos de kanji, no mesmo padrão de cartões -->
        <template v-else-if="view === 'home' && book === 'bunpo'">
          <div class="seg lvl" role="group" :aria-label="t('menu.level')">
            <button v-for="b in BOOKS" :key="b.id" type="button" :class="{ on: gbook === b.id }" :aria-pressed="gbook === b.id" @click="setGbook(b.id)">{{ b.name }}</button>
          </div>
          <CardGrid v-if="reviewCard.length" :items="reviewCard" />
          <p class="lead">{{ t(lessonCards.some(x => !x.disabled) ? 'hub.chooseLesson' : 'app.bookSoon') }}</p>
          <CardGrid :items="lessonCards" :current="last[memKey()]" @pick="pick" />
        </template>
        <template v-else-if="view === 'home'">
          <p class="lead">{{ t('hub.chooseChapter') }}</p>
          <CardGrid :items="chapterCards" :current="last[memKey()]" @pick="pick" />
        </template>

        <!-- livro de gramática: espera o conteúdo do livro carregar -->
        <p v-else-if="book === 'bunpo' && !ready" :class="{ bad: bfail }">{{ t(bfail ? 'app.loadFail' : 'app.loading') }}</p>
        <LessonPage v-else-if="view === 'menu' && book === 'bunpo'" :key="gbook" :tab="tab" @update:tab="setTab" :data="bdata" :lesson="cur" @go="go" />
        <ChapterPage v-else-if="view === 'menu'" :tab="tab" @update:tab="setTab" :chapter="cur" @go="go" />
        <GrammarDrill v-else-if="view === 'drill'" :key="'drill-' + gbook + locale" :data="bdata" :lesson="cur" :topic="topic" @back="back" />
        <SentenceBuilder v-else-if="view === 'build'" :key="'build-' + gbook + locale" :data="bdata" :lesson="cur" :topic="topic" @back="back" />
        <ExtraDrill v-else-if="view === 'num' || view === 'cue'" :key="view + gbook + locale" :data="bdata" :lesson="cur" :topic="topic" :kind="view" @back="back" />
        <KanjiDrill v-else :key="'k-' + locale" :chapter="cur" :section="topic" :mode="kmode" @back="back" />
      </main>
    </div>
  </div>
</template>
