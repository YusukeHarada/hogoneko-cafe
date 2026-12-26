// 「カフェの一日」の試作。ここにある言葉はすべて下書き
import type { FurnitureId } from '../data/furniture.ts'
import type { Newcomer } from '../data/chapters.ts'
import type { CatId } from '../data/types.ts'

export type Cat = CatId | 'kiji' | Newcomer
/** 猫の今日の様子。客の望みと同じ四つにそろえる */
export type State = 'play' | 'pet' | 'sleep' | 'calm'
export type Place = FurnitureId | 'floor'
export type GuestId = 'yamaguchi' | 'ogawa' | 'hayashi' | 'sakaki' | 'guest1' | 'guest2' | 'mori' | 'neighbor'

export const STATE_IDS: State[] = ['play', 'pet', 'sleep', 'calm']
export const STATES: Record<State, { cat: string; guest: string; become: string; does: string }> = {
  play: { cat: 'あそびたい', guest: '遊びたい', become: 'あそびたくなる', does: '前足で、じゃれついた。' },
  pet: { cat: 'あまえたい', guest: 'なでたい', become: 'あまえたくなる', does: '頬を、すり寄せた。' },
  sleep: { cat: 'ねむい', guest: '休みたい', become: 'ねむくなる', does: '丸くなって、寝た。' },
  calm: { cat: 'のんびり', guest: '眺めたい', become: 'のんびりする', does: '長く伸びをした。' },
}
/** 上に乗ってよい物。机や受付台には乗らず、そばの床に座る */
export const SEATS: FurnitureId[] = ['box', 'cushion', 'tower']
/** 猫がそこにいると、変わる様子 */
export const TURNS: Record<FurnitureId, State> = { box: 'play', cushion: 'sleep', tower: 'calm', plant: 'play', books: 'sleep', counter: 'pet', table1: 'pet', table2: 'calm' }
export const GOODS: Record<FurnitureId, { name: string; price: number; hint: string }> = {
  box: { name: '空き箱', price: 0, hint: '箱の中で' }, cushion: { name: '座布団', price: 0, hint: '座布団の上で' }, tower: { name: '猫の塔', price: 0, hint: '塔の上で' },
  plant: { name: '鉢植え', price: 14, hint: '葉っぱのそばで' }, books: { name: '本棚', price: 18, hint: '本棚のそばで' }, counter: { name: '受付台', price: 24, hint: '受付のそばで' },
  table1: { name: '丸い机', price: 20, hint: '丸い机のそばで' }, table2: { name: '四角い机', price: 26, hint: '四角い机のそばで' },
}
export const START_GOODS: FurnitureId[] = ['box', 'cushion', 'tower']

export interface CatInfo {
  name: string
  /** いつもの様子 */
  usual: State
  note: string
  /** ほかの猫が隣にいると、休む */
  alone?: boolean
  acts: Partial<Record<Place, string>>
  rest: string
}
export const CATS: Record<Cat, CatInfo> = {
  mugi: { name: 'むぎ', usual: 'pet', note: '人の声が好き',
    acts: { floor: '返事をした。もう一回、返事をした。', box: '箱から顔だけ出して、呼んでいる。', cushion: '座布団を踏んで、のどを鳴らした。', counter: '受付の前で、客を出迎えた。' }, rest: '人の足に寄りかかって寝た。' },
  kohaku: { name: 'こはく', usual: 'play', note: '動くものに飛びつく',
    acts: { floor: '自分のしっぽを、三周追いかけた。', tower: '塔のてっぺんから、跳んだ。', box: '箱ごと、少し進んだ。', table1: '机の下から、前足が出てきた。' }, rest: '遊びの途中の格好で寝た。' },
  sumi: { name: 'すみ', usual: 'sleep', note: '静かな所が好き',
    acts: { floor: '背中合わせに、そっと座った。', box: '箱が、ちょうどすみの形になった。', books: '本と本の間が、一冊ぶん黒い。', table2: '机の陰から、そっと見ている。' }, rest: '暗い所で、目だけが光っている。' },
  kiji: { name: 'キジトラ', usual: 'calm', note: '見える所に人がいると安心',
    acts: { floor: 'ひと声鳴いて、人の数を確かめた。', plant: '葉っぱの間から、店を見張っている。', counter: '扉の開く音に、返事をした。', tower: '高い所から、いちばん遠い人を見た。' }, rest: '入り口の見える所で寝た。' },
  azuki: { name: 'あずき', usual: 'pet', alone: true, note: '猫が隣にいると休む。人は好き',
    acts: { floor: '差し出された手を、長く嗅いだ。', cushion: '座布団を、ひとりで広く使った。', plant: '葉っぱに、頬をこすりつけた。', table2: '机の下で、手の匂いを確かめた。' }, rest: '壁に背をつけて、静かにしている。' },
  shiratama: { name: 'しらたま', usual: 'calm', note: '音は聞こえない。人の動きをよく見る',
    acts: { floor: '床の揺れに、顔を上げた。', tower: '塔の途中で、手を振り返した。', table1: '机の横で、湯気を目で追った。', cushion: '前から来た手に、鼻をつけた。' }, rest: 'にぎやかな中で、ぐっすり寝た。' },
  hachi: { name: 'はち', usual: 'play', note: 'じっとしていない子猫',
    acts: { floor: '走ってきて、止まれなかった。', books: 'しおりのひもだけ、抜いていった。', plant: '葉っぱと、けんかを始めた。', box: '箱に入って、出て、また入った。' }, rest: '電池が切れたように寝た。' },
  maru: { name: 'まる', usual: 'sleep', note: '暖かい所で、よく寝る',
    acts: { floor: '日なたと一緒に、少し動いた。', cushion: '座布団から、はみ出している。', table1: '机の下で、いびきをかいた。', counter: '受付の足元が、ふくらんでいる。' }, rest: '大きなあくびをして、寝た。' },
}
export const CAT_IDS = Object.keys(CATS) as Cat[]
export const START_CATS: Cat[] = ['mugi', 'kohaku']

/** 猫どうしが隣にいる時のしぐさ */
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

/** likes はいつもの望み。idle は、望みに合う猫がいなかった日の過ごし方 */
export const GUESTS: Record<GuestId, { name: string; likes: State; idle: string; looks: string[] }> = {
  guest1: { name: '本を読む人', likes: 'calm', idle: '本を一冊、読み終えた。', looks: ['guest1'] },
  guest2: { name: '編み物の人', likes: 'sleep', idle: 'マフラーが、少し長くなった。', looks: ['guest2'] },
  yamaguchi: { name: '山口さん', likes: 'sleep', idle: 'お茶を飲んで、畑の話をした。', looks: ['yamaguchi'] },
  ogawa: { name: '小川さん親子', likes: 'play', idle: '猫の絵を、一枚描いた。', looks: ['ogawa1', 'ogawa2'] },
  hayashi: { name: '林さん', likes: 'sleep', idle: '椅子で、少し眠った。', looks: ['hayashi'] },
  sakaki: { name: '榊さん', likes: 'calm', idle: '新聞を、すみまで読んだ。', looks: ['sakaki'] },
  mori: { name: '森さん', likes: 'pet', idle: '家の猫の話をした。', looks: ['mori'] },
  neighbor: { name: '近所の人', likes: 'pet', idle: '世間話をして帰った。', looks: ['neighbor'] },
}
export const GUEST_IDS = Object.keys(GUESTS) as GuestId[]

/** 店の広さごとの決まり */
export const SIZES = [
  { cells: [1, 2, 3, 7, 8, 9], cats: 3, goods: 4, guests: 2, price: 0 },
  { cells: [0, 1, 2, 3, 6, 7, 8, 9], cats: 4, goods: 5, guests: 2, price: 28 },
  { cells: [0, 1, 2, 3, 4, 6, 7, 8, 9, 10], cats: 5, goods: 6, guests: 3, price: 65 },
  { cells: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], cats: 6, goods: 8, guests: 4, price: 120 },
]
export const TREAT = { name: 'おやつ', price: 8, note: '食べた猫は、その日だれとでも合う' }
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
export const COINS = { start: 6, found: 3, smile: 4, all: 3 }
/** 少し変わった望みが混じり始める日 */
export const SPECIAL = 4
export const BOND = 3
/** 新しい猫が来る日 */
export const ARRIVALS = [3, 5, 7, 9, 12, 15]
export const MILESTONE = 10

export const TEXT = {
  title: 'カフェの一日（試作）',
  lead: '猫を置いて、店を開ける。\nお客さんの隣に、合う猫を。',
  first: ['お客さんの隣に、同じ印の猫を置く。\nまず、下の猫に触れる。', '印が同じ猫を、お客さんの隣へ。', '喜んでくれそう。店を開けよう。'],
  second: '猫は、家具に乗ると様子が変わる。',
  quiet: '静かな一日だった。それも、いい日。',
  tenth: '十日たった。店の扉の音を、みんなが覚えた。',
  arrive: '新しい猫が来た',
}
