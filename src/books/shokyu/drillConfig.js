// O que cada parte treina em "Treinar a gramática" (3 partes por lição, como no caderno)
// conj: tipo de conjugação (texto) ou lista de tipos; blank: completar a lacuna (blanks.js)
// Uma lição sem nenhum conj só tem lacunas. Os tipos dependem do gerador da lição (GEN, abaixo):
//   teLink: 'v' (verbo em ています) | 'a' (adjetivo em くて/で)
//   dictTe: 'dict' | 'koto' | 'te'
//   basic (o padrão): 'masu' 'i' 'na' 'past' 'apast' 'tai' 'invite' 'te' 'kata' 'teiru'
//     'tekuru' 'perm' 'naru' 'tari' 'plain' 'houga' 'kara' 'mae' 'koto' 'must' 'nakute' 'souda' 'cond'
// Os geradores estão em src/utils/questions.js; as opções que cada um mostra, em src/utils/drillSetup.js.
export const GEN = { 8: 'teLink', 9: 'dictTe' }

export const CONF = {
  1: [{ blank: 1 }, { blank: 1 }, { blank: 1 }],
  2: [{ blank: 1 }, { blank: 1 }, { blank: 1 }],
  3: [{ blank: 1 }, { conj: 'masu', blank: 1 }, { blank: 1 }],
  4: [{ blank: 1 }, { conj: ['i', 'na'], blank: 1 }, { conj: 'i', blank: 1 }],
  5: [{ conj: 'past', blank: 1 }, { conj: 'apast', blank: 1 }, { conj: 'tai', blank: 1 }],
  6: [{ conj: 'invite', blank: 1 }, { blank: 1 }, { blank: 1 }],
  7: [{ blank: 1 }, { conj: ['te', 'kata'], blank: 1 }, { conj: 'teiru', blank: 1 }],
  8: [{ conj: 'v', blank: 1 }, { conj: 'a', blank: 1 }, { blank: 1 }],
  9: [{ conj: 'dict', blank: 1 }, { conj: 'koto', blank: 1 }, { conj: 'te', blank: 1 }],
  10: [{ conj: 'tekuru', blank: 1 }, { conj: 'perm', blank: 1 }, { conj: 'naru', blank: 1 }],
  11: [{ conj: 'tari', blank: 1 }, { blank: 1 }, { conj: 'plain', blank: 1 }],
  12: [{ blank: 1 }, { conj: 'houga', blank: 1 }, { conj: ['kara', 'mae'], blank: 1 }],
  13: [{ conj: 'koto', blank: 1 }, { blank: 1 }, { blank: 1 }],
  14: [{ blank: 1 }, { conj: ['must', 'nakute'], blank: 1 }, { blank: 1 }],
  15: [{ conj: 'souda', blank: 1 }, { conj: 'cond', blank: 1 }, { blank: 1 }],
}
