<script setup>
// Barra do topo: conta (esquerda) e idioma (direita), cada um com o seu menu suspenso.
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { LOCALES, setLocale } from '../i18n'
import { configured, user, logout } from '../shadowing/store'

const emit = defineEmits(['login'])
const { t, locale } = useI18n()
const open = ref(null) // 'acct' | 'lang' | null
const root = ref(null)
const toggle = m => { open.value = open.value === m ? null : m }

// fecha ao clicar fora ou com Esc
const onDoc = e => { if (open.value && root.value && !root.value.contains(e.target)) open.value = null }
const onKey = e => { if (e.key === 'Escape') open.value = null }
onMounted(() => { document.addEventListener('click', onDoc); window.addEventListener('keydown', onKey) })
onBeforeUnmount(() => { document.removeEventListener('click', onDoc); window.removeEventListener('keydown', onKey) })

// idioma: a sigla no botão; só muda depois de baixado (se falhar, continua o atual)
const SHORT = { pt: 'PT', en: 'EN', es: 'ES', zh: '简', 'zh-Hant': '繁' }
const busy = ref(false)
async function pick(code) {
  open.value = null
  if (code === locale.value) return
  busy.value = true
  try { await setLocale(code) } catch (e) { /* offline: fica o idioma atual */ } finally { busy.value = false }
}

const initial = computed(() => (user.value?.email || '?')[0].toUpperCase())
const leaving = ref(false)
async function out() { leaving.value = true; try { await logout() } finally { leaving.value = false; open.value = null } }
function enter() { open.value = null; emit('login') }
watch(user, () => { open.value = null })
</script>

<template>
  <header ref="root" class="appbar">
    <div v-if="configured" class="popwrap">
      <button type="button" class="iconbtn" :class="{ in: user }" :aria-label="t('account.menu')" aria-haspopup="true" :aria-expanded="open === 'acct'" @click="toggle('acct')">
        <span v-if="user" class="avatar">{{ initial }}</span>
        <svg v-else viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4.2" /><path d="M3.8 21c1.4-4.2 4.6-6.3 8.2-6.3s6.8 2.1 8.2 6.3" /></svg>
      </button>
      <div v-if="open === 'acct'" class="pop left">
        <template v-if="!user">
          <p class="pt0"><b>{{ t('account.guest') }}</b><br><small class="muted">{{ t('account.loginHint') }}</small></p>
          <button type="button" class="full" @click="enter">{{ t('account.login') }}</button>
        </template>
        <template v-else>
          <p class="pt0"><small class="muted">{{ t('account.in') }}</small><br><b class="mail">{{ user.email }}</b></p>
          <button type="button" class="full ghost" :disabled="leaving" @click="out">{{ t('account.logout') }}</button>
        </template>
      </div>
    </div>
    <span v-else></span>

    <div class="popwrap">
      <button type="button" class="langbtn" :disabled="busy" :aria-label="t('lang.label')" aria-haspopup="true" :aria-expanded="open === 'lang'" @click="toggle('lang')">
        <span class="glyph" aria-hidden="true">文<small>A</small></span>{{ SHORT[locale] }}
      </button>
      <ul v-if="open === 'lang'" class="pop right" role="menu">
        <li v-for="l in LOCALES" :key="l.code">
          <button type="button" role="menuitemradio" :aria-checked="l.code === locale" :class="{ on: l.code === locale }" :lang="l.html" @click="pick(l.code)">{{ l.name }}</button>
        </li>
      </ul>
    </div>
  </header>
</template>
