// Pronúncia com a síntese de voz do próprio navegador (Web Speech API), sem servidor nem arquivos.
// A voz japonesa depende do sistema (iOS, Android, Windows e macOS costumam ter; algumas
// instalações de Linux não têm). Sem voz ja-*, canSpeak fica false e o botão 🔊 some.
import { ref } from 'vue'

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let voice = null
export const canSpeak = ref(false)
export const speaking = ref(false) // true do início até a voz terminar
export const auto = ref(false) // a fala atual foi disparada sozinha (ao responder)? só ela trava o "Próximo"
export const progress = ref(0) // 0..1, para a barra de tempo do áudio

function pickVoice() {
  const ja = synth.getVoices().filter(v => /^ja/i.test(v.lang))
  // prefere vozes "naturais"/online (Edge, Chrome) quando houver
  voice = ja.find(v => /natural|online|google/i.test(v.name)) || ja[0] || null
  canSpeak.value = !!voice
}
if (synth) {
  pickVoice()
  synth.addEventListener?.('voiceschanged', pickVoice) // no Chrome a lista chega depois
}

// A API não informa a duração: estimamos pelo nº de caracteres (≈ 1 mora cada; 、 vale uma pausa)
// e a barra anda até 95%; o evento "end" completa. Os eventos "boundary", quando a voz os envia,
// corrigem a estimativa pela posição real no texto.
const estimate = (text, rate) => ([...text].reduce((n, c) => n + (/[、。,.\s]/.test(c) ? 3 : 1), 0) * 150) / rate + 150

let token = 0, raf = 0, guard = 0
function finish(id) {
  if (id !== token) return // fim de uma fala antiga (cancelada), não mexe na atual
  cancelAnimationFrame(raf); clearTimeout(guard)
  progress.value = 1
  speaking.value = false
  auto.value = false
}

// opts.auto: true quando a fala é automática (ao responder); clique no 🔊 não trava nada
export function speak(text, { auto: isAuto = false, rate = 0.85 } = {}) {
  if (!synth || !text || !canSpeak.value) return
  const id = ++token
  synth.cancel() // corta a fala anterior se a pessoa clicar de novo
  cancelAnimationFrame(raf); clearTimeout(guard)
  progress.value = 0
  auto.value = isAuto
  speaking.value = true

  let est = estimate(text, rate)
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  u.rate = rate
  if (voice) u.voice = voice
  u.onstart = () => {
    if (id !== token) return
    const t0 = performance.now()
    const tick = () => {
      progress.value = Math.min(0.95, (performance.now() - t0) / est)
      raf = requestAnimationFrame(tick)
    }
    tick()
    u.onboundary = e => { // reajusta a estimativa: tempo gasto / fração do texto já lida
      const f = e.charIndex / text.length
      if (f > 0.2) est = (performance.now() - t0) / f
    }
    clearTimeout(guard)
    guard = setTimeout(() => finish(id), est * 2 + 1500) // segurança: alguns navegadores não disparam "end"
  }
  u.onend = u.onerror = () => finish(id)
  guard = setTimeout(() => finish(id), 4000) // se nem começar (voz indisponível), não trava a tela
  synth.speak(u)
}

export function stop() {
  token++
  synth?.cancel()
  cancelAnimationFrame(raf); clearTimeout(guard)
  speaking.value = false
  auto.value = false
  progress.value = 0
}

const KANJI = /[\u4e00-\u9fff\u3005]/
// Escolhe da lista a forma só em kana (evita leituras erradas do TTS); senão, a primeira
export const kanaOf = list => list.find(s => s && !KANJI.test(s)) || list[0]
