// 「カフェの一日」の試作。ここにある言葉はすべて下書き
import type { FurnitureId } from '../data/furniture.ts'
import type { Newcomer } from '../data/chapters.ts'
import type { CatId } from '../data/types.ts'

export type Cat = CatId | 'kiji' | Newcomer
/** 隣のマスへ伝わるもの */
export type Signal = 'move' | 'sound' | 'warm' | 'smell'
export type Mood = 'plain' | 'sleepy' | 'fidgety' | 'chatty'
export type Place = FurnitureId | 'floor'
export type GuestId = 'yamaguchi' | 'ogawa' | 'hayashi' | 'sakaki' | 'guest1' | 'guest2' | 'mori' | 'neighbor'

export const SIGNAL_IDS: Signal[] = ['move', 'sound', 'warm', 'smell']
export const SIGNALS: Record<Signal, string> = { move: '動き', sound: '音', warm: 'ぬくもり', smell: '匂い' }
export const MOODS: Record<Mood, { name: string; gives: Signal | null }> = {
  plain: { name: 'いつも通り', gives: null },
  sleepy: { name: 'ねむい', gives: 'warm' },
  fidgety: { name: 'そわそわ', gives: 'move' },
  chatty: { name: 'おしゃべり', gives: 'sound' },
}
/** 上に乗ってよい物。机や受付台には乗らず、そばの床に座る */
export const SEATS: FurnitureId[] = ['box', 'cushion', 'tower']
/** 猫がそこにいる時に出すもの */
export const GIVES: Record<FurnitureId, Signal> = { box: 'sound', cushion: 'warm', tower: 'move', plant: 'smell', books: 'sound', counter: 'smell', table1: 'move', table2: 'warm' }
export const GOODS: Record<FurnitureId, { name: string; price: number; hint: string }> = {
  box: { name: '空き箱', price: 0, hint: '箱の中で' }, cushion: { name: '座布団', price: 0, hint: '座布団の上で' }, tower: { name: '猫の塔', price: 0, hint: '塔の上で' },
  plant: { name: '鉢植え', price: 14, hint: '葉っぱのそばで' }, books: { name: '本棚', price: 18, hint: '本棚のそばで' }, counter: { name: '受付台', price: 24, hint: '受付のそばで' },
  table1: { name: '丸い机', price: 20, hint: '丸い机のそばで' }, table2: { name: '四角い机', price: 26, hint: '四角い机のそばで' },
}
export const START_GOODS: FurnitureId[] = ['box', 'cushion', 'tower']

export interface CatInfo {
  name: string
  notices: Signal[]
  gives: Signal
  note: string
  /** 伝わる広さ */
  reach: number
  /** ほかの猫が隣にいると、休む */
  alone?: boolean
  acts: Partial<Record<Place, string>>
  rest: string
}
export const CATS: Record<Cat, CatInfo> = {
  mugi: { name: 'むぎ', notices: ['sound', 'warm'], gives: 'sound', reach: 1, note: '人の声が好き',
    acts: { floor: '返事をした。もう一回、返事をした。', box: '箱から顔だけ出して、呼んでいる。', cushion: '座布団を踏んで、のどを鳴らした。', counter: '受付の前で、客を出迎えた。' }, rest: '人の足に寄りかかって寝た。' },
  kohaku: { name: 'こはく', notices: ['sound', 'move'], gives: 'move', reach: 1, note: '動くものに飛びつく',
    acts: { floor: '自分のしっぽを、三周追いかけた。', tower: '塔のてっぺんから、跳んだ。', box: '箱ごと、少し進んだ。', table1: '机の下から、前足が出てきた。' }, rest: '遊びの途中の格好で寝た。' },
  sumi: { name: 'すみ', notices: ['warm', 'smell'], gives: 'warm', reach: 1, note: '静かなぬくもりを探している',
    acts: { floor: '背中合わせに、そっと座った。', box: '箱が、ちょうどすみの形になった。', books: '本と本の間が、一冊ぶん黒い。', table2: '机の陰から、そっと見ている。' }, rest: '暗い所で、目だけが光っている。' },
  kiji: { name: 'キジトラ', notices: ['sound', 'smell'], gives: 'sound', reach: 1, note: '見える所に人がいると安心',
    acts: { floor: 'ひと声鳴いて、人の数を確かめた。', plant: '葉っぱの間から、店を見張っている。', counter: '扉の開く音に、返事をした。', tower: '高い所から、いちばん遠い人を見た。' }, rest: '入り口の見える所で寝た。' },
  azuki: { name: 'あずき', notices: ['move', 'smell'], gives: 'smell', reach: 1, alone: true, note: '猫が隣にいると休む。人は好き',
    acts: { floor: '差し出された手を、長く嗅いだ。', cushion: '座布団を、ひとりで広く使った。', plant: '葉っぱに、頬をこすりつけた。', table2: '机の下で、手の匂いを確かめた。' }, rest: '壁に背をつけて、静かにしている。' },
  shiratama: { name: 'しらたま', notices: ['move', 'warm'], gives: 'smell', reach: 1, note: '音は聞こえない。動きをよく見る',
    acts: { floor: '床の揺れに、顔を上げた。', tower: '塔の途中で、手を振り返した。', table1: '机の横で、湯気を目で追った。', cushion: '前から来た手に、鼻をつけた。' }, rest: 'にぎやかな中で、ぐっすり寝た。' },
  hachi: { name: 'はち', notices: ['move', 'sound', 'warm'], gives: 'move', reach: 1, note: 'なんにでも気づく子猫',
    acts: { floor: '走ってきて、止まれなかった。', books: 'しおりのひもだけ、抜いていった。', plant: '葉っぱと、けんかを始めた。', box: '箱に入って、出て、また入った。' }, rest: '電池が切れたように寝た。' },
  maru: { name: 'まる', notices: ['warm'], gives: 'warm', reach: 2, note: 'ぬくもりだけに気づく。二マス先まで届く',
    acts: { floor: '日なたと一緒に、少し動いた。', cushion: '座布団から、はみ出している。', table1: '机の下で、いびきをかいた。', counter: '受付の足元が、ふくらんでいる。' }, rest: '大きなあくびをして、寝た。' },
}
export const CAT_IDS = Object.keys(CATS) as Cat[]
export const START_CATS: Cat[] = ['mugi', 'kohaku']

/** 猫から猫へ、直接つながった時のしぐさ */
export const PAIRS: { from: Cat; to: Cat; text: string }[] = [
  { from: 'kohaku', to: 'hachi', text: '同じ角で、二匹とも転んだ。' },
  { from: 'mugi', to: 'kohaku', text: '鳴き声に向かって、こはくが走った。' },
  { from: 'kohaku', to: 'mugi', text: '着地の音に、むぎが文句を言った。' },
  { from: 'maru', to: 'sumi', text: 'まるの背中に、すみが重なった。' },
  { from: 'sumi', to: 'mugi', text: 'すみの隣で、むぎが急に小声になった。' },
  { from: 'hachi', to: 'shiratama', text: 'はちの宙返りを、しらたまが最後まで見た。' },
  { from: 'mugi', to: 'kiji', text: '鳴き声で、しりとりをしている。' },
  { from: 'shiratama', to: 'kiji', text: '鼻と鼻で、あいさつをした。' },
]

export const GUESTS: Record<GuestId, { name: string; gives: Signal; how: string; likes: Signal; looks: string[] }> = {
  guest1: { name: '本を読む人', gives: 'sound', how: 'ページをめくる音', likes: 'move', looks: ['guest1'] },
  guest2: { name: '編み物の人', gives: 'move', how: '毛糸が転がる', likes: 'warm', looks: ['guest2'] },
  yamaguchi: { name: '山口さん', gives: 'smell', how: 'ひなたの匂い', likes: 'warm', looks: ['yamaguchi'] },
  ogawa: { name: '小川さん親子', gives: 'move', how: '子どもが手を振る', likes: 'sound', looks: ['ogawa1', 'ogawa2'] },
  hayashi: { name: '林さん', gives: 'warm', how: 'うたた寝のぬくもり', likes: 'smell', looks: ['hayashi'] },
  sakaki: { name: '榊さん', gives: 'sound', how: '新聞をたたむ音', likes: 'warm', looks: ['sakaki'] },
  mori: { name: '森さん', gives: 'smell', how: '家の猫の匂い', likes: 'move', looks: ['mori'] },
  neighbor: { name: '近所の人', gives: 'sound', how: '長い世間話', likes: 'smell', looks: ['neighbor'] },
}
export const GUEST_IDS = Object.keys(GUESTS) as GuestId[]

/** 店の広さごとの決まり */
export const SIZES = [
  { cells: [1, 2, 3, 7, 8, 9], cats: 3, goods: 4, guests: 2, price: 0 },
  { cells: [0, 1, 2, 3, 6, 7, 8, 9], cats: 4, goods: 5, guests: 2, price: 28 },
  { cells: [0, 1, 2, 3, 4, 6, 7, 8, 9, 10], cats: 5, goods: 6, guests: 3, price: 65 },
  { cells: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], cats: 6, goods: 8, guests: 4, price: 120 },
]
export const TREAT = { name: 'おやつ', price: 8, note: '食べた日は、なんにでも気づく' }
/** 閉店後の掃除の道具。広く掃けて、床もきれいになる */
export const TOOLS = [
  { name: 'ほうきとちりとり', price: 0, r: 10, shine: 0, note: '' },
  { name: '粘着ローラー', price: 9, r: 14, shine: 5, note: '少し広く取れる' },
  { name: '掃除機', price: 40, r: 21, shine: 12, note: '広く吸い取る' },
  { name: '水拭きモップ', price: 110, r: 28, shine: 22, note: '拭き掃除もできる' },
  { name: 'おそうじロボット', price: 260, r: 28, shine: 35, note: '勝手に走る。空いた手で拭き掃除' },
]
/** きれいな店としての評判 */
export const CLEAN = [
  { at: 40, name: '床に座れる店', gift: 4 }, { at: 110, name: '白い服で来られる店', gift: 8 }, { at: 210, name: '親子で長居する店', gift: 12 }, { at: 350, name: '深呼吸したくなる店', gift: 20 },
  { at: 550, name: '近所で評判の店', gift: 30 }, { at: 800, name: '見学の人が来る店', gift: 50 }, { at: 1150, name: '町のお手本の店', gift: 80 }, { at: 1600, name: '床に空が映る店', gift: 150 },
]
export const FUR: Record<Cat, string> = { mugi: '#e0924a', kohaku: '#f3e6d2', sumi: '#4a4650', kiji: '#9b8468', azuki: '#8a4f38', shiratama: '#fbf8f2', hachi: '#6b6770', maru: '#d9c3a0' }
export const COINS = { start: 6, found: 3, wish: 6 }
export const BOND = 3
/** 新しい猫が来る日 */
export const ARRIVALS = [3, 5, 7, 9, 12, 15]
export const MILESTONE = 10

export const TEXT = {
  title: 'カフェの一日（試作）',
  lead: '猫を置いて、店を開ける。\nひとつの音が、店じゅうに広がるように。',
  first: ['猫に触れて、白いマスに置く。', '線がつながると、伝わる。客の小さな印に届けば、笑ってくれる。'],
  quiet: '静かな一日だった。それも、いい日。',
  tenth: '十日たった。店の扉の音を、みんなが覚えた。',
  arrive: '新しい猫が来た',
}
