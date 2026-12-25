<script setup>
// Início: a proposta e os cartões de cada área (gramática, kanji, shadowing). O guia completo fica recolhido.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { BOOKS, bookOf } from '../books'
import { KCHAPTERS, ALL_KANJI } from '../data/kanji'
import { bookPath, kanjiPath, conjPath, shadowPath } from '../router'
import { configured, user } from '../shadowing/store'
import { goal, todayMin, goalMet } from '../shadowing/progress'
import CardGrid from './CardGrid.vue'
import NewsBanner from './NewsBanner.vue'

const emit = defineEmits(['open'])
const { t } = useI18n()
const open = p => emit('open', p)

const nChapters = KCHAPTERS.filter(c => c.ready).length
const gram = computed(() => [
  ...BOOKS.map(b => ({ key: bookPath(b.id), label: b.name, title: b.title.split(' · ')[0], lang: 'ja', sub: t('hub.lessons', { n: b.ready.length, total: b.lessons.length }) })),
  { key: conjPath(), label: '活用', title: t('conj.name'), sub: t('conj.sub') },
  { key: '/renshu', label: '練習', title: t('menu.mix'), sub: t('app.sub.mix') },
])
const kanji = computed(() => [{ key: kanjiPath(), label: '漢字', title: 'hop! step! jump! 初級 I', sub: t('hub.chapters', { n: nChapters, k: ALL_KANJI.length }) }])
const shadow = computed(() => [{ key: shadowPath(), label: '影読', title: 'シャドーイング 初中級', lang: 'ja', badge: user.value ? '' : '🔒', sub: !user.value ? t('hub.shadowLocked') : goalMet.value ? '✓ ' + t('prog.goalDoneShort') : todayMin.value < 1 ? t('prog.notYet') : t('prog.left', { n: Math.ceil(goal.value.min - todayMin.value) }) }])

// o guia descreve o livro 初級
const { ready: READY, lessons: LESSONS } = bookOf('shokyu')
</script>

<template>
  <section>
    <NewsBanner />
    <article class="topic proposta">
      <p v-html="t('home.p1')"></p>
      <p v-html="t('home.p2')"></p>
      <!-- aviso: conteúdo gerado por IA (fica visível, não dentro do guia recolhido) -->
      <p class="ai" role="note"><span aria-hidden="true">⚠️ </span><span v-html="t('home.aiNote')"></span></p>
    </article>

    <h2 class="go">{{ t('home.bunpoTitle') }}</h2>
    <CardGrid :items="gram" @pick="open" />

    <h2 class="go">{{ t('home.kanjiTitle') }}</h2>
    <CardGrid :items="kanji" @pick="open" />

    <template v-if="configured">
      <h2 class="go">影読 · {{ t('shadow.name') }}</h2>
      <CardGrid :items="shadow" @pick="open" />
    </template>

    <details class="guide">
      <summary>{{ t('hub.guide') }}</summary>
      <p class="lead">{{ t('home.p3') }}</p>

      <h3>{{ t('home.bunpoTitle') }}</h3>
      <p v-html="t('home.bunpo1', { n: READY.length, total: LESSONS.length, list: READY.join(', ') })"></p>
      <p v-html="t('home.bunpo2')"></p>
      <p><span class="pat">{{ t('home.bDrill') }}</span> {{ t('home.bDrillD') }}</p>
      <p><span class="pat">{{ t('home.bBuild') }}</span> {{ t('home.bBuildD') }}</p>
      <p><span class="pat">{{ t('home.bCue') }}</span> {{ t('home.bCueD') }}</p>
      <p><span class="pat">{{ t('home.bNum') }}</span> {{ t('home.bNumD') }}</p>
      <p v-html="t('home.bunpo3')"></p>

      <h3>{{ t('home.kanjiTitle') }}</h3>
      <p v-html="t('home.kanji1', { n: nChapters, k: ALL_KANJI.length })"></p>
      <p v-html="t('home.kanji2')"></p>
      <p>
        <span class="pat">{{ t('kanji.modes.reading') }}</span> <span class="pat">{{ t('kanji.modes.word') }}</span>
        <span class="pat">{{ t('kanji.modes.kmean') }}</span> <span class="pat">{{ t('kanji.modes.mkanji') }}</span>
      </p>

      <h3>活用 · {{ t('conj.name') }}</h3>
      <p v-html="t('conj.home1')"></p>
      <p v-html="t('conj.home2')"></p>

      <h3>{{ t('home.mixTitle') }}</h3>
      <p v-html="t('home.mix1')"></p>
      <p><span class="pat">{{ t('home.mConj') }}</span> {{ t('home.mConjD') }}</p>
      <p><span class="pat">{{ t('home.mSent') }}</span> {{ t('home.mSentD') }}</p>
      <p><span class="pat">{{ t('home.mBlank') }}</span> {{ t('home.mBlankD') }}</p>
      <p v-html="t('home.mix2')"></p>

      <h3>{{ t('home.h3') }}</h3>
      <p v-html="t('home.type1')"></p>
      <div class="ex"><p class="jp">masu → ます</p><p class="tr">{{ t('home.typeHira') }}</p></div>
      <div class="ex"><p class="jp">MASU → マス</p><p class="tr">{{ t('home.typeKata') }}</p></div>
      <p v-html="t('home.type2')"></p>

      <h3>{{ t('home.h4') }}</h3>
      <p v-html="t('home.tip1')"></p>
      <p v-html="t('home.tip2')"></p>
      <p v-html="t('home.tip3')"></p>
      <p v-html="t('home.tip4')"></p>
    </details>
  </section>
</template>

<style scoped>
.ai { margin: 14px 0 0; padding: 10px 14px; border-radius: 8px; background: var(--chip); color: var(--ink); font-size: .92rem; line-height: 1.55; }
</style>
