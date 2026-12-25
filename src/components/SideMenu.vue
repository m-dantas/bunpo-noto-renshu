<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { LOCALES, setLocale } from '../i18n'

const props = defineProps({ open: Boolean, current: Number, book: String, items: Array, books: Array, gbook: String })
defineEmits(['select', 'book', 'gbook', 'close'])
const { t, locale } = useI18n()
// revisão do livro selecionado (cada livro tem a sua, ou nenhuma)
const review = computed(() => (props.books.find(b => b.id === props.gbook) || {}).review)
// link absoluto (a partir da raiz do app): um link relativo somaria ao caminho atual a cada clique
const reviewHref = computed(() => import.meta.env.BASE_URL + review.value.href)

// o dropdown mostra a escolha na hora; o idioma só muda depois de baixado.
// Se falhar (ex.: offline), volta para o idioma atual.
const pick = ref(locale.value)
const busy = ref(false)
watch(locale, v => { pick.value = v })
async function change() {
  busy.value = true
  try { await setLocale(pick.value) } catch (e) { pick.value = locale.value } finally { busy.value = false }
}
</script>

<template>
  <aside :class="{ open }">
    <button type="button" class="closebtn" :aria-label="t('menu.close')" @click="$emit('close')">✕</button>
    <label class="langpick">
      <span aria-hidden="true">🌐</span>
      <select v-model="pick" :disabled="busy" :aria-label="t('lang.label')" @change="change">
        <option v-for="l in LOCALES" :key="l.code" :value="l.code" :lang="l.html">{{ l.name }}</option>
      </select>
    </label>
    <button type="button" class="brand" :class="{ on: book === 'home' }" @click="$emit('book', 'home')">
      文法ノート<small>{{ t('menu.homeSub') }}</small>
    </button>
    <div class="seg" role="group" :aria-label="t('menu.book')">
      <button type="button" :class="{ on: book === 'bunpo' }" @click="$emit('book', 'bunpo')">文法</button>
      <button type="button" :class="{ on: book === 'kanji' }" @click="$emit('book', 'kanji')">漢字</button>
      <button type="button" :class="{ on: book === 'conj' }" @click="$emit('book', 'conj')">活用</button>
      <button type="button" :class="{ on: book === 'mix' }" @click="$emit('book', 'mix')">練習</button>
    </div>
    <h2>{{ t(book === 'bunpo' ? 'menu.lessons' : book === 'kanji' ? 'menu.chapters' : book === 'mix' ? 'menu.mix' : book === 'conj' ? 'conj.title' : 'menu.home') }}</h2>
    <p v-if="book === 'mix'" class="lead" style="margin: 0 8px">{{ t('menu.mixLead') }}</p>
    <p v-if="book === 'conj'" class="lead" style="margin: 0 8px">{{ t('conj.menuLead') }}</p>
    <p v-if="book === 'home'" class="lead" style="margin: 0 8px">{{ t('menu.homeLead') }}</p>
    <!-- livro de gramática: A1–A2, A2–B1… -->
    <div v-if="book === 'bunpo'" class="seg lvl" role="group" :aria-label="t('menu.level')">
      <button v-for="b in books" :key="b.id" type="button" :class="{ on: gbook === b.id }" :aria-pressed="gbook === b.id" @click="$emit('gbook', b.id)">{{ b.name }}</button>
    </div>
    <!-- revisão do livro: página estática à parte (public/revisao/<livro>), fora do app -->
    <a v-if="book === 'bunpo' && review" class="brand revlink" :href="reviewHref">{{ t('menu.review', { lessons: review.lessons }) }}<small>{{ t('menu.reviewSub') }}</small></a>
    <p v-if="book === 'bunpo' && !items.length" class="lead" style="margin: 0 8px">{{ t('menu.bookSoon') }}</p>
    <ul id="lessons">
      <li v-for="it in items" :key="it.key">
        <button :disabled="!it.ready" :class="{ on: current === it.key }" @click="$emit('select', it.key)">
          <span class="n">{{ it.label }}</span>{{ it.title }}
          <small>{{ it.ready ? it.pt : t('menu.soon') }}</small>
        </button>
      </li>
    </ul>
  </aside>
</template>
