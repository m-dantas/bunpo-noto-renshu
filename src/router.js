// Rotas do app (vue-router, modo hash: /#/a1-a2/8, funciona em qualquer hospedagem e não mexe no PWA).
// Não há <RouterView>: o App.vue lê a rota atual e mostra a tela certa. A URL é o "onde você está":
// o botão voltar do celular volta de tela, recarregar continua no mesmo lugar e dá para guardar o link.
//   /                                   início
//   /a1-a2  /a2-b1                      lista de lições do livro
//   /a1-a2/8   /a1-a2/8/p2   /…/all     lição (parte 1, parte 2, tudo)
//   /a1-a2/8/p2/drill                   treino da parte (drill | build | cue | num)
//   /kanji/3   /kanji/3/s2   /kanji/3/s2/reading      capítulo de kanji, seção e treino
//   /katsuyo   /katsuyo/form   /katsuyo/rules         活用 (treino, por tabela, regras)
//   /renshu                             treino misto
//   /shadowing   /shadowing/1/3         シャドーイング (área com login): lista e section 3 da unit 1
//   /shadowing/progress                 meu progresso no shadowing
import { createRouter, createWebHashHistory } from 'vue-router'
import { BOOKS, bookBySlug, bookOf } from './books'
import { KCHAPTERS } from './data/kanji'

export const MODES = ['drill', 'build', 'cue', 'num'] // treinos de uma lição
export const KMODES = ['reading', 'word', 'kmean', 'mkanji'] // treinos de kanji
export const CONJ_TABS = ['practice', 'form', 'rules']

const Empty = { render: () => null } // as rotas só guardam o estado; quem desenha é o App.vue
const SLUGS = BOOKS.map(b => b.slug).join('|')

// parte/seção na URL: tab 0 → (nada), 1 → p2, 'all' → all (prefixo p nas lições, s nos capítulos de kanji)
export const partSeg = (tab, pre) => (tab === 0 || tab == null ? '' : '/' + (tab === 'all' ? 'all' : pre + (tab + 1)))
export const partOf = s => (!s ? 0 : s === 'all' ? 'all' : +s.slice(1) - 1)

export const bookPath = (id, lesson = null, tab = 0, mode = null) =>
  '/' + bookOf(id).slug + (lesson == null ? '' : '/' + lesson + partSeg(tab, 'p') + (mode ? '/' + mode : ''))
export const kanjiPath = (ch = null, tab = 0, mode = null) =>
  '/kanji' + (ch == null ? '' : '/' + ch + partSeg(tab, 's') + (mode ? '/' + mode : ''))
export const shadowPath = (unit = null, section = null) => '/shadowing' + (unit == null ? '' : `/${unit}/${section}`)
export const PROGRESS_PATH = '/shadowing/progress'
export const conjPath = tab => '/katsuyo' + (tab && tab !== 'practice' ? '/' + tab : '')

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: Empty },
    { path: `/:book(${SLUGS})/:lesson(\\d+)?/:part(p[1-9]|all)?/:mode(${MODES.join('|')})?`, name: 'bunpo', component: Empty },
    { path: `/kanji/:chapter(\\d+)?/:part(s[1-9]|all)?/:mode(${KMODES.join('|')})?`, name: 'kanji', component: Empty },
    { path: `/katsuyo/:tab(${CONJ_TABS.slice(1).join('|')})?`, name: 'conj', component: Empty },
    { path: '/renshu', name: 'mix', component: Empty },
    { path: '/shadowing/progress', name: 'shadowProg', component: Empty },
    { path: '/shadowing/:unit(\\d+)?/:section(\\d+)?', name: 'shadow', component: Empty },
    { path: '/:rest(.*)*', redirect: '/' }, // endereço desconhecido: início
  ],
  // voltar/avançar restaura a rolagem; trocar de aba no 活用 não rola; o resto começa no topo
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.name === 'conj' && from.name === 'conj') return false
    return { top: 0 }
  },
})

// Endereço que não existe no app (lição ainda não pronta, parte ou seção a mais…): vai para a lista do livro
router.beforeEach(to => {
  const { lesson, chapter, part, mode } = to.params
  if (to.name === 'bunpo') {
    const b = bookBySlug(to.params.book)
    if (!lesson) return part || mode ? bookPath(b.id) : true
    if (!b.ready.includes(+lesson)) return bookPath(b.id)
    if (part && part !== 'all' && partOf(part) >= b.parts) return bookPath(b.id, +lesson)
  }
  if (to.name === 'shadow' && to.params.unit && !to.params.section) return shadowPath() // unit sem section
  if (to.name === 'kanji') {
    if (!chapter) return part || mode ? kanjiPath() : true
    const c = KCHAPTERS.find(x => x.n === +chapter)
    if (!c || !c.ready) return kanjiPath()
    if (part && part !== 'all' && partOf(part) >= c.sections.length) return kanjiPath(c.n)
  }
  return true
})
