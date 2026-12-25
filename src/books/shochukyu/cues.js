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
  4: [
    [0, "病院・行く（たい）・どこ・いい", "病院《びょういん》に/行《い》きたいんですが、/どこが/いいですか", "Eu queria ir a um hospital; qual é bom?"],
    [0, "自転車・どこ・止める（たらいい）", "自転車《じてんしゃ》は/どこに/止《と》めたら/いいですか", "Onde eu devo estacionar a bicicleta?"],
    [1, "階段・上る（と）・右・トイレ", "階段《かいだん》を/上《のぼ》ると、/右《みぎ》に/トイレが/あります", "Subindo a escada, o banheiro fica à direita."],
    [1, "3階・じゃなくて・4階", "3階《さんがい》じゃなくて、/4階《よんかい》です", "Não é no 3º andar, é no 4º."],
  ],
  5: [
    [0, "バス・かばん・忘れる（てしまう）", "バスに/かばんを/忘《わす》れて/しまいました", "Acabei esquecendo a bolsa no ônibus."],
    [0, "買い物・する（たあとで）・財布・ない", "買《か》い物《もの》を/したあとで、/財布《さいふ》が/ないのに/気《き》がつきました", "Depois de fazer compras, percebi que estava sem a carteira."],
    [1, "道・教える（ていただけませんか）", "道《みち》を/教《おし》えて/いただけませんか", "O senhor poderia me ensinar o caminho?"],
    [1, "ホーム・着く（たら）・電車・出る", "ホームに/着《つ》いたら、/電車《でんしゃ》は/もう/出《で》ていました", "Quando cheguei à plataforma, o trem já tinha saído."],
  ],
  6: [
    [0, "旅行・何で・行く（ましょうか）", "旅行《りょこう》は/何《なに》で/行《い》きましょうか", "Vamos viajar de quê?"],
    [0, "新幹線・速い（し）・便利・新幹線にする", "新幹線《しんかんせん》は/速《はや》いし、/便利《べんり》だし、/新幹線《しんかんせん》に/しましょう", "O trem-bala é rápido e prático; vamos de trem-bala."],
    [1, "地図・印刷する（ておく）", "地図《ちず》を/印刷《いんさつ》して/おきます", "Vou imprimir o mapa antes."],
    [1, "週末・道・込む（そうです）", "週末《しゅうまつ》は/道《みち》が/込《こ》みそうです", "Parece que as estradas vão estar cheias no fim de semana."],
  ],
  7: [
    [0, "奥さん・どんな料理・作る（おVになる）", "奥《おく》さんは/どんな/料理《りょうり》を/お作《つく》りに/なりますか", "Que pratos a sua esposa prepara?"],
    [0, "写真・見せる（おVする）", "国《くに》の/写真《しゃしん》を/お見《み》せします", "Vou lhe mostrar fotos do meu país."],
    [1, "火・強い（くする）", "火《ひ》を/強《つよ》く/してください", "Aumente o fogo, por favor."],
    [1, "子ども・寝る（ている間に）・料理・作る", "子《こ》どもが/寝《ね》ている間《あいだ》に、/料理《りょうり》を/作《つく》ります", "Enquanto as crianças dormem, eu cozinho."],
  ],
  8: [
    [0, "隣の人・野菜・くれる（てくれる）・送る", "隣《となり》の人《ひと》が/野菜《やさい》を/送《おく》って/くれました", "O vizinho me mandou legumes."],
    [0, "先生・推薦状・書く（てもらう）", "先生《せんせい》に/推薦状《すいせんじょう》を/書《か》いて/もらいました", "O professor escreveu uma carta de recomendação para mim."],
    [1, "部長・家・招待する（ていただく）", "部長《ぶちょう》に/家《いえ》に/招待《しょうたい》して/いただきました", "O gerente me convidou para a casa dele."],
    [1, "先生・アドバイス・くださる", "先生《せんせい》が/アドバイスを/くださいました", "O professor me deu um conselho."],
  ],
  9: [
    [0, "遅れる（ないように）・早く・家・出る", "遅《おく》れないように、/早《はや》く/家《いえ》を/出《で》ます", "Saio cedo de casa para não me atrasar."],
    [0, "わからない（ば）・店長・聞く", "わからなければ、/店長《てんちょう》に/聞《き》いてください", "Se não souber, pergunte ao gerente da loja."],
    [1, "コップ・倒れる（そうです）", "あっ、/コップが/倒《たお》れそうです", "Ah, o copo vai cair!"],
    [1, "窓・開ける（ておく）・ください", "暑《あつ》いので、/窓《まど》は/開《あ》けて/おいてください", "Está quente; deixe a janela aberta."],
  ],
  10: [
    [0, "カラス・帽子・取る（受身）", "カラスに/帽子《ぼうし》を/取《と》られました", "Um corvo pegou meu chapéu."],
    [0, "約束した（のに）・友達・来ない", "約束《やくそく》したのに、/友達《ともだち》が/来《き》ません", "Combinamos, mas meu amigo não vem."],
    [1, "この絵・ピカソ・描く（によって・受身）", "この/絵《え》は/ピカソによって/描《か》かれました", "Este quadro foi pintado por Picasso."],
    [1, "あの山・富士山（みたい）", "あの/山《やま》は/富士山《ふじさん》みたいですね", "Aquela montanha parece o Monte Fuji."],
  ],
  11: [
    [0, "日本・来る（てから）・早く・寝る（ようになる）", "日本《にほん》に/来《き》てから、/早《はや》く/寝《ね》るように/なりました", "Depois que vim ao Japão, passei a dormir cedo."],
    [0, "先週・始める（たばかり）・まだ・下手", "先週《せんしゅう》/始《はじ》めたばかりなので、/まだ/下手《へた》です", "Comecei semana passada, então ainda sou ruim."],
    [1, "水・飲む（ながら）・休む", "水《みず》を/飲《の》みながら、/休《やす》みましょう", "Vamos descansar bebendo água."],
    [1, "田中さん・遅れる・言う（ていました）", "田中《たなか》さんは/少《すこ》し/遅《おく》れると/言《い》っていました", "O Tanaka disse que vai se atrasar um pouco."],
  ],
  12: [
    [0, "朝ごはん・食べる（ないで）・会社・来る", "朝《あさ》ごはんを/食《た》べないで/会社《かいしゃ》に/来《き》ました", "Vim para o trabalho sem tomar café da manhã."],
    [0, "コーヒー・5杯・飲む（も）", "今日《きょう》は/コーヒーを/5杯《ごはい》も/飲《の》みました", "Hoje tomei cinco xícaras de café!"],
    [1, "寝る前・スマホ・見る（ないようにしている）", "寝《ね》る前《まえ》は/スマホを/見《み》ないように/しています", "Procuro não olhar o celular antes de dormir."],
    [1, "来月・ヨガ・始める（ことにする）", "来月《らいげつ》から/ヨガを/始《はじ》めることにしました", "Decidi começar ioga no mês que vem."],
  ],
  13: [
    [0, "母親・子ども・ピアノ・習う（使役）", "母親《ははおや》が/子《こ》どもに/ピアノを/習《なら》わせています", "A mãe faz o filho aprender piano."],
    [0, "子どもたち・ゲーム・する（のを見た）", "子《こ》どもたちが/公園《こうえん》で/ゲームを/しているのを/見《み》ました", "Vi crianças jogando videogame no parque."],
    [1, "小学生・毎日・漢字・書く（使役受身）", "小学生《しょうがくせい》のころ、/毎日《まいにち》/漢字《かんじ》を/書《か》かされました", "No primário, eu era obrigado a escrever kanji todo dia."],
    [1, "両親・好きな仕事・選ぶ（させてくれた）", "両親《りょうしん》は/好《す》きな/仕事《しごと》を/選《えら》ばせてくれました", "Meus pais me deixaram escolher o trabalho que eu queria."],
  ],
  14: [
    [0, "お年玉・お正月・子ども・あげるお金（というのは）", "お年玉《としだま》というのは、/お正月《しょうがつ》に/子《こ》どもに/あげるお金《かね》です", "Otoshidama é o dinheiro dado às crianças no Ano-Novo."],
    [0, "この寺・願い・かなう（と言われている）", "この/お寺《てら》に/お願《ねが》いすると、/願《ねが》いがかなうと/言《い》われています", "Dizem que, se você fizer um pedido neste templo, ele se realiza."],
    [1, "友達・誕生日・何・あげる（ようかな）", "友達《ともだち》の/誕生日《たんじょうび》に/何《なに》を/あげようかなあ", "O que será que eu dou de aniversário para meu amigo?"],
    [1, "4・あげない・死・同じ発音（からです）", "4つの物《もの》は/あげません。/「死《し》」と/同《おな》じ/発音《はつおん》だからです", "Não se dão coisas em quatro. É porque tem a mesma pronúncia de “morte”."],
  ],
  15: [
    [0, "日本語・英語・話せる（だけじゃなくて）", "日本語《にほんご》だけじゃなくて、/英語《えいご》も/話《はな》せます", "Falo não só japonês, mas também inglês."],
    [0, "あの店・ラーメン・おいしい（んだって）", "あの/店《みせ》の/ラーメン、/おいしいんだって", "Dizem que o lámen daquela loja é gostoso."],
    [1, "スマホ・使う人・増える（てきた）", "スマホを/使《つか》う人《ひと》が/増《ふ》えて/きました", "O número de pessoas que usam smartphone vem aumentando."],
    [1, "雨・少ない（ために）・野菜・高い", "雨《あめ》が/少《すく》ないために、/野菜《やさい》が/高《たか》くなっています", "Por chover pouco, os legumes estão ficando caros."],
  ],
}

export const CUES = buildCues(RAW)
