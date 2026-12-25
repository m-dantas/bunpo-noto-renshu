// Conteúdo do livro できる日本語 初級 em chinês: dicionários { 'texto original em português': '中文' }.
// Um arquivo por arquivo de src/books/shokyu.
import lessons from './lessons'
import drill from './drill'
import sentences from './sentences'
import cues from './cues'
import blanks from './blanks'
import grammar from './grammar'

export default { ...lessons, ...drill, ...sentences, ...cues, ...blanks, ...grammar }
