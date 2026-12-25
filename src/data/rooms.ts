// 相手の家を整える遊び。場所の説明と一日の様子は、すべて下書き
import type { ApplicantId, CatId, TopicId } from './types.ts'

export type GoodsId = 'fence' | 'den' | 'bed' | 'tower' | 'bowl'
export type SpotId = 'door' | 'window' | 'corner' | 'path' | 'rug'
export type Part = 'morning' | 'noon' | 'night'
export type Layout = Partial<Record<GoodsId, SpotId>>

export const GOODS_IDS: GoodsId[] = ['fence', 'den', 'bed', 'tower', 'bowl']
export const SPOT_IDS: SpotId[] = ['door', 'path', 'rug', 'window', 'corner']
/** 車に積める数と、帰る前に置き直せる回数 */
export const CARRY = 3
export const REDO = 1

export const GOODS: Record<GoodsId, { name: string; note: string }> = {
  fence: { name: '柵', note: '通ってほしくない所を、ゆるく仕切る' },
  den: { name: '隠れ箱', note: '布を掛けた箱。中は暗い' },
  bed: { name: '寝床', note: 'ふちに、あごをのせられる' },
  tower: { name: '小さな塔', note: '登って、降りられる' },
  bowl: { name: 'ごはんの皿', note: '持っていかなければ、家の人が食卓のそばに置く' },
}

export interface RoomSpot {
  name: string
  note: string
  /** その話題を面談で聞いていると、足して見せる */
  heard?: { topic: TopicId; text: string }
}
/** calm は、物音や人通りの少ない場所 */
export const ROOMS_OF: Record<ApplicantId, { calm: SpotId[]; spots: Record<SpotId, RoomSpot> }> = {
  miura: { calm: ['corner'], spots: {
    door: { name: '玄関の前', note: '靴が三人ぶん並んでいる', heard: { topic: 'home', text: '戸は、よく開けっぱなしになる' } },
    path: { name: '玄関へ続く廊下', note: '子どもが、一日に何度も走る' },
    rug: { name: '居間の真ん中', note: '家族がいつも集まる', heard: { topic: 'household', text: '友だちも、よく来る' } },
    window: { name: '窓辺', note: '日が入る。外の道を、子どもが通る' },
    corner: { name: 'たんすの横', note: '家の中では、いちばん静か' },
  } },
  saeki: { calm: ['corner', 'window', 'rug'], spots: {
    door: { name: '玄関の前', note: '廊下の足音が聞こえる' },
    path: { name: '台所の通り道', note: '朝は、ここを急いで通る' },
    rug: { name: 'ソファの前', note: '帰ってから寝るまで、ここにいる', heard: { topic: 'absent', text: '平日の昼は、だれもいない' } },
    window: { name: '窓辺', note: '三階で、空がよく見える', heard: { topic: 'home', text: '柵は、もう付けてある' } },
    corner: { name: '本棚の横', note: '壁に囲まれている' },
  } },
  mizuno: { calm: ['corner', 'window'], spots: {
    door: { name: '玄関の前', note: '荷物が届くと、呼び鈴が鳴る' },
    path: { name: '仕事部屋の戸口', note: '戸を閉めると、中の音だけが聞こえる', heard: { topic: 'contact', text: '仕事中は、閉めるつもりだった' } },
    rug: { name: '仕事机の足元', note: '一日の大半、ここに座っている' },
    window: { name: '窓辺', note: 'カーテンと、床だけの場所' },
    corner: { name: '本棚の横', note: '壁に囲まれて、薄暗い' },
  } },
  noda: { calm: ['corner', 'rug'], spots: {
    door: { name: '玄関の前', note: '戸は重く、いつも鍵がかかっている' },
    path: { name: '庭へ続く廊下', note: '二人とも、朝いちばんに通る' },
    rug: { name: 'こたつのそば', note: '二人が、たいてい座っている' },
    window: { name: '庭へ出る戸の前', note: '日がよく入る', heard: { topic: 'home', text: '前の猫は、ここから庭へ出ていた' } },
    corner: { name: 'たんすの横', note: 'ふだんは、だれも通らない' },
  } },
  kataoka: { calm: ['window', 'rug'], spots: {
    door: { name: '玄関の前', note: '来客があると、にぎやかになる' },
    path: { name: '先の猫の部屋へ続く廊下', note: '先の猫が、夜に水を飲みに通る', heard: { topic: 'household', text: '来客のあとは、二日出てこない' } },
    rug: { name: '空き部屋の真ん中', note: '戸を閉めれば、静かな部屋', heard: { topic: 'home', text: '家具は、まだない' } },
    window: { name: '空き部屋の窓辺', note: '日なたが、ゆっくり動く' },
    corner: { name: '押し入れの前', note: '先の猫が、中で寝ている' },
  } },
}

/** 物の置き方で整う心配ごと。at のどこに置いてもよい。no と ok は、その時の様子 */
export interface Fix { goods: GoodsId; at: SpotId[]; part: Part; where: SpotId; no: string; ok: string }
type Fixes = Partial<Record<ApplicantId, Partial<Record<CatId, Partial<Record<TopicId, Fix>>>>>>

const fence = (at: SpotId[], where: SpotId, no: string, ok: string): Fix => ({ goods: 'fence', at, part: 'noon', where, no, ok })
export const FIXES: Fixes = {
  miura: {
    mugi: { home: fence(['door', 'path'], 'door', '「ただいま」の声と一緒に、玄関の戸が開いたままになった。むぎが、靴の間まで出てきていた。', '「ただいま」の声で、むぎが柵の手前まで迎えに出た。戸が閉まるまで、そこで座っていた。') },
    kohaku: { home: fence(['door', 'path'], 'door', '玄関の戸が開いたとたん、こはくが走った。靴の上で、やっと止まった。', '玄関の戸が開いた。こはくは走ってきて、柵の前で急に止まった。') },
    sumi: { home: fence(['door', 'path'], 'door', '大きな物音に驚いて、すみが玄関のほうへ走った。戸は、少し開いていた。', '大きな物音に、すみが走った。柵に気づいて、部屋の奥へ引き返した。') },
  },
  mizuno: {
    mugi: { contact: { goods: 'bed', at: ['path', 'rug'], part: 'noon', where: 'path', no: '仕事部屋の戸が閉まった。むぎは戸の前に座って、短く何度も鳴いた。', ok: '戸は開いたままになった。むぎは寝床から、打鍵の音のするほうを見ていた。' } },
    kohaku: { home: { goods: 'tower', at: ['window', 'corner'], part: 'night', where: 'window', no: '夜になって、こはくが走り出した。登る所を探して、カーテンにぶら下がった。', ok: '夜になって、こはくが走り出した。塔を登って降りて、三周したところで座った。' } },
    sumi: { home: { goods: 'den', at: ['window', 'corner'], part: 'noon', where: 'corner', no: '呼び鈴が鳴った。すみは部屋を一周して、洗濯機の裏に入ってしまった。', ok: '呼び鈴が鳴った。すみは隠れ箱に入り、しばらくして、顔だけ出した。' } },
  },
  noda: {
    mugi: { home: fence(['window', 'path'], 'window', '二人が、昔の癖で庭の戸を開けた。むぎも後ろをついて、敷居の手前まで来ていた。', '二人が庭の戸へ立つと、むぎもついてきた。柵の手前で座って、庭を眺めた。') },
  },
  kataoka: {
    mugi: { household: fence(['path', 'corner'], 'corner', 'むぎが、押し入れの前まで歩いていった。中から、低い声がした。先の猫は、ごはんに出てこなかった。', '柵の向こうに、先の猫が少しだけ顔を出した。むぎは座って見ていた。どちらも、声は出さなかった。') },
    sumi: {
      household: fence(['path', 'corner'], 'path', '廊下で、すみと先の猫が向き合った。どちらも、しばらく動けなかった。', '柵の向こうを、先の猫が通った。すみは耳だけ向けて、また毛づくろいをした。'),
      home: { goods: 'den', at: ['window', 'rug'], part: 'night', where: 'rug', no: '何もない部屋の隅で、すみは小さくなっていた。隠れる所を、探しているようだった。', ok: '灯りを消すと、隠れ箱の中で、布を踏む音がした。それから、静かになった。' },
    },
  },
}

/** 物では変わらない、昼の様子。約束のことや、整えられないことが、少し見える */
export const NOON: Record<ApplicantId, Partial<Record<CatId, string>>> = {
  miura: {},
  saeki: {
    mugi: '「平日の昼は、こうなります」佐伯さんと一緒に、一度外へ出てみた。戸の向こうで、むぎが鳴きながら歩く音がした。',
    kohaku: '「平日の昼は、こうなります」佐伯さんと一緒に、一度外へ出てみた。中で、何かが落ちる音が続いた。',
    sumi: '次の通院の日を、暦で探した。佐伯さんの指が、平日の上で止まった。すみは、その音のない時間に毛づくろいをしていた。',
  },
  mizuno: { kohaku: '仕事部屋の戸の下から、前足が出てきた。右、左、また右。水野さんは一度だけ振り返って、画面に向き直った。' },
  noda: {
    kohaku: 'こはくは、昼まで一度も止まらなかった。相手をしていた二人は、こたつで目を閉じている。',
    sumi: '薬の袋を並べて、通院の道を地図で見た。すみは、二人の声の届く所で座っている。',
  },
  kataoka: { kohaku: 'こはくが、廊下の先を遊びに誘った。先の猫は、いちばん高い所へ上がって、降りてこなかった。' },
}

/** 朝のごはん。静かな所でないと食べられない猫がいる */
export const MEAL: Record<CatId, { calm: string; busy: string }> = {
  mugi: { calm: 'むぎは皿と人のいるほうを、かわるがわる見た。だれかがそばに座ると、食べ始めた。', busy: 'むぎは、人のいる所でごはんを食べた。一口ごとに、顔を上げて、みんなを確かめている。' },
  sumi: { calm: 'だれも通らないのを確かめて、すみが皿に近づいた。ゆっくり、半分ほど食べた。', busy: 'すみが皿に近づいた時、だれかが後ろを通った。すみは顔を上げて、もう戻らなかった。' },
  kohaku: { calm: 'こはくは、ごはんをあっという間に食べて、空の皿を前足で動かしている。', busy: 'こはくは食べながら、通る人の裾を目で追っている。半分残して、遊びに行った。' },
}

/** 夜、眠る所。{where} に場所の名前が入る */
export const SLEEP: Record<CatId, { likes: GoodsId[]; avoid: 'noise' | 'lonely' | null; lines: Partial<Record<GoodsId, string>>; none: string }> = {
  mugi: { likes: ['bed', 'tower'], avoid: 'lonely', lines: { bed: '夜、むぎは{where}の寝床で丸くなった。人の声がすると、耳だけが動く。', tower: '夜、むぎは{where}の塔の上にいた。家の人が見える高さだ。' }, none: '夜、むぎは寝床を決めずに、人の後ろをついて歩いた。最後は、脱いだ上着の上で眠った。' },
  sumi: { likes: ['den', 'bed'], avoid: 'noise', lines: { den: '夜、{where}の隠れ箱から、すみの寝息が聞こえた。', bed: '夜、すみは{where}の寝床にいた。背中は、壁につけている。' }, none: '夜、すみは家具の裏にいた。目だけが、こちらを見ている。' },
  kohaku: { likes: ['tower', 'bed', 'den'], avoid: null, lines: { tower: '夜、こはくは{where}の塔のてっぺんで、前足を垂らして眠っていた。', bed: '夜、こはくは{where}の寝床を何度も踏んで、急に眠った。', den: '夜、こはくは{where}の隠れ箱に頭だけ入れて眠っていた。' }, none: '夜、こはくは走っていた床の真ん中で、そのまま眠った。' },
}

/** お便りに足す、その後の寝場所 */
export const NEST: Record<GoodsId, string> = {
  fence: '', bowl: '',
  den: '{where}の隠れ箱は、もう布が毛だらけです。夜は、たいていそこにいます。',
  bed: '{where}の寝床は、ふちがへこみました。夜は、たいていそこにいます。',
  tower: '{where}の塔は、てっぺんの布が薄くなりました。夜は、たいていそこにいます。',
}

export const ARRANGE = {
  visit: '夜の約束に、荷物を積んで訪ねた。{name}が、戸の開く音に顔を上げた。',
  ask: '荷物を三つまで選んで、置く。{name}が、どう過ごすかを考えて。',
  parts: { morning: '朝', noon: '昼', night: '夜' } as Record<Part, string>,
  once: '帰る前に、一度だけ置き直せる。',
  leave: '{name}の名前を呼んでから、戸を閉めた。',
  start: '{name}のトライアルが始まった。',
  insight: '気づいたこと',
}
