<script setup>
// Grade de cartões: o padrão de TODA lista de escolha do app (livros no início, lições, capítulos, sections).
// item: { key, label?, title, sub?, lang?, disabled?, badge?, href? }  (href = link para fora do app)
defineProps({ items: Array, current: [Number, String] })
defineEmits(['pick'])
</script>

<template>
  <div class="cards">
    <template v-for="it in items" :key="it.key">
      <a v-if="it.href" class="card" :href="it.href">
        <span v-if="it.label" class="cl">{{ it.label }}</span>
        <b class="ct" :lang="it.lang">{{ it.title }}</b>
        <small v-if="it.sub">{{ it.sub }}</small>
      </a>
      <button v-else type="button" class="card" :class="{ on: current === it.key }" :disabled="it.disabled"
        :aria-current="current === it.key || undefined" @click="$emit('pick', it.key)">
        <span v-if="it.label" class="cl">{{ it.label }}<span v-if="it.badge" class="badge">{{ it.badge }}</span></span>
        <b class="ct" :lang="it.lang">{{ it.title }}</b>
        <small v-if="it.sub">{{ it.sub }}</small>
      </button>
    </template>
  </div>
</template>
