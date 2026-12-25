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

## Estrutura

```
src/
  App.vue                     # layout, menu lateral e navegação entre telas
  books/                      # livros de gramática (um por pasta)
    index.js                  # registro dos livros (BOOKS) e carregamento sob demanda (loadBook)
    shokyu/                   # できる日本語 初級
    shochukyu/                # できる日本語 初中級 (A2–B1)
  components/
    SideMenu.vue              # menu lateral: livros, seletor A1–A2 / A2–B1 e lista das lições
    LessonPage.vue            # "Resumo de gramática" + "Hora de praticar"
    GrammarDrill.vue          # treino de conjugação
    SentenceBuilder.vue       # criar frases (blocos ou escrever)
    KanaInput.vue             # campo com conversão romaji → hiragana/katakana
  data/                       # o que não pertence a um livro de gramática: kanji e verbos extras do 活用
  i18n/                       # interface (locales/) e traduções do conteúdo (content/<idioma>/<livro>/)
  utils/                      # conjugação, romaji → kana, perguntas, rubi (furigana)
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

Endereços que não existem (lição ainda não pronta, parte a mais, caminho desconhecido) levam à lista do livro ou ao início.
O "voltar à lição" de dentro de um treino usa o voltar do navegador quando você veio da lição, para o histórico não acumular idas e vindas.

## Menu no celular

No celular há uma barra fixa no topo (☰ e o lugar onde você está). O menu abre como gaveta com fundo escurecido (toque fora,
no ✕ ou em Esc para fechar). Trocar entre **文法 / 漢字** não fecha a gaveta, porque você ainda vai escolher a lição; ela só
fecha ao escolher uma lição ou ao abrir Início e Treino misto. Ao voltar a um livro, você retorna à lição em que estava.

## Início

A tela inicial (`src/components/HomePage.vue`) apresenta a proposta do app e explica cada menu. Para abri-la, clique em
**文法ノート** no topo do menu lateral. Os números (lições e capítulos prontos) vêm dos dados, então se atualizam sozinhos.

## Livros

O menu lateral tem um seletor de livros (**文法** e **漢字**):

- **わたしの文法ノート** (gramática): dois livros, escolhidos no seletor **A1–A2 / A2–B1** acima da lista de lições.
  O livro escolhido fica salvo no aparelho (vale também para o treino misto). O A1–A2 (初級) tem as lições 1 a 15 prontas, com lacunas e criação de frases; o A2–B1 (初中級) também tem as lições 1 a 15.
  No 初中級, cada lição tem as 2 partes do livro (as スモールトピック, como 1.1 e 1.2), com a gramática que a ポイント一覧 do livro principal (本冊) atribui a cada uma. O caderno わたしの文法ノート complementa: confirma os itens de cada lição e traz as comparações entre usos parecidos (〜たら, 〜そうです, 〜ておきます, 〜られます, 〜ために…), que viram tabelas e lacunas de "qual é este uso?". Explicações, exemplos e exercícios são escritos para este app.
- **漢字 hop! step! jump! 初級I** (kanji): capítulos 0 a 9 do sumário do livro, todos prontos (116 kanji), cada um com
  3 seções (`ch0` a `ch9` em `src/data/kanji.js`). As seções dos capítulos 1 a 9 são um agrupamento próprio do app.

Para ajustar um capítulo de kanji, edite o `chN` dele em `src/data/kanji.js` (cada kanji: `[kanji, significado, kun, on, palavras]`; palavras no formato
`'山田《やまだ》さん=Sr(a). Yamada'`). Os exemplos de palavras são escritos para este app, não copiados do livro.

Treinos de kanji (`KanjiDrill.vue`): kanji → leitura, ler palavras (digitando em romaji), kanji → significado e significado → kanji.

## Treino misto (練習)

O terceiro botão do menu lateral (**練習**) abre o treino misto: escolha um intervalo de lições (ex.: 1 a 5), os tipos de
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
