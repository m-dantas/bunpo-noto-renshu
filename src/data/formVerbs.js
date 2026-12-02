// Verbos extras só para o treino por terminação (活用 · て・た・ない): completam as linhas da tabela
// que quase não têm verbos nas lições (に, び, ぎ, し, き…) e trazem as "pegadinhas" (切る × 着る,
// 入る × 入れる, 言う × いる). [kanji, leitura, grupo, significado em português]
export const FORM_VERBS = [
  // い・ち・り
  ['使う', 'つかう', 'u', 'usar'], ['言う', 'いう', 'u', 'dizer'], ['洗う', 'あらう', 'u', 'lavar'],
  ['手伝う', 'てつだう', 'u', 'ajudar'], ['吸う', 'すう', 'u', 'fumar, inalar'],
  ['立つ', 'たつ', 'u', 'ficar de pé'], ['持つ', 'もつ', 'u', 'segurar, ter'],
  ['乗る', 'のる', 'u', 'embarcar, andar de (veículo)'], ['入る', 'はいる', 'u', 'entrar'], ['知る', 'しる', 'u', 'saber, conhecer'],
  ['切る', 'きる', 'u', 'cortar'], ['取る', 'とる', 'u', 'pegar'], ['撮る', 'とる', 'u', 'fotografar'],
  ['送る', 'おくる', 'u', 'enviar'], ['座る', 'すわる', 'u', 'sentar-se'], ['渡る', 'わたる', 'u', 'atravessar'],
  ['終わる', 'おわる', 'u', 'terminar'], ['分かる', 'わかる', 'u', 'entender'],
  // み・び・に
  ['死ぬ', 'しぬ', 'u', 'morrer'], ['頼む', 'たのむ', 'u', 'pedir (um favor)'],
  ['呼ぶ', 'よぶ', 'u', 'chamar'], ['飛ぶ', 'とぶ', 'u', 'voar'], ['選ぶ', 'えらぶ', 'u', 'escolher'], ['並ぶ', 'ならぶ', 'u', 'fazer fila'],
  // し
  ['貸す', 'かす', 'u', 'emprestar'], ['出す', 'だす', 'u', 'tirar, entregar'], ['押す', 'おす', 'u', 'empurrar, apertar'],
  ['消す', 'けす', 'u', 'apagar, desligar'], ['返す', 'かえす', 'u', 'devolver'],
  // き・ぎ
  ['歩く', 'あるく', 'u', 'andar a pé'], ['置く', 'おく', 'u', 'colocar'], ['着く', 'つく', 'u', 'chegar'],
  ['開く', 'あく', 'u', 'abrir(-se)'], ['泣く', 'なく', 'u', 'chorar'],
  ['急ぐ', 'いそぐ', 'u', 'ter pressa'], ['脱ぐ', 'ぬぐ', 'u', 'tirar (roupa)'],
  // grupo II (vários terminam em い antes de ます: parecem do grupo I)
  ['見せる', 'みせる', 'ru', 'mostrar'], ['開ける', 'あける', 'ru', 'abrir'], ['閉める', 'しめる', 'ru', 'fechar'],
  ['着る', 'きる', 'ru', 'vestir'], ['浴びる', 'あびる', 'ru', 'tomar (banho de chuveiro)'], ['借りる', 'かりる', 'ru', 'pegar emprestado'],
  ['降りる', 'おりる', 'ru', 'descer (de veículo)'], ['いる', 'いる', 'ru', 'estar, existir (seres vivos)'], ['入れる', 'いれる', 'ru', 'colocar dentro'],
  // grupo III
  ['掃除する', 'そうじする', 'irr', 'limpar'], ['洗濯する', 'せんたくする', 'irr', 'lavar roupa'],
]

// Adjetivos extras para o treino por tabela. [kanji, leitura, tipo ('i' | 'na'), significado]
// Os な-adjetivos que terminam em い (きれい, 有名, 嫌い, 得意) são a pegadinha: não viram くない.
export const FORM_ADJ = [
  ['忙しい', 'いそがしい', 'i', 'ocupado'], ['楽しい', 'たのしい', 'i', 'divertido'], ['難しい', 'むずかしい', 'i', 'difícil'],
  ['広い', 'ひろい', 'i', 'amplo, espaçoso'], ['狭い', 'せまい', 'i', 'estreito, apertado'], ['明るい', 'あかるい', 'i', 'claro, alegre'],
  ['暗い', 'くらい', 'i', 'escuro'], ['重い', 'おもい', 'i', 'pesado'], ['軽い', 'かるい', 'i', 'leve'],
  ['痛い', 'いたい', 'i', 'dolorido'], ['甘い', 'あまい', 'i', 'doce'], ['辛い', 'からい', 'i', 'picante'],
  ['古い', 'ふるい', 'i', 'velho (coisa)'], ['低い', 'ひくい', 'i', 'baixo'], ['涼しい', 'すずしい', 'i', 'fresco (clima)'],
  ['悪い', 'わるい', 'i', 'ruim'], ['かわいい', 'かわいい', 'i', 'fofo'], ['かっこいい', 'かっこいい', 'i', 'legal, estiloso'],
  ['簡単', 'かんたん', 'na', 'fácil, simples'], ['大切', 'たいせつ', 'na', 'importante, precioso'], ['暇', 'ひま', 'na', 'livre, desocupado'],
  ['大変', 'たいへん', 'na', 'difícil, trabalhoso'], ['丈夫', 'じょうぶ', 'na', 'resistente'], ['下手', 'へた', 'na', 'ruim em (algo)'],
  ['不便', 'ふべん', 'na', 'inconveniente'], ['安全', 'あんぜん', 'na', 'seguro'], ['危険', 'きけん', 'na', 'perigoso'],
  ['素敵', 'すてき', 'na', 'encantador'], ['大丈夫', 'だいじょうぶ', 'na', 'tudo bem'], ['真面目', 'まじめ', 'na', 'sério, aplicado'],
  ['特別', 'とくべつ', 'na', 'especial'], ['嫌い', 'きらい', 'na', 'não gostar de'], ['得意', 'とくい', 'na', 'ser bom em'],
]
