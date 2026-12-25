// vocabulário dos treinos: por enquanto, o do livro 初級
import { VERBS, ADJ, VERBS9, VERBSB, ADJB } from '../books/shokyu/drill'
import { te, TE, SUF, FORM, ruleV, IROW, masu, nai, ta, ARow, ERow, ORow, pot, vol, ba, pass, caus, cpass, imp, stem } from './conjugation'
import { t } from '../i18n'

const pick = a => a[Math.floor(Math.random() * a.length)]

// gen: gerador da lição (GEN no drillConfig do livro; 'basic' se não tiver); kinds: todos os tipos que a
// lição treina (usados quando only é null); o: opções marcadas pela pessoa; only: tipo(s) da parte escolhida
const GENS = { teLink: (kinds, o, only) => makeTeLink(o, only), dictTe: (kinds, o) => makeDictTe(o) }
export const makeQuestion = (gen, kinds, o, only) => (GENS[gen] ? GENS[gen](kinds, o, only) : makeBasic(kinds, only))

// ています / ていません / ている e adjetivos em くて / で (ex.: lição 8 do 初級)
function makeTeLink({ groups, forms, adj }, only) {
  const pool = []
  if (only !== 'a' && groups.length && forms.length) pool.push('v')
  if (only !== 'v' && adj.length) pool.push('a')
  if (!pool.length) return null
  if (pick(pool) === 'v') {
    const [k, r, g, pt] = pick(VERBS.filter(v => groups.includes(v[2])))
    const f = pick(forms)
    return { k, r, pt, tag: [FORM[f], t('gen.' + f)],
      ans: [te(k, g) + SUF[f], te(r, g) + SUF[f]], rule: ruleV(k, g, f) }
  }
  const [k, r, ty, pt] = pick(ADJ.filter(a => adj.includes(a[2])))
  const fn = x => (ty === 'i' ? x.slice(0, -1) + 'くて' : x + 'で')
  return { k, r, pt, tag: [{ i: 'イA → くて', na: 'ナA → で', n: 'N → で' }[ty], t('gen.link')],
    ans: [fn(k), fn(r)],
    rule: t('gen.adjRule.' + ty) }
}

// forma do dicionário, ことができます e て、〜 (ex.: lição 9 do 初級)
function makeDictTe({ groups, forms }) {
  const ws = VERBS9.filter(v => groups.includes(v[2]))
  if (!ws.length || !forms.length) return null
  const [k, r, g, pt] = pick(ws)
  const f = pick(forms), e = k.slice(-1)
  const out = x => (f === 'dict' ? x : f === 'koto' ? x + 'ことができます' : te(x, g))
  const tag = { dict: ['辞書形', t('gen.dict')], koto: ['Vることができます', t('gen.koto')], te: ['Vて、〜', t('gen.teForm')] }[f]
  const dr = g === 'u' ? t('gen.uDict', { i: IROW[e], e }) : t(g === 'ru' ? 'gen.ruDict' : 'gen.irrDict')
  const tr = g === 'u' ? t('gen.uTe', { e, te: TE[e] }) : t(g === 'ru' ? 'gen.ruTe' : 'gen.irrTe9')
  return { k: masu(k, g), r: masu(r, g), pt, tag, ans: [out(k), out(r)],
    rule: f === 'dict' ? dr : f === 'koto' ? t('gen.kotoRule', { r: dr }) : tr }
}

// regra da forma て (gerador básico)
const teR = (k, g, e) => g === 'u' ? (k.endsWith('行く') ? t('gen.ikuEx') : t('gen.uTe', { e, te: TE[e] })) : t(g === 'ru' ? 'gen.ruTe' : 'gen.irrTe')

// ---------- gerador básico (um tipo por questão) ----------
function makeBasic(kinds, only) {
  const kind = Array.isArray(only) ? pick(only) : only || pick(kinds)
  if (KIND_FORMS[kind]) return makeVerbF(kind)
  return ['masu', 'past', 'tai', 'invite', 'te', 'teiru', 'kata'].includes(kind) ? makeVerb(kind) : makeAdj(kind)
}

// verbo no dicionário → Vます, Vません, Vました, Vませんでした, Vたいです, Vませんか, Vましょう,
// Vてください, Vています, Vかた
function makeVerb(kind) {
  const FORMS = { masu: ['masu', 'masen'], past: ['mashita', 'masendeshita'], tai: ['tai'], invite: ['masenka', 'mashou'],
    te: ['te'], teiru: ['teiru'], kata: ['kata'] }
  const f = pick(FORMS[kind])
  const [k, r, g, pt] = pick(kind === 'kata' ? VERBSB.filter(v => v[2] !== 'irr') : VERBSB)
  const e = k.slice(-1)
  const SUF = { masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした', tai: 'たいです',
    masenka: 'ませんか', mashou: 'ましょう', te: 'ください', teiru: 'います', kata: '方' }
  const TAG = { masu: 'Vます', masen: 'Vません', mashita: 'Vました', masendeshita: 'Vませんでした', tai: 'Vたいです', masenka: 'Vませんか',
    mashou: 'Vましょう', te: 'Vてください', teiru: 'Vています', kata: 'Vかた' }
  const stem = x => masu(x, g).slice(0, -2)
  const useTe = f === 'te' || f === 'teiru'
  const mk = x => (useTe ? te(x, g) + SUF[f] : stem(x) + SUF[f])
  const teRule = teR(k, g, e)
  const base = g === 'u' ? t('gen.uStem', { e, i: IROW[e] }) : t(g === 'ru' ? 'gen.ruStem' : 'gen.irrStem')
  const ans = f === 'kata' ? [stem(k) + '方', stem(r) + 'かた', stem(k) + 'かた'] : [mk(k), mk(r)]
  const rule = useTe ? `${teRule} + ${SUF[f]}` : f === 'kata' ? t('gen.kataRule') : `${base} + ${SUF[f]}`
  return { k, r, pt, tag: [TAG[f], t('gen.tag.' + f)], ans, rule }
}

// adjetivo → negativo (lição 4) ou passado / passado negativo (lição 5)
function makeAdj(kind) {
  if (kind === 'suru') { // イA → くします / ナA → にします
    const ty = pick(['i', 'na'])
    const [k, r, , pt] = pick(ADJB.filter(a => a[2] === ty))
    const mk = x => (ty === 'i' ? (x === 'いい' ? 'よ' : x.slice(0, -1)) + 'く' : x + 'に') + 'します'
    return { k, r, pt, tag: [ty === 'i' ? '〜くします' : '〜にします', t(ty === 'i' ? 'gen.iMake' : 'gen.naMake')], ans: [mk(k), mk(r)],
      rule: t(ty === 'i' ? 'gen.iMakeRule' : 'gen.naMakeRule') + (k === 'いい' ? ' (いい → よ〜)' : '') }
  }
  if (kind === 'naru') { // lição 10: イA → くなります / ナA → になります
    const ty = pick(['i', 'na'])
    const [k, r, , pt] = pick(ADJB.filter(a => a[2] === ty))
    if (ty === 'i') {
      const mk = x => (x === 'いい' ? 'よ' : x.slice(0, -1)) + 'くなります'
      return { k, r, pt, tag: ['〜くなります', t('gen.iBecome')], ans: [mk(k), mk(r)], rule: t('gen.iBecomeRule') + (k === 'いい' ? ' (いい → よ〜)' : '') }
    }
    return { k, r, pt, tag: ['〜になります', t('gen.naBecome')], ans: [k + 'になります', r + 'になります'], rule: t('gen.naBecomeRule') }
  }
  const ty = kind === 'i' ? 'i' : kind === 'na' ? 'na' : pick(['i', 'na'])
  const [k, r, , pt] = pick(ADJB.filter(a => a[2] === ty))
  const f = kind === 'apast' ? pick(['past', 'pastneg']) : 'neg'
  const adj = ty === 'i' ? 'い' : 'な'
  const label = t({ neg: 'gen.adjNeg', past: 'gen.adjPast', pastneg: 'gen.adjPastNeg' }[f])
  if (ty === 'i') {
    const SUF = { neg: 'くないです', past: 'かったです', pastneg: 'くなかったです' }[f]
    const mk = x => (x === 'いい' ? 'よ' : x.slice(0, -1)) + SUF
    return { k, r, pt, tag: ['〜' + SUF, t('gen.adjTag', { adj, label })], ans: [mk(k), mk(r)],
      rule: t('gen.iRule', { suf: SUF }) + (k === 'いい' ? ' (いい → よ〜)' : '') }
  }
  const SUF = { neg: ['じゃないです', 'ではありません'], past: ['でした'], pastneg: ['じゃありませんでした', 'ではありませんでした'] }[f]
  return { k, r, pt, tag: ['〜' + SUF[0], t('gen.adjTag', { adj, label })], ans: [k + SUF[0], r + SUF[0], ...SUF.slice(1).flatMap(s => [k + s, r + s])],
    rule: t('gen.naRule', { suf: SUF[0] }) }
}

// ---------- formas com て, ない e た ----------
// [rótulo, construção, base]  (base: te | nai | ta | dict); a descrição vem de gen.fv.<forma> (src/i18n/locales)
const FV = {
  tekuru: ['Vてきます', (x, g) => te(x, g) + 'きます', 'te'],
  temo: ['Vてもいいですか', (x, g) => te(x, g) + 'もいいですか', 'te'],
  naide: ['Vないでください', (x, g) => nai(x, g) + 'でください', 'nai'],
  tari: ['Vたり', (x, g) => ta(x, g) + 'り', 'ta'],
  nai: ['Vない', (x, g) => nai(x, g), 'nai'],
  ta: ['Vた', (x, g) => ta(x, g), 'ta'],
  nakatta: ['Vなかった', (x, g) => nai(x, g).slice(0, -1) + 'かった', 'nai'],
  houga: ['Vたほうがいいです', (x, g) => ta(x, g) + 'ほうがいいです', 'ta'],
  naihouga: ['Vないほうがいいです', (x, g) => nai(x, g) + 'ほうがいいです', 'nai'],
  kara: ['Vてから', (x, g) => te(x, g) + 'から', 'te'],
  mae: ['Vる前に', null, 'dict'],
  koto: ['Vたことがあります', (x, g) => ta(x, g) + 'ことがあります', 'ta'],
  must: ['Vなければなりません', (x, g) => nai(x, g).slice(0, -1) + 'ければなりません', 'nai'],
  teha: ['Vてはいけません', (x, g) => te(x, g) + 'はいけません', 'te'],
  nakute: ['Vなくてもいいです', (x, g) => nai(x, g).slice(0, -1) + 'くてもいいです', 'nai'],
  souda: ['Vたそうです', (x, g) => ta(x, g) + 'そうです', 'ta'],
  tara: ['Vたら', (x, g) => ta(x, g) + 'ら', 'ta'],
  temo2: ['Vても', (x, g) => te(x, g) + 'も', 'te'],
  // 初中級 (A2–B1). Bases novas: stem (forma ます sem ます), pot, vol, ba, pass, caus, cpass, imp e
  // dictx (o exercício mostra a forma ます e pede o dicionário + o resto)
  pot: ['可能形', pot, 'pot'],
  potnaru: ['Vられるようになりました', (x, g) => pot(x, g) + 'ようになりました', 'pot'],
  temiru: ['Vてみます', (x, g) => te(x, g) + 'みます', 'te'],
  temoraeru: ['Vてもらえませんか', (x, g) => te(x, g) + 'もらえませんか', 'te'],
  sugiru: ['Vすぎます', (x, g) => stem(x, g) + 'すぎます', 'stem'],
  yasui: ['Vやすいです', (x, g) => stem(x, g) + 'やすいです', 'stem'],
  nikui: ['Vにくいです', (x, g) => stem(x, g) + 'にくいです', 'stem'],
  vol: ['意向形', vol, 'vol'],
  volomou: ['V(よ)うと思っています', (x, g) => vol(x, g) + 'と思っています', 'vol'],
  tsumori: ['Vるつもりです', x => x + 'つもりです', 'dictx'],
  naitsumori: ['Vないつもりです', (x, g) => nai(x, g) + 'つもりです', 'nai'],
  tameni: ['Vるために', x => x + 'ために', 'dictx'],
  taraii: ['Vたらいいですか', (x, g) => ta(x, g) + 'らいいですか', 'ta'],
  toii: ['Vるといいですよ', x => x + 'といいですよ', 'dictx'],
  to: ['Vると、〜', x => x + 'と', 'dictx'],
  shimatta: ['Vてしまいました', (x, g) => te(x, g) + 'しまいました', 'te'],
  ato: ['Vたあとで', (x, g) => ta(x, g) + 'あとで', 'ta'],
  itadake: ['Vていただけませんか', (x, g) => te(x, g) + 'いただけませんか', 'te'],
  mashouka: ['Vましょうか', (x, g) => stem(x, g) + 'ましょうか', 'stem'],
  soudayo: ['Vそうです', (x, g) => stem(x, g) + 'そうです', 'stem'],
  oku: ['Vておきます', (x, g) => te(x, g) + 'おきます', 'te'],
  teageru: ['Vてあげます', (x, g) => te(x, g) + 'あげます', 'te'],
  temorau: ['Vてもらいます', (x, g) => te(x, g) + 'もらいます', 'te'],
  tekureru: ['Vてくれます', (x, g) => te(x, g) + 'くれます', 'te'],
  teitadaku: ['Vていただきます', (x, g) => te(x, g) + 'いただきます', 'te'],
  tekudasaru: ['Vてくださいます', (x, g) => te(x, g) + 'くださいます', 'te'],
  kotoninatte: ['Vることになっています', x => x + 'ことになっています', 'dictx'],
  naikotoninatte: ['Vないことになっています', (x, g) => nai(x, g) + 'ことになっています', 'nai'],
  ba: ['条件形（Vば）', ba, 'ba'],
  youniite: ['Vるようにしてください', x => x + 'ようにしてください', 'dictx'],
  naiyounishite: ['Vないようにしてください', (x, g) => nai(x, g) + 'ようにしてください', 'nai'],
  shimau: ['Vてしまいます', (x, g) => te(x, g) + 'しまいます', 'te'],
  pass: ['受身形', pass, 'pass'],
  rutokoro: ['Vるところです', x => x + 'ところです', 'dictx'],
  teirutokoro: ['Vているところです', (x, g) => te(x, g) + 'いるところです', 'te'],
  tatokoro: ['Vたところです', (x, g) => ta(x, g) + 'ところです', 'ta'],
  youninaru: ['Vるようになりました', x => x + 'ようになりました', 'dictx'],
  nakunaru: ['Vなくなりました', (x, g) => nai(x, g).slice(0, -1) + 'くなりました', 'nai'],
  bakari: ['Vたばかりです', (x, g) => ta(x, g) + 'ばかりです', 'ta'],
  nagara: ['Vながら', (x, g) => stem(x, g) + 'ながら', 'stem'],
  imp: ['命令形', imp, 'imp'],
  proh: ['禁止形（Vるな）', x => x + 'な', 'dictx'],
  taradou: ['Vたらどうですか', (x, g) => ta(x, g) + 'らどうですか', 'ta'],
  naide2: ['Vないで、〜', (x, g) => nai(x, g) + 'で', 'nai'],
  youni2: ['Vるようにしています', x => x + 'ようにしています', 'dictx'],
  naiyouni2: ['Vないようにしています', (x, g) => nai(x, g) + 'ようにしています', 'nai'],
  kotoni: ['Vることにします', x => x + 'ことにします', 'dictx'],
  naikotoni: ['Vないことにします', (x, g) => nai(x, g) + 'ことにします', 'nai'],
  caus: ['使役形', caus, 'caus'],
  cpass: ['使役受身形', cpass, 'cpass'],
  sasetemorau: ['Vさせてもらいます', (x, g) => caus(x, g).slice(0, -1) + 'てもらいます', 'caus'],
  sasetekureru: ['Vさせてくれます', (x, g) => caus(x, g).slice(0, -1) + 'てくれます', 'caus'],
  volkana: ['V(よ)うかな', (x, g) => vol(x, g) + 'かな', 'vol'],
  naito: ['Vないと、〜', (x, g) => nai(x, g) + 'と', 'nai'],
  tekimashita: ['Vてきました', (x, g) => te(x, g) + 'きました', 'te'],
  teikimasu: ['Vていきます', (x, g) => te(x, g) + 'いきます', 'te'],
}
const KIND_FORMS = { tekuru: ['tekuru'], perm: ['temo', 'naide'], tari: ['tari'], plain: ['nai', 'ta', 'nakatta'],
  houga: ['houga', 'naihouga'], kara: ['kara'], mae: ['mae'], koto: ['koto'], must: ['must', 'teha'], nakute: ['nakute'],
  souda: ['souda'], cond: ['tara', 'temo2'],
  // 初中級 (A2–B1)
  pot: ['pot'], potnaru: ['potnaru'], temiru: ['temiru', 'temoraeru'], stem: ['sugiru', 'yasui', 'nikui'],
  vol: ['vol', 'volomou'], tsumori: ['tsumori', 'naitsumori'], tameni: ['tameni'], nakereba: ['must'], tara: ['tara'],
  taraii: ['taraii'], toii: ['toii'], to: ['to'], shimatta: ['shimatta'], ato: ['ato'], itadake: ['itadake'],
  mashouka: ['mashouka'], soudayo: ['soudayo'], oku: ['oku'], juju: ['teageru', 'temorau', 'tekureru'],
  juju2: ['teitadaku', 'tekudasaru'], kotoninatte: ['kotoninatte', 'naikotoninatte'], ba: ['ba'],
  youniite: ['youniite', 'naiyounishite'], shimau: ['shimau'], pass: ['pass'], tokoro: ['rutokoro', 'teirutokoro', 'tatokoro'],
  youninaru: ['youninaru'], nakunaru: ['nakunaru'], bakari: ['bakari'], nagara: ['nagara'], imp: ['imp', 'proh'],
  taradou: ['taradou'], naide2: ['naide2'], youni2: ['youni2', 'naiyouni2'], kotoni: ['kotoni', 'naikotoni'],
  caus: ['caus'], cpass: ['cpass'], sasete: ['sasetemorau', 'sasetekureru'], volkana: ['volkana'], naito: ['naito'],
  kuru2: ['tekimashita', 'teikimasu'] }

// regra das bases novas do 初中級: chaves gen.u<Base> / gen.ru<Base> / gen.irr<Base> (src/i18n/locales)
const ROWS = { pot: [ERow, 'る'], vol: [ORow, 'う'], ba: [ERow, 'ば'], pass: [ARow, 'れる'], caus: [ARow, 'せる'], cpass: [ARow, 'せられる'], imp: [ERow, ''] }
const KEY = { pot: 'Pot', vol: 'Vol', ba: 'Ba', pass: 'Pass', caus: 'Caus', cpass: 'Cpass', imp: 'Imp' }
function rowRule(base, k, g, e) {
  if (g !== 'u') return t('gen.' + g + KEY[base])
  const [row, suf] = ROWS[base]
  return t('gen.u' + KEY[base], { e, x: row[e] + suf })
}

function makeVerbF(kind) {
  const f = pick(KIND_FORMS[kind])
  const [t1, fn, base] = FV[f]
  const t2 = t('gen.fv.' + f)
  const [k, r, g, pt] = pick(VERBSB)
  const e = k.slice(-1)
  const tR = teR(k, g, e)
  const naiR = g === 'u' ? t('gen.uNai', { e, a: ARow[e] }) : t(g === 'ru' ? 'gen.ruNai' : 'gen.irrNai')
  const rule = { te: tR, ta: t('gen.taRule', { r: tR }), nai: naiR, dict: t('gen.maeRule') }[base]
  if (f === 'mae') { // o exercício mostra a forma ます e pede o dicionário + 前に
    return { k: masu(k, g), r: masu(r, g), pt, tag: [t1, t2], ans: [k + '前に', r + 'まえに', k + 'まえに'], rule }
  }
  if (base === 'dictx') { // como o 前に: mostra a forma ます e pede o dicionário + o resto
    const dr = g === 'u' ? t('gen.uDict', { i: IROW[e], e }) : t(g === 'ru' ? 'gen.ruDict' : 'gen.irrDict')
    return { k: masu(k, g), r: masu(r, g), pt, tag: [t1, t2], ans: [fn(k, g), fn(r, g)], rule: `${dr} → ${t1}` }
  }
  if (!rule) { // stem e as fileiras (potencial, volitiva, ば, passiva, causativa, imperativo)
    const br = base === 'stem' ? (g === 'u' ? t('gen.uStem', { e, i: IROW[e] }) : t(g === 'ru' ? 'gen.ruStem' : 'gen.irrStem')) : rowRule(base, k, g, e)
    const ans = [fn(k, g), fn(r, g)]
    if (f === 'volomou') ans.push(...ans.map(x => x.replace('思', 'おも'))) // と思っています também em kana
    // 使役受身 dos verbos う (menos os em す): a forma curta (〜される) também vale
    if (base === 'cpass' && g === 'u' && e !== 'す') ans.push(...[k, r].map(x => x.slice(0, -1) + ARow[e] + 'される'))
    return { k, r, pt, tag: [t1, t2], ans, rule: f === base ? br : `${br} → ${t1}` }
  }
  return { k, r, pt, tag: [t1, t2], ans: [fn(k, g), fn(r, g)], rule: `${rule} → ${t1}` }
}
