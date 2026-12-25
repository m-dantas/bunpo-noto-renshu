<script setup>
// Como usar o shadowing: o método do livro (guide.json, no bucket privado), com os 5 passos ligados aos controles do player.
defineProps({ guide: Object })
</script>

<template>
  <div class="sguide">
    <p v-for="(p, i) in guide.intro" :key="'i' + i">{{ p }}</p>

    <h3>Os 5 passos</h3>
    <p class="muted">No player, o seletor <b>Passo</b> ajusta os controles para cada um.</p>
    <ol class="steps">
      <li v-for="s in guide.steps" :key="s.n">
        <b>{{ s.title }}</b><span v-if="s.method" class="muted"> · {{ s.method }}</span>
        <p>{{ s.text }}</p>
        <p class="app">No app: {{ s.app }}</p>
      </li>
    </ol>

    <h3>Rotina</h3>
    <ul><li v-for="(r, i) in guide.routine" :key="'r' + i" v-html="r"></li></ul>

    <h3>Dicas</h3>
    <ul><li v-for="(r, i) in guide.tips" :key="'t' + i">{{ r }}</li></ul>

    <h3>Por que funciona</h3>
    <ul><li v-for="e in guide.effects" :key="e.title"><b>{{ e.title }}:</b> {{ e.text }}</li></ul>

    <h3>Marcas e escrita</h3>
    <ul>
      <li v-for="m in guide.marks" :key="m.mark"><span class="tag">{{ m.mark }} · {{ m.name }}</span> {{ m.text }}</li>
      <li v-for="(n, i) in guide.notation" :key="'n' + i" lang="ja" v-html="n"></li>
    </ul>
  </div>
</template>

<style scoped>
.sguide h3 { font-size: 1.05rem; margin: 18px 0 6px; }
.sguide p { margin: 6px 0; }
.sguide ul { padding-left: 1.2em; margin: 6px 0; }
.sguide li { margin: 6px 0; }
.steps { padding-left: 1.4em; margin: 6px 0; }
.steps li { margin: 10px 0; }
.steps p { margin: 2px 0 !important; }
.steps .app { color: var(--accent); font-size: .95rem; }
.tag { font-size: .8rem; padding: 1px 10px; margin-right: 4px; }
</style>
