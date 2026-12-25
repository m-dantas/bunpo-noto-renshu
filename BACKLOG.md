# Backlog

Ideias combinadas para depois, em ordem de prioridade. Ao começar uma, mova os detalhes para o código/README e tire daqui.

## Shadowing

### 1. Gravar a própria voz (passos 4 e 5)
Gravar enquanto faz o shadowing e ouvir em seguida, junto com o áudio original, para avaliar com mais sinceridade
(principalmente a entonação, foco do passo 5) antes de responder "Travei / Quase / Consegui".
- `MediaRecorder` no navegador; a gravação fica só no aparelho (memória ou IndexedDB), nunca vai para servidor.
- Tocar lado a lado: original e gravação da mesma fala ou diálogo, em sequência.
- Pedir permissão do microfone só quando o recurso for usado. Com fone de ouvido, a gravação não capta o áudio do livro.

### 2. Reconhecimento de voz como "prova" do passo 5 (experimental)
O app compara o que você falou com o texto da fala e dá uma nota (0–100%).
- Web Speech API (`ja-JP`) do Chrome no Android: a **voz vai para o servidor do Google** (o texto do livro não sai do app). Avisar e pedir consentimento.
- No shadowing simultâneo o microfone capta o áudio do livro: usar num modo prova com pausa (o áudio toca a fala, para, você repete) ou exigir fone.
- Pode errar com sotaque de estudante: a nota só sugere; quem decide "Consegui" continua sendo você.

### 3. Notificações push (Android)
Lembretes com o app fechado: "Você ainda não treinou hoje" (sequência em risco) e, à noite, "Faltam N min para sua meta".
- Web Push: permissão no app e assinatura guardada no Supabase (`shadow_settings`).
- Agendador no Supabase (pg_cron a cada 15 min + Edge Function): confere quem chegou no horário do lembrete e ainda não treinou.
- Configuração: horário, dias da semana, no máximo 2 avisos por dia. Texto sem conteúdo do livro.
- vite-plugin-pwa: trocar `generateSW` por `injectManifest` (ou `importScripts`) para o service worker tratar `push` e `notificationclick`.

### 4. Ajustes da meta e da trilha
- Dias de treino da semana (folga não quebra a sequência).
- Passadas por passo da trilha ajustáveis (hoje 1 · 2 · 2 · 3 · 2).

## Pendências de configuração (não são código)
- Render: variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` e novo deploy.
- Supabase: rodar `scripts/shadowing/progress.sql` (progresso sincronizado entre aparelhos).
