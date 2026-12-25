<script setup>
// Aviso de novidade no início. Uma novidade por vez: troque NEWS (id novo = aparece de novo para todos).
// Some quando a pessoa fecha (guardado no aparelho) ou depois de `until`. Não anunciar o shadowing (área privada).
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { setLocale } from '../i18n'

const NEWS = { id: 'es-2026-12', until: '2027-02-28', lang: 'es' } // textos em news.* de cada idioma
const KEY = 'news.seen'

const { t, locale } = useI18n()
const seen = () => { try { return localStorage.getItem(KEY) === NEWS.id } catch (e) { return false } }
const show = ref(!seen() && new Date().toISOString().slice(0, 10) <= NEWS.until)
const busy = ref(false)
const already = computed(() => locale.value === NEWS.lang)

function close() {
  show.value = false
  try { localStorage.setItem(KEY, NEWS.id) } catch (e) { /* sem storage */ }
}
async function tryIt() {
  busy.value = true
  try { await setLocale(NEWS.lang) } catch (e) { /* offline: fica o idioma atual */ } finally { busy.value = false }
}
</script>

<template>
  <aside v-if="show" class="topic news" role="status">
    <p class="nt"><span class="tag">{{ t('news.tag') }}</span> {{ t('news.title') }}</p>
    <p class="nb">{{ already ? t('news.bodyIn') : t('news.body') }}</p>
    <div class="na">
      <button v-if="!already" type="button" :disabled="busy" @click="tryIt">{{ t('news.try') }}</button>
      <button type="button" class="back" @click="close">{{ t('news.close') }}</button>
    </div>
  </aside>
</template>

<style scoped>
.news { border-left: 4px solid var(--accent); padding: 14px 18px; }
.nt { margin: 0 0 6px; font-weight: 700; }
.tag { display: inline-block; background: var(--accent); color: var(--on-accent); border-radius: 999px; padding: 1px 10px; margin-right: 6px; font-size: .8rem; font-weight: 700; }
.nb { margin: 0 0 10px; color: var(--muted); }
.na { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
.na .back { margin: 0; }
</style>
