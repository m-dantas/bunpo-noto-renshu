// 活用 · conjugação por tabela: um grupo e uma forma por sessão, como a tabela da aula.
// Cada forma sai de uma de 4 tabelas (a "base") + o final da forma:
//   i   (som い)  辞書形 → ます, ません, ました, ませんでした, たいです, ましょう
//   u   (som う)  ます形 → 辞書形
//   te  (て/た)   ます形 → て, た, たら
//   nai (som あ)  ます形 → ない, なかった
import { CV, CA, VFORMS, VGROUPS, AFORMS, AGROUPS } from './conjDrill'
import { FORM_VERBS, FORM_ADJ } from '../data/formVerbs'
import { masu, IROW, ARow } from './conjugation'

const uniq = list => { const s = new Set(); return list.filter(w => !s.has(w[0]) && s.add(w[0])) }
export const FV = uniq([...CV, ...FORM_VERBS])
export const FA = uniq([...CA, ...FORM_ADJ])

export const FKEYS = { polite: VGROUPS.polite, plain: VGROUPS.plain }
const BASE = { stem: 'i', dict: 'u', te: 'te', ta: 'te', nai: 'nai' }
export const baseOf = f => BASE[VFORMS[f][2]]
// de onde a questão parte: as formas polidas partem do 辞書形 (da forma ます, seria só trocar o final)
export const srcOf = f => (baseOf(f) === 'i' ? '辞書形' : 'ます形')

const suf = f => VFORMS[f][0].replace(/^V/, '') // ます, ません, …, たいです
const teEnd = (s, f) => (f === 'te' ? s : s.replace(/て$/, 'た').replace(/で$/, 'だ') + (f === 'tara' ? 'ら' : ''))
const naiEnd = (s, f) => (f === 'nakatta' ? s.replace(/ない$/, 'なかった') : s)
// aplica o final da forma ao fim "base" de uma célula
function end(s, f) {
  const b = baseOf(f)
  return b === 'te' ? teEnd(s, f) : b === 'nai' ? naiEnd(s, f) : b === 'i' ? s + suf(f) : s
}

// grupo I: as mesmas 5 células em todas as formas, como na lousa (as terminações que conjugam
// igual ficam juntas): (い・ち・り) (き) / (み・び・に) (ぎ) / (し) (※いきます, só em て/た)
const CELLS_U = [['tt', 'うつる'], ['ki', 'く'], ['nd', 'むぶぬ'], ['gi', 'ぐ'], ['sh', 'す']]
const TE_TO = { tt: 'って', ki: 'いて', nd: 'んで', gi: 'いで', sh: 'して' }
export const CELL_IDS = [...CELLS_U.map(c => c[0]), 'iku']
const dot = (ends, m) => '(' + [...ends].map(e => (m ? m[e] : e)).join('・') + ')'

// células da tabela de uma forma para um grupo: { id, from, to }
export function cellsOf(f, g) {
  const b = baseOf(f)
  if (g === 'u') {
    const cs = CELLS_U.map(([id, ends]) => ({
      id,
      from: b === 'i' ? dot(ends) : dot(ends, IROW) + 'ます',
      to: { te: end(TE_TO[id], f), i: dot(ends, IROW) + suf(f), u: dot(ends), nai: dot(ends, ARow) + naiEnd('ない', f) }[b],
    }))
    return b === 'te' ? [...cs, { id: 'iku', from: '※いきます', to: end('いって', f) }] : cs
  }
  if (g === 'ru') {
    const to = { i: end('', f), u: 'る', te: end('て', f), nai: end('ない', f) }[b]
    return [{ id: 'ru', from: b === 'i' ? '〜る' : '〜ます', to: '〜' + to }]
  }
  // irregulares: する (e 〜する) e 来る
  const T = {
    i: [['する', 'し' + suf(f)], ['来る (くる)', 'き' + suf(f)]],
    u: [['します', 'する'], ['来ます (きます)', 'くる']],
    te: [['します', end('して', f)], ['来ます (きます)', end('きて', f)]],
    nai: [['します', end('しない', f)], ['来ます (きます)', end('こない', f)]],
  }[b]
  return [{ id: 'suru', from: T[0][0], to: T[0][1] }, { id: 'kuru', from: T[1][0], to: T[1][1] }]
}

// em que célula o verbo cai
export function rowOf(f, [k, , g]) {
  if (g === 'ru') return 'ru'
  if (g === 'irr') return k === '来る' ? 'kuru' : 'suru'
  if (baseOf(f) === 'te' && k.endsWith('行く')) return 'iku'
  return CELLS_U.find(c => c[1].includes(k.slice(-1)))[0]
}
// quantos verbos há em cada célula
export const countRows = (f, g) => FV.filter(v => v[2] === g).reduce((m, v) => { const id = rowOf(f, v); m[id] = (m[id] || 0) + 1; return m }, {})

export function makeQ(f, v) {
  const [k, r, g, pt] = v
  const fn = VFORMS[f][1]
  const show = srcOf(f) === '辞書形' ? [k, r] : [masu(k, g), masu(r, g)]
  const ans = [...new Set([fn(k, g), fn(r, g)])]
  return { f, g, row: rowOf(f, v), sound: g === 'u' ? k.slice(-1) : null, k: show[0], r: show[1], pt, ans, main: ans[0], kana: ans[1] || null, alt: [] }
}

// modo rápido fora de て/た: a célula junta vários sons (い・ち・り), então os botões são o som
// que entra no lugar, um por terminação: 〜□ませんでした → い ち り み び に き ぎ し
const SOUNDS = 'うつるむぶぬくぐす'
export const soundMode = f => baseOf(f) !== 'te'
export function soundChoices(f) {
  const b = baseOf(f)
  return [...SOUNDS].map(e => ({ id: e, to: b === 'i' ? IROW[e] : b === 'u' ? e : ARow[e] }))
}
export function patternOf(f) {
  const b = baseOf(f)
  return '〜□' + (b === 'i' ? suf(f) : b === 'nai' ? naiEnd('ない', f) : '')
}

// sessão: sorteia a célula (peso √nº de palavras: as células pequenas aparecem mais do que
// apareceriam sorteando a palavra, sem repetir demais a mesma) e depois uma palavra dela
function sample(by, n, mk) {
  const ids = Object.keys(by)
  if (!ids.length) return []
  const w = ids.map(id => Math.sqrt(by[id].length)), total = w.reduce((a, b) => a + b, 0)
  const bags = {}
  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1])
  const out = []
  let last = null
  for (let guard = 0; out.length < n && guard < n * 20; guard++) {
    let x = Math.random() * total, i = 0
    while (x > w[i] && i < ids.length - 1) x -= w[i++]
    const id = ids[i]
    if (!bags[id] || !bags[id].length) bags[id] = shuffle(by[id])
    const v = bags[id].pop()
    if (v[0] === last && guard < n * 10) continue // evita a mesma palavra duas vezes seguidas
    last = v[0]
    out.push(mk(v))
  }
  return out
}
export function buildSet(f, g, cells, n) {
  const by = {}
  FV.filter(v => v[2] === g).forEach(v => { const id = rowOf(f, v); if (g !== 'u' || cells.includes(id)) (by[id] ||= []).push(v) })
  return sample(by, n, v => makeQ(f, v))
}

// ===================== adjetivos =====================
// tipo = 'i' | 'na'; formas = AFORMS (neg, past, pastneg, pnai, pta, pnakatta, te, naru)
export const AKEYS = AGROUPS
export const alabelOf = (f, ty) => AFORMS[f][ty === 'i' ? 0 : 2]
const asufs = (f, ty) => AFORMS[f][ty === 'i' ? 1 : 3] // o 1º é o principal; os outros também valem
// な-adjetivos que terminam em い: parecem い-adjetivos (きれい → きれいじゃない, nunca きれくない)
const naTrap = ([, r]) => r.endsWith('い')
// いい e compostos dele (かっこいい) viram よ〜; かわいい não é composto de いい: かわいくない
const isIi = r => r === 'いい' || r === 'かっこいい'
export const NA_TRAPS = () => FA.filter(a => a[2] === 'na' && naTrap(a))

export function acellsOf(f, ty) {
  const [s0, ...rest] = asufs(f, ty)
  if (ty === 'i') {
    return [
      { id: 'i', from: '〜い', to: '〜' + s0, alt: rest.map(s => '〜' + s) },
      { id: 'ii', from: '※(〜)いい', to: '(〜)よ' + s0, alt: rest.map(s => '(〜)よ' + s) },
    ]
  }
  return [
    { id: 'na', from: '〜', to: '〜' + s0, alt: rest.map(s => '〜' + s) },
    { id: 'trap', from: '※' + NA_TRAPS().map(a => a[1]).join('・'), to: '〜' + s0, alt: [] },
  ]
}
export const arowOf = a => (a[2] === 'i' ? (isIi(a[1]) ? 'ii' : 'i') : naTrap(a) ? 'trap' : 'na')
export const acountRows = ty => FA.filter(a => a[2] === ty).reduce((m, a) => { const id = arowOf(a); m[id] = (m[id] || 0) + 1; return m }, {})

export function makeAQ(f, a) {
  const [k, r, ty, pt] = a
  const ii = isIi(r)
  const root = x => (ty === 'i' ? (ii ? x.slice(0, -2) + 'よ' : x.slice(0, -1)) : x)
  const ss = asufs(f, ty)
  const main = root(k) + ss[0], kana = root(r) + ss[0]
  const ans = [...new Set(ss.flatMap(s => [root(k) + s, root(r) + s]))]
  return { f, g: ty, row: arowOf(a), k, r, pt, ans, main, kana: kana !== main ? kana : null, alt: ss.slice(1).map(s => root(k) + s) }
}
export function buildSetA(f, ty, n) {
  const by = {}
  FA.filter(a => a[2] === ty).forEach(a => (by[arowOf(a)] ||= []).push(a))
  return sample(by, n, a => makeAQ(f, a))
}
