// Livros de gramática. Cada um fica em src/books/<id>/, com os mesmos arquivos:
//   lessons.js   títulos das lições e quais estão prontas (carregado sempre: monta o menu)
//   index.js     o conteúdo (gramática, treinos, frases…), carregado só quando o livro é aberto
// As traduções do conteúdo ficam em src/i18n/content/<idioma>/<id>/.
import { ref, watch } from 'vue'
import { LESSONS as L1, READY as R1 } from './shokyu/lessons'
import { LESSONS as L2, READY as R2 } from './shochukyu/lessons'

export const BOOKS = [
  // parts: partes por lição (as do livro: 3 no 初級, as 2 スモールトピック no 初中級)
  // name: rótulo curto do seletor (o nível, mais fácil de reconhecer que o nome do livro); slug: o livro na URL
  // review: página de revisão do livro (estática, em public/revisao/<slug>/) e as lições que ela cobre.
  // href: a partir da raiz do app e com o index.html explícito (o servidor de desenvolvimento não entrega
  // a página de uma pasta: devolveria o próprio app)
  { id: 'shokyu', slug: 'a1-a2', name: 'A1–A2', title: 'できる日本語 初級 · A1–A2', lessons: L1, ready: R1, parts: 3, review: { href: 'revisao/a1-a2/index.html', lessons: '4–13' }, load: () => import('./shokyu/index.js') },
  { id: 'shochukyu', slug: 'a2-b1', name: 'A2–B1', title: 'できる日本語 初中級 · A2–B1', lessons: L2, ready: R2, parts: 2, load: () => import('./shochukyu/index.js') },
]
export const bookOf = id => BOOKS.find(b => b.id === id) || BOOKS[0]
export const bookBySlug = slug => BOOKS.find(b => b.slug === slug)

// livro que a pessoa está estudando: compartilhado entre o menu 文法 e o treino misto, e salvo no
// aparelho para abrir sempre nele
const KEY = 'gbook'
const saved = () => { try { return localStorage.getItem(KEY) } catch (e) { return null } }
export const currentBook = ref(bookOf(saved()).id)
watch(currentBook, id => { try { localStorage.setItem(KEY, id) } catch (e) { /* sem storage */ } })

// conteúdo do livro: { id, grammar, conf, gen, blanks, sentences, cues, nums }, todos por número da lição
const cache = {}
export function loadBook(id) {
  const b = bookOf(id)
  cache[b.id] ||= b.load().then(m => ({ id: b.id, ...m.default })).catch(e => { delete cache[b.id]; throw e })
  return cache[b.id]
}
