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
export const STATES: Record<State, { cat: string; guest: string }> = {
  play: { cat: 'あそびたい', guest: '遊びたい' },
  pet: { cat: 'あまえたい', guest: 'なでたい' },
  sleep: { cat: 'ねむい', guest: '寝顔を見たい' },
  calm: { cat: 'のんびり', guest: '眺めたい' },
}
/** 上に乗ってよい物。机や受付台には乗らず、そばの床に座る */
export const SEATS: FurnitureId[] = ['box', 'cushion', 'tower']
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
  /** 猫がたくさん出ていると、休む */
  alone?: boolean
  acts: Partial<Record<Place, string>>
  rest: string
}
export const CATS: Record<Cat, CatInfo> = {
  mugi: { name: 'むぎ', usual: 'pet', note: '人の声が好き',
    acts: { floor: '返事をした。もう一回、返事をした。', box: '箱から顔だけ出して、呼んでいる。', cushion: '座布団を踏んで、のどを鳴らした。', counter: '受付の前で、客を出迎えた。' }, rest: '口を少し開けて寝ている。寝言も言った。' },
  kohaku: { name: 'こはく', usual: 'play', note: '動くものに飛びつく',
    acts: { floor: '自分のしっぽを、三周追いかけた。', tower: '塔のてっぺんから、跳んだ。', box: '箱ごと、少し進んだ。', table1: '机の下から、前足が出てきた。' }, rest: '遊びの途中の格好で寝た。' },
  sumi: { name: 'すみ', usual: 'sleep', note: '静かな所が好き',
    acts: { floor: '背中合わせに、そっと座った。', box: '箱が、ちょうどすみの形になった。', books: '本と本の間が、一冊ぶん黒い。', table2: '机の陰から、そっと見ている。' }, rest: 'しっぽの先まで、丸くしまって寝ている。' },
  kiji: { name: 'キジトラ', usual: 'calm', note: '見える所に人がいると安心',
    acts: { floor: 'ひと声鳴いて、人の数を確かめた。', plant: '葉っぱの間から、店を見張っている。', counter: '扉の開く音に、返事をした。', tower: '高い所から、いちばん遠い人を見た。' }, rest: '入り口の見える所で寝た。' },
  azuki: { name: 'あずき', usual: 'pet', alone: true, note: '猫が多いと休む。人は好き',
    acts: { floor: '差し出された手を、長く嗅いだ。', cushion: '座布団を、ひとりで広く使った。', plant: '葉っぱに、頬をこすりつけた。', table2: '机の下で、手の匂いを確かめた。' }, rest: '壁に背をつけて、すうすう寝ている。' },
  shiratama: { name: 'しらたま', usual: 'calm', note: '音は聞こえない。人の動きをよく見る',
    acts: { floor: '床の揺れに、顔を上げた。', tower: '塔の途中で、手を振り返した。', table1: '机の横で、湯気を目で追った。', cushion: '前から来た手に、鼻をつけた。' }, rest: 'にぎやかな中で、ぐっすり寝た。' },
  hachi: { name: 'はち', usual: 'play', note: 'じっとしていない子猫',
    acts: { floor: '走ってきて、止まれなかった。', books: 'しおりのひもだけ、抜いていった。', plant: '葉っぱと、けんかを始めた。', box: '箱に入って、出て、また入った。' }, rest: '電池が切れたように寝た。' },
  maru: { name: 'まる', usual: 'sleep', note: '暖かい所で、よく寝る',
    acts: { floor: '日なたと一緒に、少し動いた。', cushion: '座布団から、はみ出している。', table1: '机の下で、いびきをかいた。', counter: '受付の足元が、ふくらんでいる。' }, rest: '大きなあくびをして、寝た。' },
}
export const CAT_IDS = Object.keys(CATS) as Cat[]
export const START_CATS: Cat[] = ['mugi', 'kohaku', 'sumi']

/** 好きな家具が店にあると、もう一つの様子の人にも合う。家具と猫は、一つずつ対になる */
export const FAVOR: Record<Cat, { good: FurnitureId; state: State }> = {
  mugi: { good: 'cushion', state: 'calm' }, kohaku: { good: 'tower', state: 'calm' }, sumi: { good: 'box', state: 'play' }, kiji: { good: 'plant', state: 'play' },
  azuki: { good: 'table2', state: 'calm' }, shiratama: { good: 'table1', state: 'pet' }, hachi: { good: 'books', state: 'pet' }, maru: { good: 'counter', state: 'pet' },
}
/** 二日続けて休んで、元気いっぱいの日のしぐさ */
export const FRESH: Record<Cat, string> = {
  mugi: '伸びをしてから、店じゅうの人に声をかけた。', kohaku: '走って、跳んで、また走った。', sumi: '自分から、店の真ん中まで歩いてきた。', kiji: '扉に背を向けて、思いきり伸びをした。',
  azuki: '人の前で、ごろんとおなかを見せた。', shiratama: '日の当たる床で、高く跳んだ。', hachi: '店の端から端まで、二往復した。', maru: '今日は、起きている。みんなが二度見した。',
}
/** 夜、施設でそばにいた時の様子 */
export const NIGHT: Record<Cat, string> = {
  mugi: '今日あったことを、全部話してくれた。', kohaku: '羽根を三回捕まえて、満足して寝た。', sumi: '黙って座ると、すみも黙って隣に来た。', kiji: '戸締まりを、一緒に見て回った。',
  azuki: '手の上に、そっとあごをのせた。', shiratama: '床を軽くたたくと、しっぽで返事をした。', hachi: 'ブラシを、獲物だと思っている。', maru: 'おなかをとかす間に、いびきが始まった。',
}
/** トライアルの途中に届く知らせ */
export const NEWS = ['まだ棚の奥にいる。ごはんは、夜のうちに空になった。', '夜中に、家じゅうを見て回っていた。', '初めて、同じ部屋で寝た。', '隠れる場所を、二つ決めたようだ。']
/** しぐさに合う姿と動き。書いていないものは poseOf が決める */
export type Shape = 'normal' | 'relaxed' | 'asleep' | 'wary' | 'stretch' | 'jump' | 'reach' | 'belly' | 'rub'
export type Move = 'still' | 'hop' | 'spin' | 'roll' | 'bat' | 'nuzzle' | 'call' | 'dash' | 'shake' | 'wiggle'
const POSES: Record<string, [Shape, Move]> = {
  'mugi:floor': ['normal', 'call'], 'mugi:box': ['normal', 'call'], 'mugi:cushion': ['stretch', 'wiggle'], 'mugi:counter': ['rub', 'nuzzle'], 'mugi@play': ['reach', 'bat'], 'mugi@pet': ['reach', 'still'], 'mugi:fresh': ['stretch', 'call'], 'mugi:night': ['normal', 'call'],
  'kohaku:floor': ['jump', 'spin'], 'kohaku:tower': ['jump', 'hop'], 'kohaku:box': ['normal', 'shake'], 'kohaku:table1': ['reach', 'bat'], 'kohaku@play': ['belly', 'roll'], 'kohaku@calm': ['relaxed', 'wiggle'], 'kohaku:fresh': ['jump', 'dash'], 'kohaku:night': ['reach', 'bat'],
  'sumi:floor': ['relaxed', 'still'], 'sumi:box': ['asleep', 'still'], 'sumi:books': ['relaxed', 'still'], 'sumi:table2': ['wary', 'still'], 'sumi@play': ['reach', 'still'], 'sumi:fresh': ['rub', 'still'],
  'kiji:floor': ['normal', 'call'], 'kiji:plant': ['wary', 'still'], 'kiji:counter': ['normal', 'call'], 'kiji@play': ['jump', 'hop'], 'kiji@calm': ['normal', 'still'], 'kiji:fresh': ['stretch', 'wiggle'], 'kiji:night': ['rub', 'still'],
  'azuki:floor': ['reach', 'still'], 'azuki:cushion': ['belly', 'still'], 'azuki:plant': ['rub', 'nuzzle'], 'azuki:table2': ['reach', 'still'], 'azuki@play': ['stretch', 'wiggle'], 'azuki:fresh': ['belly', 'roll'],
  'shiratama:tower': ['reach', 'bat'], 'shiratama:cushion': ['rub', 'nuzzle'], 'shiratama@play': ['reach', 'bat'], 'shiratama@calm': ['normal', 'still'], 'shiratama:fresh': ['jump', 'hop'],
  'hachi:floor': ['jump', 'dash'], 'hachi:books': ['reach', 'bat'], 'hachi:plant': ['jump', 'hop'], 'hachi:box': ['jump', 'hop'], 'hachi@play': ['belly', 'roll'], 'hachi@pet': ['belly', 'wiggle'], 'hachi@calm': ['normal', 'wiggle'], 'hachi:fresh': ['jump', 'dash'], 'hachi:night': ['belly', 'roll'],
  'maru:floor': ['belly', 'roll'], 'maru:cushion': ['asleep', 'still'], 'maru:table1': ['asleep', 'still'], 'maru:counter': ['asleep', 'still'], 'maru@play': ['belly', 'wiggle'], 'maru@pet': ['belly', 'roll'], 'maru:fresh': ['normal', 'still'], 'maru:night': ['belly', 'still'],
  'kohaku>hachi': ['belly', 'roll'], 'mugi>kohaku': ['jump', 'dash'], 'kohaku>mugi': ['normal', 'call'], 'maru>sumi': ['asleep', 'still'], 'sumi>mugi': ['relaxed', 'still'], 'mugi>kiji': ['normal', 'call'], 'shiratama>kiji': ['rub', 'nuzzle'],
}
export const poseOf = (id: string): [Shape, Move] => POSES[id] ?? (/@sleep|:rest/.test(id) ? ['asleep', 'still'] : /@pet/.test(id) ? ['rub', 'nuzzle'] : /@calm|:night/.test(id) ? ['relaxed', 'still'] : ['normal', 'still'])

/** お客さんの相手をした時のしぐさ。その日の様子で変わる */
export const MEETS: Record<Cat, Record<State, string>> = {
  mugi: { play: 'ひもを追いながら、ずっとしゃべっている。', pet: '前足をかけて、返事を待った。', sleep: 'のどの音が、寝息に変わった。', calm: '隣で、外の車にあいさつした。' },
  kohaku: { play: 'ひもを捕まえて、そのまま転がった。', pet: '頭をぶつけて、なでる手をせがんだ。', sleep: '靴にあごをのせて、寝た。', calm: 'しっぽだけ、まだ遊んでいる。' },
  sumi: { play: 'ひもの先を、一度だけ触った。', pet: '手のひらに、そっと額をつけた。', sleep: 'いつの間にか、足元の影で寝ていた。', calm: '少し離れて、同じほうを見ている。' },
  kiji: { play: '遊びながら、扉のほうも見ている。', pet: '一歩ずつ近づいて、手の下に入った。', sleep: '片耳だけ、起きている。', calm: '隣で、店番をしている。' },
  azuki: { play: '低くかまえて、おしりを振った。', pet: 'あごの下だけ、なでさせてくれた。', sleep: '背中を向けて寝た。安心している。', calm: '手の届く所に、座り直した。' },
  shiratama: { play: '指の動きを、先回りした。', pet: '目が合うと、まっすぐ歩いてきた。', sleep: '足に体をつけて、寝た。', calm: '口の動きを、じっと見ている。' },
  hachi: { play: 'ひもより先に、自分が転んだ。', pet: 'なでる手を、両手でつかまえた。', sleep: '話の途中で、急に寝た。', calm: '動くものがなくて、首をかしげた。' },
  maru: { play: '寝転んだまま、前足だけで遊んだ。', pet: 'おなかを見せて、床に広がった。', sleep: '足の上で、寝てしまった。', calm: '同じ速さで、まばたきをした。' },
}

/** 一緒にカフェに出た日のしぐさ */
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
  hayashi: { name: '林さん', likes: 'sleep', idle: '座ったまま、少し眠った。', looks: ['hayashi'] },
  sakaki: { name: '榊さん', likes: 'calm', idle: '新聞を、すみまで読んだ。', looks: ['sakaki'] },
  mori: { name: '森さん', likes: 'pet', idle: '家の猫の話をした。', looks: ['mori'] },
  neighbor: { name: '近所の人', likes: 'pet', idle: '世間話をして帰った。', looks: ['neighbor'] },
}
export const GUEST_IDS = Object.keys(GUESTS) as GuestId[]

/** 席の数ごとの決まり。混み合って見えないように、同時に出る数は少なめにする */
export const SIZES = [
  { cats: 2, goods: 3, guests: 2, price: 0 },
  { cats: 3, goods: 4, guests: 3, price: 28 },
  { cats: 3, goods: 4, guests: 4, price: 70 },
  { cats: 4, goods: 5, guests: 4, price: 150 },
]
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
export const ARRIVALS = [4, 6, 9, 12, 15]
/** 仲間に入る前に、個室で過ごす日数。トライアルの日数 */
export const INTAKE = 2
export const TRIAL = 3
export const MILESTONE = 10

export const TEXT = {
  title: 'カフェの一日（試作）',
  lead: '猫を置いて、店を開ける。\n今日、だれをカフェに出すか。',
  first: ['お客さんと同じ印の猫を、カフェに出す。\n下の猫に触れる。', 'お客さんと同じ印の猫も、カフェに出す。', '喜んでくれそう。店を開けよう。'],
  second: '昨日カフェに出た猫は、今日は休む。\n寝顔は、ガラス越しに見てもらえる。',
  third: '好きな家具があると、印がもう一つ付く。\nどちらの人にも合う。',
  quiet: '静かな一日だった。それも、いい日。',
  tenth: '十日たった。店の扉の音を、みんなが覚えた。',
  arrive: '個室から、仲間に入った',
}
