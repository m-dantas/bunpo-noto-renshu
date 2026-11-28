<script setup>
// 活用 · tabela de regras: grupos de verbo (partindo da forma ます), conjugação dos verbos e dos adjetivos.
// As palavras em japonês ficam aqui; os textos explicativos vêm das mensagens (rules.*).
import { useI18n } from 'vue-i18n'
import { rb } from '../utils/ruby'

const { t } = useI18n()

// [termina em, exemplo (ます形), [padrão, exemplo] × 辞書形 / テ形 / ナイ形 / タ形]
const U = [
  ['い', '使《つか》います', ['う', 'つかう'], ['って', 'つかって'], ['わない', 'つかわない'], ['った', 'つかった']],
  ['ち', '立《た》ちます', ['つ', 'たつ'], ['って', 'たって'], ['たない', 'たたない'], ['った', 'たった']],
  ['り', '渡《わた》ります', ['る', 'わたる'], ['って', 'わたって'], ['らない', 'わたらない'], ['った', 'わたった']],
  ['み', '住《す》みます', ['む', 'すむ'], ['んで', 'すんで'], ['まない', 'すまない'], ['んだ', 'すんだ']],
  ['び', '遊《あそ》びます', ['ぶ', 'あそぶ'], ['んで', 'あそんで'], ['ばない', 'あそばない'], ['んだ', 'あそんだ']],
  ['に', '死《し》にます', ['ぬ', 'しぬ'], ['んで', 'しんで'], ['なない', 'しなない'], ['んだ', 'しんだ']],
  ['き', '弾《ひ》きます', ['く', 'ひく'], ['いて', 'ひいて'], ['かない', 'ひかない'], ['いた', 'ひいた']],
  ['ぎ', '泳《およ》ぎます', ['ぐ', 'およぐ'], ['いで', 'およいで'], ['がない', 'およがない'], ['いだ', 'およいだ']],
  ['し', '話《はな》します', ['す', 'はなす'], ['して', 'はなして'], ['さない', 'はなさない'], ['した', 'はなした']],
]
const RU = [
  ['集《あつ》めます', 'あつめる', 'あつめて', 'あつめない', 'あつめた'],
  ['入《い》れます', 'いれる', 'いれて', 'いれない', 'いれた'],
  ['見《み》ます', 'みる', 'みて', 'みない', 'みた'],
]
const IRR = [
  ['します', 'する', 'して', 'しない', 'した'],
  ['来《き》ます', '<b>く</b>る', '<b>き</b>て', '<b>こ</b>ない', '<b>き</b>た'],
  ['洗濯《せんたく》します', 'せんたくする', 'せんたくして', 'せんたくしない', 'せんたくした'],
]
const RU_EXC = '見《み》ます・起《お》きます・います・着《き》ます・浴《あ》びます・借《か》ります・できます・降《お》ります・足《た》ります'
const FORMS = ['辞書形', 'テ形', 'ナイ形', 'タ形']

// adjetivos: [chave do rótulo, polida, simples]
const IADJ = [
  ['pres', '高《たか》い<b>です</b>', '高《たか》い'],
  ['neg', '高《たか》<b>くないです</b><br>高《たか》<b>くありません</b>', '高《たか》<b>くない</b>'],
  ['past', '高《たか》<b>かったです</b>', '高《たか》<b>かった</b>'],
  ['pastneg', '高《たか》<b>くなかったです</b>', '高《たか》<b>くなかった</b>'],
]
const NADJ = [
  ['pres', 'きれい<b>です</b>', 'きれい<b>だ</b>'],
  ['neg', 'きれい<b>じゃないです</b><br>きれい<b>じゃありません</b>', 'きれい<b>じゃない</b>'],
  ['past', 'きれい<b>でした</b>', 'きれい<b>だった</b>'],
  ['pastneg', 'きれい<b>じゃなかったです</b><br>きれい<b>じゃありませんでした</b>', 'きれい<b>じゃなかった</b>'],
]
const IUSE = [['te', '高《たか》<b>くて</b>'], ['adv', '高《たか》<b>く</b>'], ['noun', '高《たか》い本《ほん》']]
const NUSE = [['te', 'きれい<b>で</b>'], ['adv', 'きれい<b>に</b>'], ['noun', 'きれい<b>な</b>人《ひと》']]
</script>

<template>
  <section class="rules">
    <p class="lead">{{ t('rules.lead') }}</p>

    <!-- grupos -->
    <article class="topic">
      <h2>{{ t('rules.groupsTitle') }}</h2>
      <p v-html="t('rules.groupsLead')"></p>
      <div class="scroll">
        <table class="g">
          <thead><tr><th>{{ t('rules.question') }}</th><th>{{ t('rules.group') }}</th><th>{{ t('rules.examples') }}</th></tr></thead>
          <tbody>
            <tr><td v-html="t('rules.q3')"></td><td><b>III</b><br><small class="muted">{{ t('rules.g3') }}</small></td><td lang="ja" v-html="rb('洗濯《せんたく》します、来《き》ます、勉強《べんきょう》します')"></td></tr>
            <tr><td v-html="t('rules.q2')"></td><td><b>II</b><br><small class="muted">{{ t('rules.g2') }}</small></td><td lang="ja" v-html="rb('集《あつ》<u>め</u>ます、入《い》<u>れ</u>ます、開《あ》<u>け</u>ます、食《た》<u>べ</u>ます')"></td></tr>
            <tr><td v-html="t('rules.q1')"></td><td><b>I</b><br><small class="muted">{{ t('rules.g1') }}</small></td><td lang="ja" v-html="rb('使《つか》<u>い</u>ます、立《た》<u>ち</u>ます、住《す》<u>み</u>ます、渡《わた》<u>り</u>ます')"></td></tr>
          </tbody>
        </table>
      </div>
      <p class="warn">⚠️ <span v-html="t('rules.ruExc')"></span><br><span lang="ja" v-html="rb(RU_EXC)"></span></p>
    </article>

    <!-- grupo I -->
    <article class="topic">
      <h2>{{ t('rules.uTitle') }}</h2>
      <div class="scroll">
        <table class="g">
          <thead><tr><th>{{ t('rules.endsIn') }}</th><th v-for="f in FORMS" :key="f" lang="ja">{{ f }}</th></tr></thead>
          <tbody>
            <tr v-for="r in U" :key="r[0]">
              <td lang="ja"><b class="big">～{{ r[0] }}ます</b><br><small class="muted" v-html="rb(r[1])"></small></td>
              <td v-for="(c, i) in r.slice(2)" :key="i" lang="ja"><b class="big">～{{ c[0] }}</b><br><small class="muted">{{ c[1] }}</small></td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul class="notes">
        <li v-html="t('rules.uDict')"></li>
        <li v-html="t('rules.uNai')"></li>
        <li v-html="t('rules.uTe')"></li>
        <li v-html="t('rules.uTa')"></li>
      </ul>
      <p class="warn">⚠️ <span v-html="rb(t('rules.iku'))"></span></p>
    </article>

    <!-- grupo II -->
    <article class="topic">
      <h2>{{ t('rules.ruTitle') }}</h2>
      <p v-html="t('rules.ruLead')"></p>
      <div class="scroll">
        <table class="g">
          <thead><tr><th lang="ja">ます形</th><th v-for="f in FORMS" :key="f" lang="ja">{{ f }}</th></tr></thead>
          <tbody>
            <tr v-for="r in RU" :key="r[0]" lang="ja"><td v-html="rb(r[0])"></td><td v-for="(c, i) in r.slice(1)" :key="i">{{ c }}</td></tr>
          </tbody>
        </table>
      </div>
    </article>

    <!-- grupo III -->
    <article class="topic">
      <h2>{{ t('rules.irrTitle') }}</h2>
      <div class="scroll">
        <table class="g">
          <thead><tr><th lang="ja">ます形</th><th v-for="f in FORMS" :key="f" lang="ja">{{ f }}</th></tr></thead>
          <tbody>
            <tr v-for="r in IRR" :key="r[0]" lang="ja"><td v-html="rb(r[0])"></td><td v-for="(c, i) in r.slice(1)" :key="i" v-html="c"></td></tr>
          </tbody>
        </table>
      </div>
      <p v-html="t('rules.irrNote')"></p>
    </article>

    <!-- い-adjetivos -->
    <article class="topic">
      <h2>{{ t('rules.iTitle') }}</h2>
      <p v-html="t('rules.iLead')"></p>
      <div class="scroll">
        <table class="g">
          <thead><tr><th>{{ t('rules.form') }}</th><th>{{ t('rules.polite') }}</th><th>{{ t('rules.plain') }}</th></tr></thead>
          <tbody>
            <tr v-for="r in IADJ" :key="r[0]"><td>{{ t('rules.f.' + r[0]) }}</td><td lang="ja" v-html="rb(r[1])"></td><td lang="ja" v-html="rb(r[2])"></td></tr>
            <tr v-for="r in IUSE" :key="r[0]"><td>{{ t('rules.f.' + r[0]) }}</td><td colspan="2" lang="ja" v-html="rb(r[1])"></td></tr>
          </tbody>
        </table>
      </div>
      <p class="warn">⚠️ <span v-html="t('rules.ii')"></span></p>
    </article>

    <!-- な-adjetivos -->
    <article class="topic">
      <h2>{{ t('rules.naTitle') }}</h2>
      <p v-html="t('rules.naLead')"></p>
      <div class="scroll">
        <table class="g">
          <thead><tr><th>{{ t('rules.form') }}</th><th>{{ t('rules.polite') }}</th><th>{{ t('rules.plain') }}</th></tr></thead>
          <tbody>
            <tr v-for="r in NADJ" :key="r[0]"><td>{{ t('rules.f.' + r[0]) }}</td><td lang="ja" v-html="rb(r[1])"></td><td lang="ja" v-html="rb(r[2])"></td></tr>
            <tr v-for="r in NUSE" :key="r[0]"><td>{{ t('rules.f.' + r[0]) }}</td><td colspan="2" lang="ja" v-html="rb(r[1])"></td></tr>
          </tbody>
        </table>
      </div>
      <p class="warn">⚠️ <span v-html="t('rules.naTrap')"></span></p>
    </article>
  </section>
</template>
