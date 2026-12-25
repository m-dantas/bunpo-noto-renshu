// O que o treino de gramática de uma lição usa, a partir da configuração do livro (conf e gen).
// Nenhum número de lição aqui: o que muda de lição para lição está no drillConfig.js de cada livro.
import { makeQuestion } from './questions'

const pick = a => a[Math.floor(Math.random() * a.length)]
const GROUPS = ['u', 'ru', 'irr']

// geradores com opções que a pessoa marca (grupos de verbos, formas, tipos de adjetivo)
// forms: formas marcáveis; legends: chaves grammar.* dos títulos; drill/mix: opções iniciais;
// verb/formsOn/adj: se cada grupo de opções aparece, conforme o tipo da parte (only)
export const GEN_UI = {
  teLink: {
    forms: [['pol', 'ています'], ['neg', 'ていません'], ['plain', 'ている']],
    legends: ['verbs8', 'forms8'],
    drill: () => ({ groups: [...GROUPS], forms: ['pol'], adj: ['i', 'na', 'n'] }),
    mix: () => ({ groups: [...GROUPS], forms: ['pol', 'neg', 'plain'], adj: ['i', 'na', 'n'] }),
    verb: only => only !== 'a',
    formsOn: () => true,
    adj: only => only !== 'v',
  },
  dictTe: {
    forms: [['dict', '辞書形'], ['koto', 'ことができます'], ['te', 'て形']],
    legends: ['verbs9', 'forms9'],
    drill: only => ({ groups: [...GROUPS], forms: only ? [only] : ['dict', 'koto'] }),
    mix: kind => ({ groups: [...GROUPS], forms: [kind] }),
    verb: () => true,
    formsOn: only => !only,
    adj: () => false,
  },
}

export const genOf = (data, L) => (data.gen && data.gen[L]) || 'basic'
// tipos de conjugação de cada parte, em sequência (um tipo que aparece em duas partes conta duas vezes:
// o treino misto sorteia nesta lista, então ele sai mais)
export const kindsOf = (data, L) => (data.conf[L] || []).flatMap(c => (c.conj ? [].concat(c.conj) : []))
export const lessonHasConj = (data, L) => kindsOf(data, L).length > 0

// topic: parte (0 a 2) ou null (a lição inteira)
export function drillSetup(data, L, topic) {
  const gen = genOf(data, L), ui = GEN_UI[gen]
  const conf = topic == null ? { conj: true, blank: 1 } : data.conf[L][topic]
  const only = typeof conf.conj === 'string' || Array.isArray(conf.conj) ? conf.conj : null // texto ou lista de tipos
  const hasConj = !!conf.conj && lessonHasConj(data, L) // lição sem conj: só lacunas
  const showVerb = !!ui && hasConj && ui.verb(only)
  return {
    gen, kinds: [...new Set(kindsOf(data, L))], only, hasConj, // a lição inteira: cada tipo com o mesmo peso
    showVerb,
    showForms: showVerb && ui.formsOn(only),
    showAdj: !!ui && hasConj && ui.adj(only),
    opts: ui ? ui.drill(only) : {},
    forms: ui ? ui.forms : null,
    legends: ui ? ui.legends : null,
  }
}

// chave lesson.* da descrição do botão "Treinar a gramática"
export function drillDescKey(data, L, topic) {
  const conj = lessonHasConj(data, L)
  if (topic == null) return conj ? 'drillAllConj' : 'drillAllBlank'
  return data.conf[L][topic].conj && conj ? 'drillPartConj' : 'drillPartBlank'
}

// uma questão de conjugação da lição para o treino misto (null se a lição não tem conjugação)
export function mixQuestion(data, L) {
  const kinds = kindsOf(data, L)
  if (!kinds.length) return null
  const kind = pick(kinds), gen = genOf(data, L), ui = GEN_UI[gen]
  return makeQuestion(gen, kinds, ui ? ui.mix(kind) : {}, kind)
}
