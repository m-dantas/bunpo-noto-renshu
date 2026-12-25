<script setup>
import { ref, shallowRef, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SideMenu from './components/SideMenu.vue'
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
import { BOOKS, bookOf, bookBySlug, loadBook, currentBook } from './books'
import { bookPath, kanjiPath, conjPath, partOf } from './router'
import { KCHAPTERS } from './data/kanji'
import { useI18n } from 'vue-i18n'
import { tc } from './i18n'

const { t, locale } = useI18n()

// Onde você está vem da URL (src/router.js); as ações abaixo só navegam
const route = useRoute(), router = useRouter()
const P = x => (x === undefined || x === '' ? null : x) // parâmetro opcional ausente
const book = computed(() => (['bunpo', 'kanji', 'conj', 'mix'].includes(route.name) ? route.name : 'home')) // home | bunpo | kanji | conj | mix
const cur = computed(() => { // lição (bunpo) ou capítulo (kanji)
  const x = book.value === 'bunpo' ? P(route.params.lesson) : book.value === 'kanji' ? P(route.params.chapter) : null
  return x == null ? null : +x
})
const tab = computed(() => partOf(P(route.params.part))) // parte/seção (0..n) ou 'all'
const view = computed(() => { // home | menu | drill | build | num | cue | kdrill
  if (cur.value == null) return 'home'
  const m = P(route.params.mode)
  return !m ? 'menu' : book.value === 'kanji' ? 'kdrill' : m
})
const kmode = computed(() => (book.value === 'kanji' && P(route.params.mode)) || 'reading')
const conjTab = computed(() => P(route.params.tab) || 'practice') // 活用: practice | form | rules
const open = ref(false) // gaveta do menu (celular)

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

// onde você estava em cada livro (ao trocar de livro, volta para lá): a página da lição/capítulo, sem o treino
const mem = {}
const memKey = b => (b === 'bunpo' ? 'bunpo:' + gbook.value : b)
const pagePath = () => (book.value === 'bunpo' ? bookPath(gbook.value, cur.value, tab.value) : book.value === 'kanji' ? kanjiPath(cur.value, tab.value) : route.fullPath)
watch(() => route.fullPath, () => { mem[memKey(book.value)] = pagePath() }, { immediate: true })

const isMobile = () => window.matchMedia('(max-width: 760px)').matches

const items = computed(() =>
  ['mix', 'home', 'conj'].includes(book.value) ? [] : book.value === 'bunpo'
    ? bookOf(gbook.value).lessons.map((l, i) => ({ key: i + 1, label: `第${i + 1}課`, title: l.title, pt: tc(l.pt), ready: bookOf(gbook.value).ready.includes(i + 1) }))
    : KCHAPTERS.map(c => ({ key: c.n, label: `${c.n}章`, title: c.title, pt: tc(c.pt), ready: c.ready }))
)
const labels = computed(() => {
  if (cur.value == null) return []
  if (book.value === 'bunpo') return ready.value ? bdata.value.grammar[cur.value].map(x => tc(x[0])) : []
  return KCHAPTERS.find(c => c.n === cur.value).sections.map(s => tc(s.t))
})
const topic = computed(() => (tab.value === 'all' ? null : tab.value)) // null = tudo
const heading = computed(() => ({ home: '文法ノート', bunpo: 'わたしの文法ノート', kanji: '漢字 hop! step! jump!', mix: '練習 · ' + t('app.mixName'), conj: '活用 · ' + t('conj.name') })[book.value])
const sub = computed(() => {
  if (book.value === 'home') return t('app.sub.home')
  if (book.value === 'mix') return t('app.sub.mix')
  if (book.value === 'conj') return t('conj.sub')
  if (cur.value == null) return book.value === 'bunpo' ? bookOf(gbook.value).title : '初級 I · WEWORLD'
  const it = items.value.find(i => i.key === cur.value)
  const base = (book.value === 'bunpo' ? bookOf(gbook.value).name + ' · ' : '') + `${it.label} ${it.title}`
  if (view.value === 'menu' || labels.value.length < 2) return base
  return base + (topic.value == null ? t('app.sub.all') : t('app.sub.part', { n: topic.value + 1 }))
})
// texto curto da barra superior (celular): onde você está
const crumb = computed(() => {
  if (book.value === 'home') return t('app.crumb.home')
  if (book.value === 'mix') return t('app.crumb.mix')
  if (book.value === 'conj') return t('conj.crumb')
  const it = items.value.find(i => i.key === cur.value)
  if (it) return `${it.label} ${it.title}`
  return t(book.value === 'bunpo' ? 'app.crumb.bunpo' : 'app.crumb.kanji')
})

// Troca de livro: o menu NÃO fecha (você ainda vai escolher a lição). Só fecha em Início, Conjugação e Treino misto,
// que não têm lista. Voltando a um livro, você retorna à lição em que estava.
const startOf = b => mem[memKey(b)] || { bunpo: bookPath(gbook.value), kanji: kanjiPath(), conj: conjPath(), mix: '/renshu' }[b] || '/'
function setBook(b) {
  if (b !== book.value) router.push(startOf(b))
  if (b === 'home' || b === 'mix' || b === 'conj') open.value = false
}
// vindo dos cartões da página inicial: no celular já abre a lista de lições
function openBook(b) {
  const to = startOf(b)
  router.push(to)
  if (isMobile() && (b === 'bunpo' || b === 'kanji') && to === { bunpo: bookPath(gbook.value), kanji: kanjiPath() }[b]) open.value = true
}
// troca de livro de gramática (A1–A2 ↔ A2–B1): o menu continua aberto, para escolher a lição
function setGbook(id) {
  if (id !== gbook.value) router.push(mem['bunpo:' + id] || bookPath(id))
}
function select(n) {
  router.push(book.value === 'bunpo' ? bookPath(gbook.value, n) : kanjiPath(n))
  open.value = false
}
// parte/seção da lição ou capítulo (abas e navegação lateral)
const setTab = n => router.push(book.value === 'bunpo' ? bookPath(gbook.value, cur.value, n) : kanjiPath(cur.value, n))
// abre um treino (v: drill | build | num | cue | kdrill; mode: o treino de kanji)
const go = (v, mode) => router.push(book.value === 'bunpo' ? bookPath(gbook.value, cur.value, tab.value, v) : kanjiPath(cur.value, tab.value, mode))
// "voltar à lição" de dentro de um treino: se você veio da lição, é o mesmo que o voltar do navegador
// (assim o histórico não acumula idas e vindas); se abriu o treino por um link, vai para a lição
function back() {
  const to = pagePath()
  if (window.history.state && window.history.state.back === to) router.back()
  else router.replace(to)
}
const setConj = m => router.push(conjPath(m))

// gaveta: trava a rolagem do fundo e fecha com Esc
watch(open, v => { document.body.style.overflow = v && isMobile() ? 'hidden' : '' })
const onKey = e => { if (e.key === 'Escape') open.value = false }
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <header class="topbar">
    <button class="tbtn" :aria-label="t('app.openMenu')" :aria-expanded="open" @click="open = !open">☰</button>
    <span class="tt">{{ crumb }}</span>
  </header>
  <div class="scrim" :class="{ show: open }" @click="open = false"></div>
  <SideMenu :open="open" :current="cur" :book="book" :items="items" :books="BOOKS" :gbook="gbook" @select="select" @book="setBook" @gbook="setGbook" @close="open = false" />
  <div class="wrap">
    <div class="topics-col">
      <TopicNav v-if="view === 'menu' && labels.length > 1 && book !== 'home' && book !== 'mix' && book !== 'conj'" :tab="tab" :labels="labels" :title="t(book === 'bunpo' ? 'app.parts' : 'app.sections')" @update:tab="setTab" />
    </div>
    <main>
      <h1>{{ heading }}</h1>
      <p class="sub">{{ sub }}</p>
      <!-- os treinos geram as questões já no idioma escolhido: ao trocar de idioma, recomeçam (:key) -->
      <HomePage v-if="book === 'home'" @open="openBook" />
      <PracticeMix v-else-if="book === 'mix'" :key="'mix-' + locale" />
      <template v-else-if="book === 'conj'">
        <div class="modes" role="tablist" :aria-label="t('conj.name')">
          <button v-for="m in ['practice', 'form', 'rules']" :key="m" type="button" role="tab" :aria-selected="conjTab === m" :class="{ on: conjTab === m }" @click="setConj(m)">{{ t('rules.tab.' + m) }}</button>
        </div>
        <!-- v-show: trocar para as regras no meio do treino não perde a sessão -->
        <ConjPractice v-show="conjTab === 'practice'" :key="'conj-' + locale" />
        <FormDrill v-show="conjTab === 'form'" :key="'form-' + locale" />
        <ConjRules v-if="conjTab === 'rules'" />
      </template>
      <p v-else-if="view === 'home'">{{ t(book !== 'bunpo' ? 'app.chooseChapter' : items.length ? 'app.chooseLesson' : 'app.bookSoon') }}</p>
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
</template>
