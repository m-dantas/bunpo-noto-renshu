// Conteúdo das lições em chinês tradicional (Taiwan), gerados do simplificado com OpenCC (cn → twp): dicionários { 'texto original em português': '中文' }.
// Uma pasta por livro de gramática (src/books/<livro>) e um arquivo por arquivo de src/data.
// Gerados a partir das listas de textos e revisados à mão.
import shokyu from './shokyu/index.js'
import shochukyu from './shochukyu/index.js'
import kanji from './kanji'
import formVerbs from './formVerbs'

export default { ...shokyu, ...shochukyu, ...kanji, ...formVerbs }
