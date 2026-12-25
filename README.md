# わたしの文法ノート · treino de gramática (Vue 3 + Vite)

Treino interativo baseado nos cadernos *Watashi no Bunpō Nōto* da série *Dekiru Nihongo*.
Livros de gramática: **A1–A2** (できる日本語 初級, lições 1 a 15 prontas) e **A2–B1** (できる日本語 初中級, lições 1 a 15 prontas).

## Como rodar

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm run build    # gera a pasta dist/
```

## PWA (instalar e usar offline)

O app é uma PWA (`vite-plugin-pwa`): depois do primeiro acesso funciona sem internet e pode ser instalado.

```bash
npm install
npm run build && npm run preview   # o service worker só existe no build
```

Abra o endereço do `preview` e, no Chrome/Edge, use o ícone de instalar na barra de endereço
(no celular: menu → "Instalar app" / "Adicionar à tela inicial"). Para publicar, hospede a pasta `dist/` com **HTTPS**
(Netlify, Vercel, Cloudflare Pages, GitHub Pages...). Se ficar em um subcaminho, defina `base` em `vite.config.js`.

- Nome, cores e ícones: `manifest` em `vite.config.js` e a pasta `public/`.
- Seu progresso (recorde de sequência) fica no `localStorage` do aparelho.

Ideias para depois: [BACKLOG.md](BACKLOG.md).

## Estrutura

```
src/
  App.vue                     # layout (barra do topo, breadcrumb, título) e navegação entre telas
  books/                      # livros de gramática (um por pasta)
    index.js                  # registro dos livros (BOOKS) e carregamento sob demanda (loadBook)
    shokyu/                   # できる日本語 初級
    shochukyu/                # できる日本語 初中級 (A2–B1)
  components/
    AppBar.vue                # barra do topo: conta (entrar/sair) e idioma
    Crumbs.vue                # breadcrumb (Início › 文法 · A2–B1 › 第8課 › …)
    CardGrid.vue              # grade de cartões usada no início e nas listas de lições/capítulos
    NewsBanner.vue            # aviso de novidade no início (uma por vez, some ao fechar)
    ShadowPage.vue            # 影読 Shadowing: login, lista de sections e guia
    ShadowPlayer.vue          # player de uma section (velocidade, repetir, pausa, passos 1–5)
    ShadowGuide.vue           # "Como usar": o método do livro
    ShadowProgress.vue        # meu progresso: meta, sequência, calendário, sections
    LessonPage.vue            # "Resumo de gramática" + "Hora de praticar"
    GrammarDrill.vue          # treino de conjugação
    SentenceBuilder.vue       # criar frases (blocos ou escrever)
    KanaInput.vue             # campo com conversão romaji → hiragana/katakana
  data/                       # o que não pertence a um livro de gramática: kanji e verbos extras do 活用
  i18n/                       # interface (locales/) e traduções do conteúdo (content/<idioma>/<livro>/)
  shadowing/store.js          # login e leitura do bucket privado no Supabase
  shadowing/progress.js       # progresso do shadowing (aparelho + Supabase)
  shadowing/push.js           # lembretes: inscrição Web Push do aparelho
public/push-sw.js             # service worker: mostra o lembrete e abre o app ao tocar
supabase/functions/shadow-push/  # Edge Function que envia os lembretes (8h e 20h)
  utils/                      # conjugação, romaji → kana, perguntas, rubi (furigana)
scripts/shadowing/            # ferramentas do conteúdo do shadowing (rodam só no seu computador)
```

## Rotas (endereços)

Cada tela tem um endereço (vue-router em modo hash, `src/router.js`): o botão voltar do celular volta de tela, recarregar
continua no mesmo lugar e dá para guardar ou mandar o link de uma lição. Não há `<RouterView>`: o `App.vue` lê a rota e
mostra a tela certa. O modo hash (`/#/…`) funciona em qualquer hospedagem e não precisa de configuração no PWA.

| Endereço | Tela |
|---|---|
| `#/` | início |
| `#/a1-a2`, `#/a2-b1` | lista de lições do livro (o livro do link passa a ser o livro salvo) |
| `#/a1-a2/8`, `#/a1-a2/8/p2`, `#/a1-a2/8/all` | lição: parte 1, parte 2, tudo |
| `#/a1-a2/8/p2/drill` | treino da parte (`drill`, `build`, `cue`, `num`) |
| `#/kanji/3`, `#/kanji/3/s2`, `#/kanji/3/s2/reading` | capítulo de kanji, seção e treino |
| `#/katsuyo`, `#/katsuyo/form`, `#/katsuyo/rules` | 活用: treino, por tabela, regras |
| `#/renshu` | treino misto |
| `#/shadowing`, `#/shadowing/1/3` | 影読 Shadowing (com login): lista e section 3 da unit 1 |
| `#/shadowing/progress` | meu progresso no shadowing |

Endereços que não existem (lição ainda não pronta, parte a mais, caminho desconhecido) levam à lista do livro ou ao início.
O "voltar à lição" de dentro de um treino usa o voltar do navegador quando você veio da lição, para o histórico não acumular idas e vindas.

## Navegação

Não há menu lateral. No topo fica uma barra fixa com a conta à esquerda (👤: Visitante → Entrar, ou o e-mail → Sair)
e o idioma à direita (**文A PT**). Abaixo, o breadcrumb mostra onde você está (Início › 文法 · A2–B1 › 第8課 › …) e cada
nível é um link. O início e as listas (lições, capítulos de kanji, sections do shadowing) usam os mesmos cartões
(`CardGrid.vue`); a lista de lições tem o seletor **A1–A2 / A2–B1**, e a última lição aberta fica destacada.

Idiomas: português (original e reserva), inglês, espanhol, chinês simplificado e tradicional (`src/i18n/index.js`).
Cada idioma tem a interface (`locales/<idioma>.js`) e os dicionários do conteúdo das lições (`content/<idioma>/`),
baixados só quando o idioma é escolhido. Os textos do shadowing não são traduzidos para o espanhol: a área é pessoal
e usa o português.

## Início

No topo do início fica o aviso de novidade (`NewsBanner.vue`): uma novidade por vez, com `id` e data de validade;
fechado, não volta naquele aparelho. Trocar o `id` faz um aviso novo aparecer para todos.

A tela inicial (`src/components/HomePage.vue`) apresenta a proposta do app e tem cartões para cada área: Gramática
(os livros, 活用 e 練習), Kanji e 影読 Shadowing (com 🔒 quando você não está logado). Os números (lições e capítulos
prontos) vêm dos dados, então se atualizam sozinhos.

## Shadowing (área privada)

O conteúdo do livro *Shadowing 初中級* tem direitos autorais, então **nada dele fica no repositório nem no build**.
Textos (JSON) e áudios (MP3) ficam num bucket **privado** do Supabase (`shadowing`), e uma regra
(`scripts/shadowing/supabase.sql`) só deixa um usuário ler. O app baixa o conteúdo depois do login
(`src/shadowing/store.js`, com o supabase-js carregado sob demanda); os MP3 usam links temporários (2 h).

- Variáveis do build: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (chave publicável; veja `.env.example`).
  Sem elas, o cartão do shadowing não aparece.
- Player: toca diálogo a diálogo ou fala a fala, velocidade, repetir, pausa para repetir, esconder japonês/furigana/tradução,
  notas e o seletor **Passo 1–5** (o método do livro), que ajusta os controles.
- Progresso (`src/shadowing/progress.js`, tela `#/shadowing/progress`): o player registra sozinho o tempo de treino
  (tocando ou na pausa para repetir) e as **passadas** (tocar uma section inteira = 1; cada fala ouvida vale
  1/nº de falas). Meta diária em minutos (padrão 10, como o livro), sequência de dias, calendário de 12 semanas e sugestão do dia.
- Trilha dos 5 passos: cada section pede 1 · 2 · 2 · 3 · 2 passadas nos passos 1 a 5 (`REQ`). A passada só conta para o
  passo se os controles batem com ele (`stepOk`: o passo 5, por exemplo, exige o japonês escondido e 1×). Nos passos 3 a 5,
  ao fim da passada o app pergunta "Travei / Quase / Consegui" e só "Consegui" conta; "Travei" num passo concluído o reabre.
  Os diálogos em que você travou ficam marcados como difíceis (destaque e "Treinar só os difíceis"). Os 5 passos completos
  deixam a section dominada (também dá para marcar à mão). A trilha fica em `shadow_state` (sem tabela nova). Grava no aparelho
  e sincroniza com o Supabase (tabelas de `scripts/shadowing/progress.sql`, cada linha só do dono); sem as tabelas,
  fica só no aparelho. O início e a lista de sections mostram o aviso do dia ("Você ainda não treinou hoje").
- Lembretes (Web Push, Android/Chrome): ativados em "Meu progresso", por aparelho. Às **8h e às 20h** (no fuso do aparelho),
  só se a meta do dia ainda não foi batida: de manhã, a meta e a sequência; à noite, "Você ainda não treinou hoje" ou quanto falta.
  O aparelho se inscreve (`src/shadowing/push.js`) e a inscrição vai para a tabela `shadow_push`; o pg_cron do Supabase chama
  de hora em hora a Edge Function `supabase/functions/shadow-push/index.ts` (sem dependências: VAPID e criptografia com Web Crypto),
  que manda o aviso a quem está nas 8h ou 20h locais. O service worker do PWA mostra o aviso (`public/push-sw.js`, via
  `workbox.importScripts`). Só funciona no app publicado (ou `npm run build && npm run preview`): em desenvolvimento não há service worker.
  Configuração, uma vez:
  1. `node scripts/shadowing/push-keys.mjs <pasta de dados>`: gera as chaves VAPID e o `CRON_SECRET` no `.env` da pasta de dados
     (privados) e o `push-setup.sql` preenchido; mostra só a chave pública.
  2. Supabase → SQL Editor: rodar `push-setup.sql` (tabela, regra "só o dono", pg_cron e pg_net).
  3. Supabase → Edge Functions: criar `shadow-push` com o conteúdo de `index.ts`, **sem** "Verify JWT" (o cron entra pelo
     `x-cron-secret`; o teste do app confere o login dentro da função). Em Secrets: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
     `VAPID_SUBJECT` e `CRON_SECRET`, copiados do `.env` da pasta de dados.
  4. Build: `VITE_VAPID_PUBLIC_KEY` (a chave pública) no `.env.local` e no Render.
- Ferramentas (`scripts/shadowing/shadowing.py`, rodam na pasta privada de dados, fora do repositório):
  `render` (páginas do PDF em PNG), `build` (transcrição em texto compacto → JSON), `check` (valida furigana, ordem, notas), `sync` (tempos das falas no MP3),
  `review` (página local de revisão), `setup` (cria o bucket) e `upload` (envia JSON, áudios, notas, guia e índice).
  A chave secreta do Supabase fica só no `.env` da pasta de dados.

## Livros

- **わたしの文法ノート** (gramática): dois livros, escolhidos no seletor **A1–A2 / A2–B1** acima da lista de lições.
  O livro escolhido fica salvo no aparelho (vale também para o treino misto). O A1–A2 (初級) tem as lições 1 a 15 prontas, com lacunas e criação de frases; o A2–B1 (初中級) também tem as lições 1 a 15.
  No 初中級, cada lição tem as 2 partes do livro (as スモールトピック, como 1.1 e 1.2), com a gramática que a ポイント一覧 do livro principal (本冊) atribui a cada uma. O caderno わたしの文法ノート complementa: confirma os itens de cada lição e traz as comparações entre usos parecidos (〜たら, 〜そうです, 〜ておきます, 〜られます, 〜ために…), que viram tabelas e lacunas de "qual é este uso?". Explicações, exemplos e exercícios são escritos para este app.
- **漢字 hop! step! jump! 初級I** (kanji): capítulos 0 a 9 do sumário do livro, todos prontos (116 kanji), cada um com
  3 seções (`ch0` a `ch9` em `src/data/kanji.js`). As seções dos capítulos 1 a 9 são um agrupamento próprio do app.

Para ajustar um capítulo de kanji, edite o `chN` dele em `src/data/kanji.js` (cada kanji: `[kanji, significado, kun, on, palavras]`; palavras no formato
`'山田《やまだ》さん=Sr(a). Yamada'`). Os exemplos de palavras são escritos para este app, não copiados do livro.

Treinos de kanji (`KanjiDrill.vue`): kanji → leitura, ler palavras (digitando em romaji), kanji → significado e significado → kanji.

## Treino misto (練習)

O cartão **練習** do início abre o treino misto: escolha um intervalo de lições (ex.: 1 a 5), os tipos de
exercício (conjugar digitando, traduzir frase digitando, completar a lacuna) e a quantidade de questões. Ao final há o
resultado por lição, a lista do que errou e o botão para refazer só os erros. O código está em `src/components/PracticeMix.vue`
e usa os mesmos dados dos treinos por lição (`blanks.js`, `sentences.js`, `drillConfig.js`). Cada sessão usa um livro só,
escolhido no topo da configuração.

## Partes de cada lição

Cada lição é dividida em partes, como no livro: **3** no A1–A2 (títulos do caderno) e **2** no A2–B1 (as スモールトピック). O número fica em `parts`, no registro `src/books/index.js` (a rota usa para recusar partes que não existem). As partes aparecem em abas na página da lição; ao escolher uma, os treinos praticam só ela. Os arquivos abaixo existem em cada pasta de livro (`src/books/<livro>/`):

- `grammar.js`: resumo de gramática, uma entrada por parte.
- `sentences.js`: cada frase tem `t` (índice da parte, de 0 a 2).
- `blanks.js`: exercícios de completar a lacuna, `[parte, frase com ＿, alternativas, resposta, tradução, explicação]`.
- `cues.js`: exercícios "Palavras-chave → frase" (`[parte, palavras, frase em blocos separados por /, tradução]`, com furigana `漢字《かんじ》`).
- `numbers.js`: quais categorias de números e contadores cada lição/parte treina. O motor de leitura (歳, 月日, 時分, 円, 階, 枚, 人, 匹, 回, 冊, 本, 杯, 時間) fica em `src/utils/numbers.js`.
- `drillConfig.js`: o que cada parte mistura em "Treinar a gramática" (conjugação e/ou lacuna; `conj` pode ser um texto ou uma lista de tipos) e, em `GEN`, as lições que usam um gerador de questões especial.
- `index.js`: junta tudo isso num objeto só, carregado quando o livro é aberto.

`src/components/ExtraDrill.vue` é a tela dos treinos de números e palavras-chave (também disponíveis como tipos no treino misto).
Nenhum componente conhece números de lição: o que muda de lição para lição está na configuração do livro, lida por `src/utils/drillSetup.js`.

## Adicionar uma nova lição

Tudo dentro da pasta do livro (`src/books/<livro>/`), no mesmo formato nos dois livros.

1. `lessons.js`: o título da lição em `LESSONS` e o número em `READY`.
2. `grammar.js`: a lição com o número de partes do livro (`parts`).
3. `sentences.js`, `blanks.js` e `drillConfig.js`: frases (`c` = blocos `[kanji, leitura]`), lacunas e configuração por parte. Opcionais: `cues.js` e `numbers.js`.
4. Traduções: os textos em português do conteúdo, em `src/i18n/content/<idioma>/<livro>/`.
5. Se a lição precisar de um treino de conjugação próprio, crie o gerador em `src/utils/questions.js` (registre em `GENS`),
   as opções dele em `GEN_UI` (`src/utils/drillSetup.js`) e aponte a lição para ele em `GEN`, no `drillConfig.js` do livro.
   Uma forma nova que só precisa de "verbo → forma" entra mais fácil: uma linha em `FV` e um tipo em `KIND_FORMS` (`src/utils/questions.js`),
   com a descrição em `gen.fv.<forma>` nos idiomas. O 初中級 já tem as formas potencial, volitiva, ば, passiva, causativa,
   causativa-passiva e imperativa (`src/utils/conjugation.js`) e os tipos das 15 lições.

## Adicionar um livro

1. Crie `src/books/<id>/lessons.js` e `src/books/<id>/index.js` (veja `shochukyu/`).
2. Registre o livro em `BOOKS` (`src/books/index.js`): `id`, nome curto do seletor, título e `load`.
3. Crie `src/i18n/content/<idioma>/<id>/index.js` e importe-o em `src/i18n/content/<idioma>/index.js`.

## Páginas de revisão

Cada livro pode ter uma página de revisão própria: uma página estática em `public/revisao/<slug>/index.html`, fora do
app Vue. Para ligar, preencha `review` no livro em `BOOKS` (`{ href: 'revisao/<slug>/index.html', lessons: '4–13' }`, com o `index.html` explícito: no `npm run dev` o endereço da pasta abre o app, não a página): o link
aparece no menu 文法 só quando esse livro está selecionado. Hoje só o A1–A2 tem revisão (lições 4–13).
O endereço antigo `/revisao/` redireciona para a revisão do A1–A2.

Furigana nos textos: escreva `漢字《かんじ》` e o componente converte em `<ruby>`.
