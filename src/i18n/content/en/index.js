// Conteúdo das lições em inglês: dicionários { 'texto original em português': 'English' }.
// Uma pasta por livro de gramática (src/books/<livro>) e um arquivo por arquivo de src/data.
// Gerados a partir das listas de textos e revisados à mão.
import shokyu from './shokyu/index.js'
import shochukyu from './shochukyu/index.js'
import kanji from './kanji'
import formVerbs from './formVerbs'

export default { ...shokyu, ...shochukyu, ...kanji, ...formVerbs }
