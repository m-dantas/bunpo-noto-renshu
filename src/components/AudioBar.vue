<script setup>
// Barra fina com o tempo do áudio da pronúncia; aparece só enquanto a voz fala.
import { canSpeak, speaking, progress } from '../utils/speech'
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
</script>

<template>
  <div v-if="canSpeak" class="audiobar" :class="{ on: speaking }" role="progressbar" :aria-label="t('common.listen')"
    aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(progress * 100)" :aria-hidden="!speaking">
    <span :style="{ transform: `scaleX(${progress})` }"></span>
  </div>
</template>
