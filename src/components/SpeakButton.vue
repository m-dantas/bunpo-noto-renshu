<script setup>
// Botão 🔊: lê o texto em japonês com a voz do sistema. Some se não houver voz japonesa.
import { canSpeak, speak } from '../utils/speech'
import { useI18n } from 'vue-i18n'

const props = defineProps({ text: { type: String, required: true } })
const { t } = useI18n()
</script>

<template>
  <button v-if="canSpeak" type="button" class="speak" :title="t('common.listen')" :aria-label="t('common.listen')" @click="speak(props.text)">🔊</button>
</template>
