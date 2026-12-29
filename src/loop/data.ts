// 第2章と第3章「保護施設の一日」。ここにある言葉はすべて下書き
import type { FurnitureId } from '../data/furniture.ts'
import type { Elder, Newcomer } from '../data/chapters.ts'
import type { CaseId } from '../data/town.ts'
import { NEW, NEW_FAMILIES, NEW_IDS, NEW_PAIRS, type NewCat, type NewFamily, type NewLife } from './more.ts'
import { YEARS, type PoolCat, type PoolFamily } from './pool.ts'

/** 第1章から来る猫と春の四匹、夏・秋の十二匹 */
export type OldCat = Elder | Newcomer
export type Cat = OldCat | NewCat | PoolCat
const fromNew = <T,>(get: (c: NewLife) => T) => Object.fromEntries(NEW_IDS.map((c) => [c, get(NEW[c])])) as Record<NewCat | PoolCat, T>
/** 猫の今日の様子 */
export type State = 'play' | 'pet' | 'sleep' | 'calm'
export const STATE_IDS: State[] = ['play', 'pet', 'sleep', 'calm']
export type Place = FurnitureId | 'floor'

export interface CatInfo {
  name: string
  /** いつもの様子 */
  usual: State
  note: string
  /** 大勢の人が苦手。カフェには出ず、静かな部屋で会う */
  shy?: boolean
  acts: Partial<Record<Place, string>>
  rest: string
}
const OLD: Record<OldCat, CatInfo> = {
  mugi: { name: 'むぎ', usual: 'pet', note: '人の声が好き',
    acts: { floor: '返事をした。もう一回、返事をした。', box: '箱から顔だけ出して、呼んでいる。', cushion: '座布団を踏んで、のどを鳴らした。', counter: '受付の前で、客を出迎えた。' }, rest: '口を少し開けて寝ている。寝言も言った。' },
  kohaku: { name: 'こはく', usual: 'play', note: '動くものに飛びつく',
    acts: { floor: '自分のしっぽを、三周追いかけた。', tower: '塔のてっぺんから、跳んだ。', box: '箱ごと、少し進んだ。', table1: '机の下から、前足が出てきた。' }, rest: '遊びの途中の格好で寝た。' },
  sumi: { name: 'すみ', usual: 'sleep', shy: true, note: '静かな所が好き',
    acts: { floor: '背中合わせに、そっと座った。', box: '箱が、ちょうどすみの形になった。', books: '本と本の間が、一冊ぶん黒い。', table2: '机の陰から、そっと見ている。' }, rest: 'しっぽの先まで、丸くしまって寝ている。' },
  kiji: { name: 'キジトラ', usual: 'calm', note: '見える所に人がいると安心',
    acts: { floor: 'ひと声鳴いて、人の数を確かめた。', plant: '葉っぱの間から、店を見張っている。', counter: '扉の開く音に、返事をした。', tower: '高い所から、いちばん遠い人を見た。' }, rest: '入り口の見える所で寝た。' },
  azuki: { name: 'あずき', usual: 'pet', shy: true, note: 'ほかの猫が苦手。人は好き',
    acts: { floor: '差し出された手を、長く嗅いだ。', cushion: '座布団を、ひとりで広く使った。', plant: '葉っぱに、頬をこすりつけた。', table2: '机の下で、手の匂いを確かめた。' }, rest: '壁に背をつけて、すうすう寝ている。' },
  shiratama: { name: 'しらたま', usual: 'calm', note: '音は聞こえない。人の動きをよく見る',
    acts: { floor: '床の揺れに、顔を上げた。', tower: '塔の途中で、手を振り返した。', table1: '机の横で、湯気を目で追った。', cushion: '前から来た手に、鼻をつけた。' }, rest: 'にぎやかな中で、ぐっすり寝た。' },
  hachi: { name: 'はち', usual: 'play', note: 'じっとしていない子猫',
    acts: { floor: '走ってきて、止まれなかった。', books: 'しおりのひもだけ、抜いていった。', plant: '葉っぱと、けんかを始めた。', box: '箱に入って、出て、また入った。' }, rest: '電池が切れたように寝た。' },
  maru: { name: 'まる', usual: 'sleep', note: '暖かい所で、よく寝る',
    acts: { floor: '日なたと一緒に、少し動いた。', cushion: '座布団から、はみ出している。', table1: '机の下で、いびきをかいた。', counter: '受付の足元が、ふくらんでいる。' }, rest: '大きなあくびをして、寝た。' },
}
export const CATS: Record<Cat, CatInfo> = { ...OLD, ...fromNew(({ name, usual, note, shy, acts, rest }) => ({ name, usual, note, shy, acts, rest })) }
export const CAT_IDS = Object.keys(CATS) as Cat[]
export const SEASONS = ['春', '夏', '秋', '冬'] as const
/** 結びまでの、三つの季節の猫。その後に来る猫の季節は、engine の seasonIn が決める */
export const seasonOf = (c: Cat): number => (c in NEW ? NEW[c as NewCat].season : 0)
/** 結びになる秋と、続けて遊べる最後の秋 */
export const FINALE = 2
export const LAST = FINALE + 4 * YEARS
/** 二日続けて休んで、元気いっぱいの日のしぐさ */
export const FRESH: Record<Cat, string> = { ...fromNew((c) => c.fresh),
  mugi: '伸びをしてから、店じゅうの人に声をかけた。', kohaku: '走って、跳んで、また走った。', sumi: '自分から、店の真ん中まで歩いてきた。', kiji: '扉に背を向けて、思いきり伸びをした。',
  azuki: '人の前で、ごろんとおなかを見せた。', shiratama: '日の当たる床で、高く跳んだ。', hachi: '店の端から端まで、二往復した。', maru: '今日は、起きている。みんなが二度見した。',
}
/** 慣れた猫のそばに、ゆっくりいた時の様子 */
export const NIGHT: Record<Cat, string> = { ...fromNew((c) => c.night),
  mugi: '今日あったことを、全部話してくれた。', kohaku: '羽根を三回捕まえて、満足して寝た。', sumi: '黙って座ると、すみも黙って隣に来た。', kiji: '戸締まりを、一緒に見て回った。',
  azuki: '手の上に、そっとあごをのせた。', shiratama: '床を軽くたたくと、しっぽで返事をした。', hachi: 'ブラシを、獲物だと思っている。', maru: 'おなかをとかす間に、いびきが始まった。',
}
/** トライアルの途中に届く知らせ */
export const NEWS = ['まだ棚の奥にいる。ごはんは、夜のうちに空になった。', '夜中に、家じゅうを見て回っていた。', '初めて、同じ部屋で寝た。', '隠れる場所を、二つ決めたようだ。']
/** トライアルの最後の日。家の人の気持ちと、猫の様子を並べて、施設と家の人で決める。まだ慣れない猫と、慣れた猫 */
/** 最後の日の、家の人の言葉。家と猫の組み合わせごとに、少し違う */
export const LAST_SAY = ['「{names}と、これからも一緒に暮らしたいです」', '「{names}のいる毎日が、もう当たり前になりました」', '「三日が、早かったです。このまま、うちの子になってほしいです」']
export const LAST_DAY = {
  shy: { family: '「まだ、遠くから見られています。でも、急がずに待ちたいです」', cat: 'ごはんは食べている。歩き回るのは、家の人が寝てからだという。' },
  calm: { family: '「{names}と、これからも一緒に暮らしたいです」', cat: 'ごはんを残さず、同じ部屋で寝ている。家の人がそばを通っても、もう驚かない。' },
}
/** 続けるうちに、慣れた時。一度、施設に戻る時 */
export const CLOSER = '家の人のいる部屋で、初めて眠ったという。'
export const COME_BACK = '一度、施設に帰ってきた。家の人とは、また相談する。'
/** しぐさに合う姿と動き。書いていないものは poseOf が決める */
export type Shape = 'normal' | 'relaxed' | 'asleep' | 'wary' | 'stretch' | 'jump' | 'reach' | 'belly' | 'rub'
export type Move = 'still' | 'hop' | 'spin' | 'roll' | 'bat' | 'nuzzle' | 'call' | 'dash' | 'shake' | 'wiggle'
const POSES: Record<string, [Shape, Move]> = { ...Object.assign({}, ...NEW_IDS.map((c) => NEW[c].poses ?? {})),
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
export const poseOf = (id: string): [Shape, Move] => POSES[id] ?? (/@play/.test(id) ? ['reach', 'bat'] : /:fresh/.test(id) ? ['stretch', 'wiggle'] : /@sleep|:rest/.test(id) ? ['asleep', 'still'] : /@pet/.test(id) ? ['rub', 'nuzzle'] : /@calm|:night/.test(id) ? ['relaxed', 'still'] : ['normal', 'still'])

/** お客さんの相手をした時のしぐさ。その日の様子で変わる */
export const MEETS: Record<Cat, Record<State, string>> = { ...fromNew((c) => c.meets),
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
  ...NEW_PAIRS,
  { from: 'kohaku', to: 'hachi', text: '同じ角で、二匹とも転んだ。' },
  { from: 'mugi', to: 'kohaku', text: '鳴き声に向かって、こはくが走った。' },
  { from: 'kohaku', to: 'mugi', text: '着地の音に、むぎが文句を言った。' },
  { from: 'maru', to: 'sumi', text: 'まるの背中に、すみが重なった。' },
  { from: 'sumi', to: 'mugi', text: 'すみの隣で、むぎが急に小声になった。' },
  { from: 'hachi', to: 'shiratama', text: 'はちの宙返りを、しらたまが最後まで見た。' },
  { from: 'mugi', to: 'kiji', text: '鳴き声で、しりとりをしている。' },
  { from: 'shiratama', to: 'kiji', text: '鼻と鼻で、あいさつをした。' },
]

export const FUR: Record<Cat, string> = { ...fromNew((c) => c.fur), mugi: '#e0924a', kohaku: '#f3e6d2', sumi: '#4a4650', kiji: '#9b8468', azuki: '#8a4f38', shiratama: '#fbf8f2', hachi: '#6b6770', maru: '#d9c3a0' }

/** 家族になるかもしれない人。facts は、応募の時に聞いた暮らし */
export type FamilyId = 'yamaguchi' | 'ogawa' | 'hayashi' | 'sakaki' | 'nakano' | 'miura' | 'saeki' | 'mizuno' | 'noda' | 'kataoka' | NewFamily | PoolFamily
/** 町の相談を、町の人と進めた時だけ、夏から来る人 */
export const FRIENDS: Partial<Record<CaseId, FamilyId>> = { park: 'sakaki', lease: 'nakano' }
export const FAMILIES: Record<FamilyId, { name: string; looks: string[]; facts: [string, string]; idle: string; season?: number }> = {
  ...NEW_FAMILIES,
  yamaguchi: { name: '山口さん', looks: ['s-yamaguchi'], facts: ['古い平屋に一人。昼は畑に出る', 'ほかに猫はいない。縁側がある'], idle: 'お茶を飲んで、畑の話をした。' },
  ogawa: { name: '小川さん親子', looks: ['s-ogawa1', 's-ogawa2'], facts: ['家にいつも誰かがいる', '二歳の猫がいる。子どもはよく遊ぶ'], idle: '猫の絵を、一枚描いた。' },
  hayashi: { name: '林さん', looks: ['s-hayashi'], facts: ['夜は勤め。昼はずっと家にいる', '一人で静か。朝、帰ったら遊べる'], idle: '座ったまま、少し眠った。' },
  sakaki: { name: '榊さん', looks: ['s-sakaki'], facts: ['一人暮らし。昼は家にいる', '静かな家。庭に、紐や道具が多い'], idle: '新聞を、隅まで読んだ。', season: 1 },
  nakano: { name: '中野さん', looks: ['p-nakano'], facts: ['パン屋で働く。昼過ぎから家にいる', '二階の部屋に一人。午後によく遊べる'], idle: '朝に焼いたパンの話をした。', season: 1 },
  miura: { name: '三浦さん家族', looks: ['p-miura2', 'p-miura3'], facts: ['昼から子どもが家にいる', 'にぎやかで、毎日よく遊ぶ'], idle: '順番を守って、順番に手を振った。' },
  saeki: { name: '佐伯さん', looks: ['p-saeki'], facts: ['会社勤めで、昼は留守', '静かな部屋。寝る所は、はしごの上'], idle: '上着の毛を、大事そうに取った。' },
  mizuno: { name: '水野さん', looks: ['p-mizuno'], facts: ['家で翻訳の仕事。一日中いる', '静かな部屋。机のまわりに線が多い'], idle: '小さな声で、本を読んでいた。' },
  noda: { name: '野田さん夫婦', looks: ['p-noda1', 'p-noda2'], facts: ['七十代の夫婦。いつも家にいる', '猫と二十年暮らした。走る遊びは難しい'], idle: '前の猫の写真を、見せてくれた。' },
  kataoka: { name: '片岡さん夫婦', looks: ['p-kataoka1', 'p-kataoka2'], facts: ['十四歳の猫と、静かに暮らす', '通院に慣れている。日の当たる居間がある'], idle: '家の猫の、薬の飲ませ方を教えてくれた。' },
}
export const FAMILY_IDS = Object.keys(FAMILIES) as FamilyId[]

/** 施設に来るまで */
export const CAME: Record<Cat, { call: string; came: string }> = { ...fromNew(({ call, came }) => ({ call, came })),
  mugi: { call: '', came: '一緒に暮らした家から、施設へ来た。人のいる大部屋が、気に入ったようだ。' },
  sumi: { call: '', came: '一緒に暮らした家から、施設へ来た。場所が変わって、また少し隠れている。' },
  kohaku: { call: '', came: '一緒に暮らした家から、施設へ来た。その日のうちに、全部の寝床を試した。' },
  kiji: { call: '', came: '取り壊す空き家から来た猫。人の見える寝床を選んだ。' },
  azuki: { call: '「猫が増えすぎた家があります。一匹だけでも、先に」', came: '多くの猫と暮らしていた家から来た。八歳くらい。' },
  shiratama: { call: '「駐車場の白猫が、車が来ても動かないんです」', came: '車の音に、振り向かなかった。耳が聞こえないようだ。' },
  hachi: { call: '「物置で、子猫がずっと鳴いています」', came: '物置で、ひとりで鳴いていた。一歳になる前。' },
  maru: { call: '「父が施設に入るんです。猫を、連れて行けなくて」', came: '飼い主と暮らした毛布を、一枚持ってきた。十歳をこえている。' },
}
/** そばでの過ごし方 */
export type Way = 'still' | 'hand' | 'toy'
export const WAYS: Record<Way, { name: string; no: string }> = {
  still: { name: '黙って座る', no: 'しばらく、黙って座っていた。今日は、ここまで。' },
  hand: { name: '手の匂いを嗅がせる', no: '手を出すと、少しだけ下がった。今日は、ここまで。' },
  toy: { name: '羽根を動かす', no: '羽根が動くと、耳を伏せた。今日は、ここまで。' },
}
export const WAY_IDS = Object.keys(WAYS) as Way[]
/** 慣れるまでの、四つの姿 */
export const STAGE_SHORT = ['隠れている', '人前で食べる', '顔を出す', '慣れた'] as const
export type Turn = { clue: string; way: Way; ok: string }
/** 段階ごとの様子と、合う過ごし方 */
export const TURNS: Record<Cat, [Turn, Turn, Turn]> = { ...fromNew((c) => c.turns),
  mugi: [{ clue: '奥で小さく鳴いている。', way: 'still', ok: '返事の代わりに座っていたら、食べに来た。' }, { clue: '呼ぶと、鳴き返す。', way: 'hand', ok: '指の匂いを嗅いで、顔を出した。' }, { clue: '足元まで来て、見上げる。', way: 'hand', ok: '手に、頬を押しつけた。' }],
  sumi: [{ clue: '足音がするたび、箱の奥へ下がる。', way: 'still', ok: '背を向けて座った。しばらくして、皿の音がした。' }, { clue: '皿は空。目が合うと、また隠れる。物音がない時だけ、耳が立つ。', way: 'still', ok: '背を向けて座っていたら、箱から顔が出た。' }, { clue: '離れた所から、手のほうをじっと見ている。', way: 'hand', ok: '手の甲に、そっと額をつけた。' }],
  kohaku: [{ clue: '箱の中から、揺れる札だけを目で追っている。', way: 'toy', ok: '羽根の先に、前足だけ出した。夜、皿が空になった。' }, { clue: 'ごはんは食べる。動くものより、人が何をしているかが気になるようだ。', way: 'still', ok: '本を読んで待った。箱から顔を出して、のぞき込んだ。' }, { clue: '落ちた紐をくわえて、こちらを見ている。', way: 'toy', ok: '羽根を捕まえて、そのまま膝に転がった。' }],
  kiji: [{ clue: '戸の見える隅で、外の音を聞いている。人が動くと、体を低くする。', way: 'still', ok: '見える所に座っていた。背中の力が抜けて、食べ始めた。' }, { clue: '人が離れると、小さく鳴く。近くにいれば、鳴きやむ。', way: 'still', ok: '鳴くたびに、そこにいると分かるように座り直した。顔が出た。' }, { clue: '指の匂いを、確かめようとする。', way: 'hand', ok: '手を嗅いで、それから足に体をつけた。' }],
  azuki: [{ clue: '壁に背をつけて、低く唸る。こちらが動くと、大きくなる。', way: 'still', ok: '動かずにいた。唸り声が止まって、ごはんの音がした。' }, { clue: '二人になると、首を伸ばす。鼻が動いている。', way: 'hand', ok: '差し出した手を、長く嗅いだ。' }, { clue: '皿よりも、皿を持つ手を見ている。', way: 'hand', ok: '手から、ごはんを食べた。' }],
  shiratama: [{ clue: '戸の音には振り向かない。影が動くと、跳び上がる。', way: 'still', ok: '前から見える所に座った。目が合って、皿へ歩いた。' }, { clue: '指の動きを、箱の中からよく見ている。', way: 'toy', ok: '羽根を静かに動かした。箱から出て、目で追った。' }, { clue: '前から来た人に、自分から首を伸ばす。', way: 'hand', ok: '手のひらに、頭をあずけた。' }],
  hachi: [{ clue: '戸の前で鳴いている。近づくと、箱へ走る。', way: 'still', ok: '戸を閉めて、同じ部屋にいた。鳴きやんで、食べに来た。' }, { clue: '箱から前足だけ出して、床のごみをつつく。', way: 'toy', ok: '羽根を追って、箱から転がり出た。' }, { clue: '遊び疲れて、指に鼻を近づけてくる。', way: 'hand', ok: '手のひらを枕にして、寝た。' }],
  maru: [{ clue: '前の家の毛布に顔をうずめて、動かない。', way: 'still', ok: '毛布の端に、黙って座った。夜、少し食べた。' }, { clue: '名前を呼ぶと、耳が動く。手の匂いに、鼻が動いた。', way: 'hand', ok: '指を嗅いで、毛布から顔を上げた。' }, { clue: '日の当たる床で、隣を空けている。', way: 'still', ok: '隣に座ると、もたれて寝た。' }],
}
/** だれもそばにいられなくても、少しずつ慣れる */
export const ALONE = ['夜のうちに、皿が空になっていた。', '通りかかると、箱から顔を出していた。', '仲間の足に、体をつけてきたという。']
/** 慣れるうちに分かること。家族を考える手がかりになる */
export const KNOWN: Record<Cat, [string, string]> = { ...fromNew((c) => c.known),
  mugi: ['昼、人がいない部屋では鳴いて探す', '話し声は好き。騒がしいと、奥へ逃げる'], sumi: ['物音と、にぎやかな所が苦手', '持病があって、通院が続く'],
  kohaku: ['ひとりにすると、ひもや線で遊んで、止まらない', '毎日、たくさん走って遊びたい'], kiji: ['静かで、人の見える所が落ち着く', '人の姿が見えなくなると、鳴く'],
  azuki: ['ほかの猫がいると食べない', '静かな人が好き'], shiratama: ['耳が聞こえない。戸の開け閉めが危ない', '人の出入りが多いと、後ろから触られて驚く'],
  hachi: ['ひとりになると、ずっと鳴く', '相手がいるだけ、よく遊ぶ'], maru: ['薬が続く。高い所へは登れない', '昼は、人のそばの日なたで過ごす'],
}

type Talk = { go?: string; after?: string; later?: string }
/** 本編の五組と、猫の話。山口さんたち四組は、本編の TALKS を使う */
export const MORE: Record<'miura' | 'saeki' | 'mizuno' | 'noda' | 'kataoka', Record<OldCat, Talk>> = {
  miura: {
    mugi: { go: '「だっこは、むぎが来たい時だけ」息子が、紙に書いて冷蔵庫に貼るという。', after: '三浦さんの家のむぎは、二時になると玄関で鳴く。学校の鐘が聞こえるらしい。' },
    sumi: { later: '友だちの声が響いて、すみは箱の奥へ下がった。静かにできる部屋を、考えてくれるという。' },
    kohaku: { go: '「走る場所なら、あります」ひもは遊ぶ時だけ、と息子が約束した。', after: '三浦さんの家では、こはくが先に疲れたことが、まだ一度もない。' },
    kiji: { go: '「だれかしら、居間にいます」息子が、居間の隅に寝床の場所を空けるという。', after: '三浦さんの家のキジトラは、人数を数えてから寝る。友だちの分も、数える。' },
    azuki: { later: '「うちは、少しにぎやかすぎるかな」大人だけで、もう一度会いに来ることになった。' },
    shiratama: { later: '「玄関を、よく開けっぱなしにするんです」内側に柵を付けてから、また話すことになった。' },
    hachi: { go: '「誰かは、必ず遊べます」はちは、息子の靴ひもをほどいて待っていた。', after: '三浦さんの家のはちは、宿題の上で寝る。宿題は、少し遅れる。' },
    maru: { go: '「いちばん日の当たる所を、まるにあげる」息子が、床に線を引くという。', after: '三浦さんの家のまるは、床の線から、少しはみ出して寝ている。' },
  },
  saeki: {
    mugi: { later: '「昼は、鳴いても誰もいないんですね」働き方を変えられる春に、また話すことになった。' },
    sumi: { go: '持病のことを、先に話した。「静かなのだけが、取り柄の部屋です」通院は、土曜に行くという。', after: '佐伯さんの家のすみは、帰る時間になると、玄関の見える棚にいる。' },
    kohaku: { later: '「帰るのが、遅い日もあって」遊ぶ時間を作ってから、もう一度来ることになった。' },
    kiji: { later: '「昼は、誰も見えない部屋になります」一緒にいられる時間を作ってから、また来ることになった。' },
    azuki: { go: '「一人と一匹が、ちょうどいいです」あずきは、佐伯さんの鞄の匂いを長く嗅いだ。', after: '佐伯さんの家のあずきは、鞄の上で帰りを待つ。鞄は、二つになった。' },
    shiratama: { go: '「玄関は、二重になっています」帰った時は、先に灯りをつけると決めた。', after: '佐伯さんが灯りをつけると、しらたまが伸びをして出てくる。' },
    hachi: { later: '「昼の間、ずっと鳴かせてしまう」もう一匹迎えることも考えて、また来るという。' },
    maru: { later: '「寝る所が、はしごの上なんです」床で寝る支度をしてから、もう一度話すことになった。' },
  },
  mizuno: {
    mugi: { go: '「返事なら、一日中できます」むぎが鳴くたび、水野さんは小さくうなずいた。', after: '水野さんの家のむぎは、訳に詰まると鳴く。だいたい、合っている。' },
    sumi: { go: '持病のことを、先に話した。「電話も、鳴らないようにしてあります」すみは、本の陰に座った。', after: '水野さんの家のすみは、辞書の隣が定位置になった。' },
    kohaku: { later: '「机の下が、線だらけで」全部しまえる棚が届いたら、また来ることになった。' },
    kiji: { go: '「机から、部屋じゅう見えます」キジトラは、椅子の横で鳴くのをやめた。', after: '水野さんの家のキジトラは、椅子が鳴ると顔を上げ、また寝る。' },
    azuki: { go: '「話しかけるのは、訳す時だけです」あずきは、その声に耳を向けた。', after: '水野さんの家のあずきは、原稿の束を枕にしている。' },
    shiratama: { go: '「顔を上げれば、目が合う机にします」戸には、鈴でなく札を付けるという。', after: '水野さんの家のしらたまは、机の向かいで、画面をのぞき込んでいる。' },
    hachi: { go: '「一時間ごとに、休憩があります」その休憩を、遊ぶ時間にするという。', after: '水野さんの家のはちは、休憩の時間を、水野さんより正しく知っている。' },
    maru: { go: '「窓の下に、寝床を置けます」まるは、水野さんの膝掛けに乗った。', after: '水野さんの家のまるは、日なたと机の間を、一日一往復する。' },
  },
  noda: {
    mugi: { go: '「一日中、話し相手がおりますよ」抱き上げなくても、隣にいればいいと言った。', after: '野田さんの家のむぎは、夫婦の話に、必ず途中から入ってくる。' },
    sumi: { go: '持病のことを、先に話した。「病院なら、二人とも通い慣れております」もしもの時は、娘さんが迎えに来る。', after: '野田さんの家のすみは、薬の時間が、三人おそろいになった。' },
    kohaku: { later: '「走る遊びには、もう付き合えませんで」遊びに来てくれる孫のことを、聞いてみるという。' },
    kiji: { go: '「どちらかは、必ず見える所におります」鳴いたら、二人で返事をするという。', after: '野田さんの家のキジトラは、縁側と台所の、ちょうど間で寝ている。' },
    azuki: { go: '「急ぎません。二十年、猫とそうしてきました」あずきは、二人の間まで来た。', after: '野田さんの家のあずきは、こたつの、いちばん静かな角にいる。' },
    shiratama: { go: '「足音で分からないなら、手を振りましょう」二人とも、前から近づいた。', after: '野田さんの家のしらたまは、手を振ると、しっぽを振り返す。' },
    hachi: { later: '「元気だねえ。こっちが先に寝ちゃうよ」もう少し落ち着いた頃に、また会いに来るという。' },
    maru: { go: '「年寄り同士、よろしく」もしもの時は、娘さんが迎えに来ると約束した。', after: '野田さんの家のまるは、昼寝の時間が、三人そろってきた。' },
  },
  kataoka: {
    mugi: { go: '「うちの子は、もう耳が遠いので」にぎやかな返事も、大丈夫だという。', after: '片岡さんの家のむぎは、年上の猫の隣で、少し小さな声で鳴く。' },
    sumi: { go: '持病のことを、先に話した。「薬なら、毎日やっています」部屋は、しばらく分けるという。', after: '片岡さんの家のすみは、年上の猫と、窓の両端に座っている。' },
    kohaku: { later: '「うちのおばあちゃんが、びっくりしちゃうかな」部屋を分ける工夫をして、また来るという。' },
    kiji: { go: '「昼も、猫と私がいますから」年上の猫とは、ふすま越しに始める。', after: '片岡さんの家のキジトラは、ふすまの向こうの猫と、朝の挨拶をする。' },
    azuki: { later: '「猫がいる家は、この子にはつらいですね」二部屋を行き来できるか、試してみるという。' },
    shiratama: { go: '「戸は、必ず閉める癖がついています」年上の猫とは、ガラス越しに始める。', after: '片岡さんの家のしらたまは、年上の猫の歩く先を、いつも見ている。' },
    hachi: { later: '「十四歳に、子猫の相手は重いかしら」もう少し大きくなったら、また会うことになった。' },
    maru: { go: '「日なたなら、二匹分あります」まるは、奥さんの上着の上で寝た。', after: '片岡さんの家の日なたには、丸い背中が二つ並んでいる。' },
  },
}
/** 前に「また来ます」と言った人が、支度をして戻ってきた時 */
export const AGAIN = '「この前の話、家で考えて、支度してきました」写真を見せながら、ひとつずつ話してくれた。'
export const AFTER = 'の家で、新しい居場所を見つけた。'

export type Goods = 'cell' | 'hall' | 'foster' | 'den' | 'tower' | 'board' | 'fund' | 'stock' | 'seat' | 'town'
/** season は、並び始める季節。effect は、段階ごとの効き目（はじめ、Lv1、Lv2 …）。空の物は、engine.ts の effectOf が、今の施設から数える */
export const SHOP: Record<Goods, { name: string; note: string; prices: number[]; season?: number; effect: string[] }> = {
  cell: { name: '個室を増やす', note: '一度に迎えられる猫が、一匹増える。夏からは、隣の町の猫も、季節に一匹多く助けられる。季節の終わりの、隣の町からのお礼も増える', prices: [22, 45], effect: [] },
  hall: { name: '大部屋を広げる', note: '寝床が二つ増える。夏からは、隣の町の猫も、季節に一匹多く助けられる', prices: [30], effect: [] },
  foster: { name: '預かりさんの支度', note: '預かってもらえる猫が、一匹増える。預かりさんの家でも、一日早く慣れる', prices: [16, 34, 70], effect: [] },
  den: { name: '隠れ家の寝床', note: '怖がりの猫が、ひとりでも早く慣れる', prices: [14, 36], effect: ['一歩に五日', '一歩に四日', '一歩に三日'] },
  tower: { name: '猫の塔', note: '大部屋の猫が、一日休めば元気になる', prices: [20], season: 1, effect: ['二日休むと元気', '一日休むと元気'] },
  board: { name: '町の掲示板', note: '会いたいという手紙が、早く届く', prices: [18, 40], season: 1, effect: ['四日ごと', '三日ごと', '二日ごと'] },
  fund: { name: '治療の積み立て', note: '猫にかかる医療費が、軽くなる', prices: [24, 46, 90], season: 1, effect: [] },
  stock: { name: 'ごはんと砂の棚', note: 'まとめて買えて、毎朝の支払いが減る', prices: [20, 44, 80, 130], effect: ['そのまま', '毎朝−1,000円', '毎朝−2,000円', '毎朝−3,000円', '毎朝−4,000円'] },
  seat: { name: 'カフェの席', note: '暮らしの合う猫に会えた組が、長くいてくれる', prices: [26, 48, 80, 130, 200], season: 1, effect: [] },
  // 建てる物と買う物が済んだ後も、町のために使える
  town: { name: '町の猫の手術', note: '外で暮らす猫の、手術の日に使う', prices: Array<number>(120).fill(24), season: 3, effect: [] },
}
export const SHOP_IDS = Object.keys(SHOP) as Goods[]

/** お金は、千円を一として数える。画面には、円で出す。第1章の貯金と、同じお金 */
export const yen = (n: number): string => `${(n * 1000).toLocaleString('ja-JP')}円`
/** food は、施設の猫一匹の、一日のごはんと砂。rent は、一日の家賃と光熱。vet は、一匹のはじめの医療（検査、ワクチン、手術）。treat は、持病のある猫の治療で、はじめの医療に足す。adopt は、家族になる時にもらう譲渡費用で、医療費の一部にあたる。wait は、はじめの春に、家賃を待ってもらう日数。suit は、カフェで暮らしの合う猫に会えた組の、お礼。thanks は、家族が決まった家からの寄付。fit は、初めの話で暮らしがよく合った時に、その家の知り合いからも届く分。どちらも腕前で変わる */
export const COINS = { start: 40, gift: 6, spring: 6, guest: 2, suit: 6, lively: 1, /** 合う過ごし方ができた時 */ glad: 3, vet: 12, treat: 18, fair: 4, fund: 2, clinic: 2, adopt: 14, /** 夏から、季節のはじめに届く、町の募金 */ box: 60, thanks: 4, fit: 8, food: 1, rent: 3, wait: 10 }
/** 次の季節の支度。夏の開店、秋の台風の備え、冬の暖房。その後は、少しずつ増える */
export const PREP = { name: ['春の支度', '夏の支度', '秋の支度', '冬の支度'], note: ['毛布と、子猫のミルク', 'カフェの、机と床と登録', '台風の備えと、毛布の入れ替え', '暖房と、窓の直し'], cost: [0, 15, 40, 70], more: 4, max: 90 }
export const prepCost = (season: number): number => PREP.cost[season] ?? Math.min(PREP.max, PREP.cost[3] + (season - 3) * PREP.more)
/** 借りていても、季節の初めに手元に残るお金と、毎朝返す枚数 */
export const LOAN = { keep: 12, back: 3, /** 毎朝の返済は、手元にこの額を残して、それより多い分をみな返す */ hold: 20, /** 借りているお金が、この額になったら、その先は町の人が持ち寄る */ max: 260, /** 町の人への、お礼の割合 */ gift: .1 }
/** 季節の六匹が早く決まると、残りの日は、空いた個室で隣の町の猫を短く預かる。その一日の、個室一つのお礼 */
export const SPARE = { days: 25, coins: 1 }
/** 一日にできること */
export const SLOTS = 2
/** 個室・大部屋・預かりさんの、はじめの数 */
export const ROOM = { cell: 2, hall: 4, foster: 1 }
/** 春に、新しい相談が来る日。第1章の猫がいる時と、だれもいない時。部屋が空いて待つ猫がいなければ、早く来る */
export const CALLS = [1, 3, 5, 7]
export const CALLS_EMPTY = [1, 1, 3, 5]
/** 夏と秋は、季節の初めの日に二件 */
export const CALLS_NEXT = [1, 1, 4, 6, 9, 12]
/** 秋の、しばらく預かる出来事。始まる日と、預かる日数 */
export const OVER_FROM = 4
export const OVER_DAYS = 5
/** だれも行けない時に、預かりさんの知り合いが迎えに行くまでの日数 */
export const HELP = 4
/** 検査を頼めない時に、先生が寄ってくれるまで。面会できない時に、仲間が代わりに会うまで */
export const VISIT = 6
export const COVER = 5
/** 譲渡会は、七日ごと。一度に会えるのは四組 */
export const FAIR = 7
export const BOOTHS = 4
export const TRIAL = 3
/** 「また来ます」と言った人が戻るまで、ひとりで慣れるまで */
export const BACK = 5
/** 選ばなかった人から、ほかの猫への手紙が届くまで */
export const NEXT = 2
export const SETTLE = 5
/** 掲示の写真を見て、手紙が届く間 */
export const LETTER = 4
/** 一つの家で暮らす猫は、二匹まで */
export const HOME = 2
/** 寒い夜が来る日と、毛布を配る代金と、早く落ち着く日数 */
export const COLD = { day: 3, coins: 6, days: 2 }
/** カフェに一度に出る猫と、来る人の組 */
export const OUT = 3
export const GUESTS = 2

export const TEXT = {
  star: '預かりさんの家から、{cat}が来た。春のあいだに、顔を出すようになった。検査も、済んでいる。',
  first: { sumi: '施設の、はじめての朝。仲間が、ごはんを運んでくれた。\nすみのそばに、行ってみよう。', elder: '施設の、はじめての朝。仲間が、ごはんを運んでくれた。\n家族を探すために、写真を撮ってみよう。', none: '施設の、はじめての朝。洗った毛布を敷いた個室が、空いている。\n電話が鳴った。迎えに行こう。' },
  /** はじめの日の夜。二日目の朝に、来てくれる人を選ぶ */
  hands: '施設の貼り紙を見た人たちが、手伝いたいと、会いに来る。',
  /** 結びの後の、季節の始まり。年ごとに変わる */
  more: [
    ['春。庭の水が、ぬるくなった。\n子猫の相談が、続きそうだ。', '春。種の袋を配る車が、町を回っている。\n電話が、朝から鳴っている。', '春。去年の子猫の家から、写真が届いた。\n今年の電話も、鳴り始めた。', '春。施設の看板を、塗り直した。\n新しい猫を迎えよう。'],
    ['夏。学校が休みになった。\n見学の人が、一組多く来る。', '夏。すだれを、窓にかけた。\nカフェに来る人が、一組多い。', '夏。氷を、水の皿に一つずつ入れた。\n休みの間は、一組多く来る。', '夏。入口の打ち水が、すぐ乾く。\n見学の人が、一組多く来る。'],
    ['秋。毛布を、日に干した。\n前に送り出した家からも、電話が来る。', '秋。窓を、少しだけ開けておく。\n涼しい風に、猫の鼻が動いた。', '秋。庭の柿が、色づいた。\n相談の電話が、また鳴る。', '秋。長く続けた施設に、五度目の秋が来た。\nこの季節で、一区切りにしよう。'],
    ['冬。窓が、朝は少しくもる。\n寒い夜の支度をしながら、電話を待つ。', '冬。暖かい部屋に、猫が集まる。\n外の猫の相談が、増えてきた。', '冬。町に、毛糸の帽子が増えた。\n電話の向こうで、雪の話をしている。', '冬。湯たんぽを、数えて並べた。\n今年も、迎えに行こう。'],
  ],
  then: ['日が、少し長くなった。\n空いた個室に、洗った毛布を敷く。', '夕方の風が、涼しくなった。\n空いた個室に、洗った毛布を敷く。', '壁の写真を、並べ直した。\n空いた個室に、洗った毛布を敷く。', '寒い朝が、減ってきた。\n空いた個室に、洗った毛布を敷く。'],
  /** 最後の秋の、終わり */
  close: '施設を開いてから、五度目の秋が終わる。\n送り出した猫は、町のあちこちで寝ている。\n明日の当番は、若い人たちが決めた。電話は、だれかが取ってくれる。',
  cold: { title: '今夜は、冷えるという', text: '毛布を配れば、まだ慣れていない猫も、少し早く落ち着く。', yes: '毛布を配る', no: '仲間の湯たんぽで過ごす', done: '寒い夜。もらった毛布の上で、朝まで同じ形で寝ていた。' },
  /** 町の手術に使った回数ごとの、町の様子 */
  town: { bought: '町の獣医さんの、手術の日に使われる。', steps: { 1: '駅の裏の三匹が、手術を済ませて、元の場所に戻った。', 3: '餌やりの当番表に、名前が増えた。', 6: '町内会が、手術の日の車を出してくれるようになった。', 10: '隣の町から、やり方を教えてほしいと電話が来た。', 15: '町の猫の、ほとんどの耳に、手術の印がある。', 25: '餌場の猫が、去年より二匹少ない。みんな、よく太っている。', 40: '町の外猫は、年を取った猫ばかりになった。当番の人が、毛布を配っている。' } as Record<number, string>, calls: '町の手術が進んで、外で生まれる子猫の相談は、前より減ったという。' },
  starts: ['', '夏。店の支度が、整った。\n今日は、奥の部屋の猫カフェを、はじめて開ける日。\n施設を大きくする時は、季節に一つ、町の人が手伝ってくれるという。', '秋。台風の後で、相談の電話が増えた。'],
  ends: ['春の猫に、みんな家族ができた。', '夏の六匹も、行き先が決まった。', '秋の六匹も、行き先が決まった。'],
  next: ['空いた個室に、洗った毛布を敷いた。\n電話が鳴る。町の人からの、相談だった。', '譲渡会の札をしまうと、風が涼しい。\n電話が鳴る。', '壁の写真が、二段になった。\n朝になれば、また電話が鳴る。'],
}
