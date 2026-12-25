<script setup>
// Breadcrumb: onde você está (Início › livro › lição › parte › treino). Todos menos o último são links.
// items: [{ label, to }]  (to = caminho da rota)
import { useI18n } from 'vue-i18n'
defineProps({ items: Array })
const { t } = useI18n()
</script>

<template>
  <nav class="crumbs" :aria-label="t('nav.crumbs')">
    <ol>
      <li v-for="(c, i) in items" :key="i">
        <RouterLink v-if="i < items.length - 1" :to="c.to">{{ c.label }}</RouterLink>
        <span v-else aria-current="page">{{ c.label }}</span>
      </li>
    </ol>
  </nav>
</template>
