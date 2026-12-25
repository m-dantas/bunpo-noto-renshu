// Gerado a partir do conteúdo do livro 初中級 (A2–B1). Explicações e exemplos escritos para este app.
// Palavras-chave → frase: [parte (0 ou 1), palavras-chave, frase dividida em blocos por "/", tradução]
import { buildCues } from '../../utils/cues'

const RAW = {
  1: [
    [0, "私・マリア・申す", "私《わたし》は/マリアと/申《もう》します", "Meu nome é Maria."],
    [0, "熱・ある（ので）・休む", "熱《ねつ》が/あるので、/休《やす》みます", "Estou com febre, então vou faltar."],
    [0, "私・運転する（可能）", "私《わたし》は/運転《うんてん》が/できます", "Eu sei dirigir."],
    [0, "旅行（なら）・北海道・いい", "旅行《りょこう》なら、/北海道《ほっかいどう》が/いいですよ", "Se é para viajar, Hokkaido é uma boa."],
    [1, "私・歌う・好き（のが）", "私《わたし》は/歌《うた》を/歌《うた》うのが/好《す》きです", "Eu gosto de cantar."],
    [1, "泳ぐ（可能）・ようになる", "泳《およ》げるように/なりました", "Aprendi a nadar."],
  ],
  2: [
    [0, "この靴・はく（てみる）・いい", "この/靴《くつ》を/はいてみても/いいですか", "Posso experimentar estes sapatos?"],
    [0, "袋・入れる（てもらえませんか）", "袋《ふくろ》に/入《い》れて/もらえませんか", "Poderia colocar numa sacola?"],
    [0, "昨日・食べる（すぎる）", "昨日《きのう》は/食《た》べすぎました", "Ontem comi demais."],
    [0, "この靴・歩く（にくい）", "この/靴《くつ》は/歩《ある》きにくいです", "Estes sapatos são difíceis de andar."],
    [1, "紙・名前・書く（てある）", "紙《かみ》に/名前《なまえ》が/書《か》いてあります", "O nome está escrito no papel."],
    [1, "この言葉・どういう・意味", "この/言葉《ことば》は/どういう/意味《いみ》ですか", "O que significa esta palavra?"],
  ],
  3: [
    [0, "雨・やむ（たら）・出かける", "雨《あめ》が/やんだら、/出《で》かけましょう", "Quando a chuva parar, vamos sair."],
    [0, "来年・結婚する（意向形）・思う", "来年《らいねん》/結婚《けっこん》しようと/思《おも》っています", "Estou pensando em me casar no ano que vem."],
    [0, "夏休み・国・帰る（つもり）", "夏休《なつやす》みに/国《くに》へ/帰《かえ》るつもりです", "Pretendo voltar ao meu país nas férias de verão."],
    [0, "いつ・始まる（か）・知る", "いつ/始《はじ》まるか、/知《し》っていますか", "Você sabe quando começa?"],
    [1, "健康・ために・毎朝・走る", "健康《けんこう》の/ために、/毎朝《まいあさ》/走《はし》っています", "Corro todas as manhãs pela saúde."],
    [1, "どうして・日本・来る（んですか）", "どうして/日本《にほん》に/来《き》たんですか", "Por que você veio ao Japão?"],
  ],
}

export const CUES = buildCues(RAW)
