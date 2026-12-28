// 新しく始めるたびに変わる、家の暮らしと、会いたい猫。言葉はすべて下書き。
// 変わるのは状況だけで、合うかどうかは、いつも聞いた話と猫の癖から決まる。施設で会う時の暮らし（HOMES）と食い違う話題は、変えない
import type { RoomSpot, SpotId } from './rooms.ts'
import type { ApplicantId, CatId, Concern, TopicId } from './types.ts'

/** もう一つの暮らし。drop の話題は心配がなくなり、add の心配が、代わりに増える */
export interface OtherLife {
  answers: Partial<Record<TopicId, string>>
  heard: Partial<Record<TopicId, string>>
  drop: TopicId[]
  add: Record<CatId, Concern | null>
  settled?: Partial<Record<CatId, string>>
  /** 整える心配がなくなった昼の様子 */
  noon?: Partial<Record<CatId, string>>
  spots?: Partial<Record<SpotId, RoomSpot>>
  /** 面会で、家の人がしたこと */
  did?: string
}

const all = (c: Concern): Record<CatId, Concern> => ({ mugi: c, sumi: c, kohaku: c })
const future = (x: Pick<Concern, 'condition' | 'done' | 'insight' | 'report' | 'ongoing'>): Concern => ({ topic: 'future', label: '引受先', cards: ['paper'], clue: 'もしもの時に頼める人がいると、送り出す側も迎える側も落ち着ける', ...x })
const touch = (label: string, x: Pick<Concern, 'insight' | 'report' | 'ongoing' | 'clue'>): Concern => ({ topic: 'contact', label, condition: '触り方を約束する', done: '触り方を約束してもらった', cards: ['reach'], ...x })
const biting = (x: Pick<Concern, 'insight' | 'report' | 'ongoing'>): Concern => ({ topic: 'contact', label: '噛み癖', condition: '手で遊ばせない約束', done: '手で遊ばせない約束をしてもらった', cards: ['reach'], clue: 'こはくは甘えながら噛む。手ではなく、おもちゃで遊ぶ家が合いそう', ...x })

export const OTHER: Record<ApplicantId, OtherLife> = {
  miura: {
    answers: { contact: '猫から来た時だけ触る、と決めています。遊ぶのは羽根で', future: '妹は遠くへ越してしまって。まだ、頼める人がいません' },
    heard: { future: 'もしもの時に頼める人が、まだいないと' },
    drop: ['contact'],
    did: '息子さんが、床に座って、羽根をゆっくり動かした。',
    add: all(future({
      condition: '引受先を決める', done: '引受先を決めてもらった', insight: '猫との暮らしは長い。息子さんが大人になるまで続く。もしもの時に頼める人を、一緒に考えておきたい。',
      report: 'もしもの時のことを、家族で話しました。まだ、頼める人は決まっていません。', ongoing: 'もしもの時に頼む人は、まだ探しています。息子が、友だちの家に聞いて回っています。',
    })),
    settled: { kohaku: '玄関の柵を、息子の友だちも、通るたびに閉めてくれます。こはくは、その手前で待っています。' },
  },
  saeki: {
    answers: { contact: '抱っこして、手でじゃれて遊ぶのが、ずっと夢でした', future: '近くに住む姉が、引き受けると言ってくれました' },
    heard: { contact: '抱っこして、手でじゃれて遊びたいと' },
    drop: ['future'],
    did: '佐伯さんは、うれしそうに両手を伸ばした。',
    add: {
      mugi: touch('抱っこ', { insight: '抱っこが夢だという佐伯さんと、抱っこが苦手なむぎ。先に、触り方を話しておきたい。', report: '帰って抱き上げたら、足を突っ張って逃げられました。少し、落ちこんでいます。', ongoing: '抱っこは、まだ三秒が限界です。床に座って待つと、向こうから来てくれるんですが。', clue: '抱き上げずにいてくれる人のそばなら、むぎは自分から寄っていく' }),
      kohaku: biting({ insight: '手でじゃれて遊んだら、甘えた顔のまま噛む。遊び方を、先に話しておきたい。', report: '手でじゃれていたら、本気で噛まれました。会社で、絆創膏の数を聞かれます。', ongoing: '手を出すと、まだ噛まれます。手で遊びたくなるのを、がまんする毎日です。' }),
      sumi: touch('触り方', { insight: '手を伸ばすと、すみは隠れる。触りたい気持ちを、少し待ってもらいたい。', report: '手を伸ばすたびに、家具の下へ入ってしまいます。急ぎすぎたかもしれません。', ongoing: 'こちらから触るのは、まだ早いようです。手を引っこめて、待つことにしています。', clue: 'すみは、手を出さずに待てる人の隣なら、自分から来る' }),
    },
  },
  mizuno: {
    answers: { home: '前に猫を預かっていました。背の高い棚も、もぐれる箱も、そのままです', future: '姉とは、しばらく話していなくて。頼める人は、まだいません' },
    heard: { future: '頼める人が、まだいないと' },
    drop: ['home'],
    add: all(future({
      condition: '引受先を決める', done: '引受先を決めてもらった', insight: '一人で働く水野さんに、もしもの時に頼める人がいてほしい。一緒に考えておきたい。',
      report: '頼める人を考えて、紙に名前を書きました。まだ、誰にも電話はしていません。', ongoing: '頼む人は、まだ決めていません。姉に手紙を書いて、出せずにいます。',
    })),
    noon: { sumi: '呼び鈴が鳴った。すみは、前からある箱にもぐって、しばらくして顔を出した。' },
    spots: { window: { name: '窓辺', note: '背の高い棚がある。上から、外が見える' }, corner: { name: '本棚の横', note: '前に預かった猫の箱が、置いてある' } },
  },
  noda: {
    answers: { home: '前の猫も、家の中だけで暮らしておりました。戸には、今も網を張っております', contact: '猫は、膝に抱いて過ごすものだと思っておりました', future: '娘が、二つ返事で引き受けてくれました' },
    heard: { contact: '膝に抱いて過ごしたいと' },
    drop: ['home', 'future'],
    did: '野田さん夫婦は、膝に抱こうと、両手を伸ばした。',
    add: {
      mugi: touch('抱っこ', { insight: '膝に抱いて過ごしたい二人と、抱っこが苦手なむぎ。先に、触り方を話しておきたい。', report: '膝にのせますと、足を突っ張って降りてしまいます。前の猫とは、違うものですね。', ongoing: '膝には、まだ来てくれません。抱き上げては逃げられ、二人で笑っております。', clue: '抱き上げずにいてくれる人のそばなら、むぎは自分から寄っていく' }),
      kohaku: biting({ insight: '膝に抱いたら、甘えた顔のまま噛む。手で遊ばせない約束がいる。', report: '膝にのせましたら、甘えた顔で噛まれました。前の猫は、噛まない子でしたので。', ongoing: '手を噛む癖は、まだ続いております。膝掛けを、厚い物に替えました。' }),
      sumi: touch('触り方', { insight: '手を伸ばすと、すみは隠れる。膝に来るのを、待ってもらいたい。', report: '抱こうとしますと、たんすの裏へ入ってしまいます。嫌われたかと、家内が気にしております。', ongoing: 'まだ、膝には遠いようです。手を出さずにいる日は、近くまで来ております。', clue: 'すみは、手を出さずに待てる人の隣なら、自分から来る' }),
    },
    settled: { mugi: '抱くのは、やめました。隣に座布団を置きましたら、自分から来て座るようになりました。' },
    noon: { mugi: '二人が立つと、むぎも立つ。庭へ出る戸の網の前まで、三人で行って、戻ってきた。' },
    spots: { window: { name: '庭へ出る戸の前', note: '日がよく入る', heard: { topic: 'home', text: '戸には、網が張ってある' } } },
  },
  kataoka: {
    answers: { home: '空き部屋に、もぐれる箱も、低い棚も、そのまま残してあります', contact: 'うちの子で慣れています。手は、匂いを嗅いでもらってからです', future: '息子は遠くにいて。まだ、話していないんです' },
    heard: { future: '息子さんには、まだ話していないと' },
    drop: ['home', 'contact'],
    add: all(future({
      condition: '引受先を決める', done: '引受先を決めてもらった', insight: '猫との暮らしは長い。もう一匹増えるなら、頼める人を先に決めておきたい。',
      report: '息子に電話をしたんですが、猫の話だけで、長くなってしまって。頼むのは、まだです。', ongoing: '息子には、まだ頼めていません。写真を送ると、返事は早いんですけど。',
    })),
    spots: { rug: { name: '空き部屋の真ん中', note: '戸を閉めれば、静かな部屋', heard: { topic: 'home', text: '箱と棚は、前のまま' } } },
  },
}

/** 会いたい猫が変わった時の言葉。書いていない猫は、初めからの言葉を使う */
export interface Wish { form: string; greeting?: string; wishGone: string; lapse?: string }
export const WISHES: Record<ApplicantId, Partial<Record<CatId, Wish>>> = {
  miura: {
    sumi: { form: '写真のすみを見て、息子が「この子がいい」と言いました。家族で何度も話し合って、決めました。', wishGone: '「そうですか、すみは……。ほかの子にも、会ってみたいです」', lapse: '三浦さんから電話があった。「今回は、いったん家族で考え直します。すみちゃんに、よろしく」' },
    kohaku: { form: '写真のこはくを見て、息子が「この子がいい」と言いました。家族で何度も話し合って、決めました。', wishGone: '「そうですか、こはくは……。ほかの子にも、会ってみたいです」', lapse: '三浦さんから電話があった。「今回は、いったん家族で考え直します。こはくちゃんに、よろしく」' },
  },
  saeki: {
    mugi: { form: 'むぎが人のあとをついて歩く動画を、毎晩見ています。猫と暮らすのは初めてです。分からないことは、聞くつもりです。', wishGone: '「ああ……。いえ、行き先があるなら、よかったです。ほかの子の話も聞かせてください」' },
    sumi: { form: 'すみの写真を、机に置いています。猫と暮らすのは初めてです。分からないことは、聞くつもりです。', wishGone: '「ああ……。いえ、行き先があるなら、よかったです。ほかの子の話も聞かせてください」' },
  },
  mizuno: {
    mugi: { form: 'むぎの写真が、どれも撮る人を見上げているのが気になりました。人の近くが好きな子なのだと思います。', greeting: '「写真で、全部こちらを見ていたので」', wishGone: '「そうですか。……ほかの子のことも、聞かせてもらえますか」' },
    kohaku: { form: 'こはくの写真が、どれも少しぶれているのが気になりました。よく動く子なのだと思います。', greeting: '「写真で、一枚も止まっていなかったので」', wishGone: '「そうですか。……ほかの子のことも、聞かせてもらえますか」' },
  },
  noda: {
    mugi: { form: '前の猫を見送って、三年になります。むぎさんの茶色のしまが、よく似ておりました。', wishGone: '「それは何よりです。ほかの猫さんにも、会わせていただけますか」' },
    sumi: { form: '前の猫を見送って、三年になります。すみさんの黒い背中が、よく似ておりました。', wishGone: '「それは何よりです。ほかの猫さんにも、会わせていただけますか」' },
  },
  kataoka: {
    sumi: { form: '二匹で暮らしていた猫の、一匹を去年見送りました。残ったうちの子と、もう一匹。すみちゃんなら、と思いました。', wishGone: '「すみちゃん、決まったんですね。よかった。……ほかの子とも、うちの子はやっていけるでしょうか」' },
    kohaku: { form: '二匹で暮らしていた猫の、一匹を去年見送りました。残ったうちの子と、もう一匹。こはくちゃんなら、と思いました。', wishGone: '「こはくちゃん、決まったんですね。よかった。……ほかの子とも、うちの子はやっていけるでしょうか」' },
  },
}
