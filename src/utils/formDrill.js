// 活用 · conjugação por tabela: um grupo e uma forma por sessão, como a tabela da aula.
// Cada forma sai de uma de 4 tabelas (a "base") + o final da forma:
//   i   (som い)  辞書形 → ます, ません, ました, ませんでした, たいです, ましょう
//   u   (som う)  ます形 → 辞書形
//   te  (て/た)   ます形 → て, た, たら
//   nai (som あ)  ます形 → ない, なかった
import { CV, VFORMS, VGROUPS } from './conjDrill'
import { FORM_VERBS } from '../data/formVerbs'
import { masu, IROW, ARow } from './conjugation'

const uniq = list => { const s = new Set(); return list.filter(w => !s.has(w[0]) && s.add(w[0])) }
export const FV = uniq([...CV, ...FORM_VERBS])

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

const ENDS = ['う', 'つ', 'る', 'む', 'ぶ', 'ぬ', 'く', 'ぐ', 'す']
// て/た: as terminações que conjugam igual ficam na mesma célula, como na lousa
const TE_CELLS = [['tt', 'い・ち・り', 'うつる', 'って'], ['ki', 'き', 'く', 'いて'], ['nd', 'み・び・に', 'むぶぬ', 'んで'], ['gi', 'ぎ', 'ぐ', 'いで'], ['sh', 'し', 'す', 'して']]

// células da tabela de uma forma para um grupo: { id, from, to }
export function cellsOf(f, g) {
  const b = baseOf(f)
  if (g === 'u') {
    if (b === 'te') return [...TE_CELLS.map(([id, from, , to]) => ({ id, from: `(${from})ます`, to: end(to, f) })), { id: 'iku', from: '※いきます', to: end('いって', f) }]
    return ENDS.map(e => ({
      id: e,
      from: b === 'i' ? '〜' + e : `〜${IROW[e]}ます`,
      to: '〜' + (b === 'i' ? end(IROW[e], f) : b === 'u' ? e : end(ARow[e] + 'ない', f)),
    }))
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
  const e = k.slice(-1)
  if (baseOf(f) !== 'te') return e
  if (k.endsWith('行く')) return 'iku'
  return TE_CELLS.find(c => c[2].includes(e))[0]
}
// quantos verbos há em cada célula
export const countRows = (f, g) => FV.filter(v => v[2] === g).reduce((m, v) => { const id = rowOf(f, v); m[id] = (m[id] || 0) + 1; return m }, {})

export function makeQ(f, v) {
  const [k, r, g, pt] = v
  const fn = VFORMS[f][1]
  const show = srcOf(f) === '辞書形' ? [k, r] : [masu(k, g), masu(r, g)]
  return { f, g, row: rowOf(f, v), k: show[0], r: show[1], pt, ans: [...new Set([fn(k, g), fn(r, g)])] }
}

// sessão: sorteia a célula (peso √nº de verbos: as células pequenas aparecem mais do que
// apareceriam sorteando o verbo, sem repetir demais o mesmo verbo) e depois um verbo dela
export function buildSet(f, g, cells, n) {
  const by = {}
  FV.filter(v => v[2] === g).forEach(v => { const id = rowOf(f, v); if (g !== 'u' || cells.includes(id)) (by[id] ||= []).push(v) })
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
    if (v[0] === last && guard < n * 10) continue // evita o mesmo verbo duas vezes seguidas
    last = v[0]
    out.push(makeQ(f, v))
  }
  return out
}
