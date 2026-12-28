// 従業員とボランティア。だれに何を頼めるかと、来る日と、言葉。すべて下書き
import type { Act } from './civic.ts'
/** branch は、駅前の部屋。カフェをひとりでできる人に頼め、経験はカフェに数える */
export type Job = 'cafe' | 'vet' | 'fetch' | 'care' | 'branch'
/** 一日の終わりに、この順で進める。検査が済むと個室が空き、迎えに行ける */
export const JOBS: Job[] = ['branch', 'cafe', 'vet', 'fetch', 'care']
export type StaffId = 'kinoshita' | 'matsuda' | 'ishii' | 'hara' | 'miyamoto' | 'kobayashi' | 'daniel' | 'linh' | 'emma' | 'sano'

export interface Worker {
  name: string
  /** これまでにしてきたこと。できる仕事は、ここから決まる */
  was: string
  /** 会った時の一言 */
  hello: string
  /** はじめから任せられる仕事と、一緒にするうちに覚えられる仕事 */
  can: Job[]
  learn: Job[]
  /** 働いた日のお給料。0 はボランティア。できる仕事の数だけで決まり、出身や年齢では変わらない */
  wage: number
  /** 会える季節と、その何日目か */
  from: [season: number, day: number]
  /** ボランティアが来る日（七日のうち）。用事で来られない日もある */
  days?: number[]
  /** この町への活動を、一度してから会える */
  met?: Act
  /** ほかの言葉でも、施設の案内を作れる */
  speaks?: string
}
export const STAFF: Record<StaffId, Worker> = {
  kinoshita: { name: '木下さん', was: '猫のお世話は、はじめて', hello: '「掃除でも何でも。猫に、慣れてもらえたら」', can: ['care'], learn: ['fetch'], wage: 0, from: [0, 2], days: [3, 6, 0] },
  matsuda: { name: '松田さん', was: '近所で店をしている。車がある', hello: '「店の手の空く日なら、車を出せるよ」', can: ['fetch'], learn: ['care'], wage: 0, from: [0, 4], days: [1, 3, 5] },
  ishii: { name: '石井さん', was: '動物病院で働いていた', hello: '「往診の付き添いなら、すぐにできます」', can: ['vet', 'care'], learn: ['fetch'], wage: 3, from: [0, 1] },
  hara: { name: '原さん', was: '配達の仕事をしていた。車がある', hello: '「道なら、任せてください。猫は、静かに運びます」', can: ['fetch'], learn: ['care', 'cafe'], wage: 2, from: [0, 1] },
  miyamoto: { name: '宮本さん', was: '喫茶店で働いていた', hello: '「お茶は得意です。猫のことは、教えてください」', can: ['cafe'], learn: ['care'], wage: 2, from: [0, 1] },
  kobayashi: { name: '小林さん', was: '働くのは、はじめて。猫と暮らしている', hello: '「メモを取りながら、覚えます」', can: [], learn: ['care', 'fetch', 'vet', 'cafe'], wage: 1, from: [0, 1], speaks: '英語' },
  daniel: { name: 'ダニエルさん', was: 'ブラジル出身。この町で育ち、食堂の店長をしていた', hello: '「仕入れで、毎朝運転していました。店も、車もできます」', can: ['cafe', 'fetch'], learn: ['care'], wage: 3, from: [0, 1], speaks: 'ポルトガル語' },
  linh: { name: 'リンさん', was: 'ベトナム出身。日本の学校で、動物看護を学んだ', hello: '「検査の手伝いは、実習でたくさんしました」', can: ['vet', 'cafe'], learn: ['care'], wage: 3, from: [0, 1], speaks: 'ベトナム語' },
  emma: { name: 'エマさん', was: 'イギリス出身。庭木の手入れの仕事をしている', hello: '「仕事のない日に、猫のそばで本を読んでもいいですか」', can: ['care'], learn: ['fetch'], wage: 0, from: [1, 2], days: [2, 4, 0], speaks: '英語' },
  sano: { name: '佐野さん', was: '小学校の先生をしている', hello: '「休みの日なら、手が空いています。待つのは、得意です」', can: ['care'], learn: ['fetch'], wage: 0, from: [2, 2], days: [1, 5, 6], met: 'school' },
}
export const STAFF_IDS = Object.keys(STAFF) as StaffId[]

export const JOB: Record<Job, { name: string; note: string; alone: string; best: string; perk: string; /** はかどりが変えること */ what: string }> = {
  cafe: { name: 'カフェ', note: '元気な猫と、店を開ける', alone: '{name}は、猫の休みたい時が、分かるようになった。店の仕事に、慣れてきた。', best: '{name}に会いに来る人も増えた。店は、もう安心。', perk: '来る人が、一組多い', what: 'お茶代' },
  vet: { name: '検査', note: '往診に付き添う', alone: '{name}は、往診の段取りを覚えた。付き添いに、慣れてきた。', best: '{name}がいると、診察台の猫が、じっとしている。検査は、もう安心。', perk: '一度に、一部屋多く診てもらえる', what: '付き添いの進み' },
  fetch: { name: '迎え', note: '相談の猫を、迎えに行く', alone: '{name}は、キャリーに布をかける順番を覚えた。迎えに、慣れてきた。', best: '{name}の車では、猫が鳴きやむという。迎えは、もう安心。', perk: '車での様子から、まだ早い過ごし方が、一つ分かる', what: '迎えの進み' },
  care: { name: 'お世話', note: 'まだ慣れない猫の、そばにいる', alone: '{name}は、猫の隣に、静かに座れるようになった。お世話に、慣れてきた。', best: '{name}の足音に、猫が隠れなくなった。お世話は、もう安心。', perk: '同じ日に、もう一匹のそばにもいる', what: '猫の慣れる早さ' },
  branch: { name: '駅前', note: '予約の人と、猫を会わせる', alone: '{name}は、駅前の部屋にも、慣れてきた。', best: '{name}に会いに来る人も増えた。店は、もう安心。', perk: '一日に、二組会える', what: '予約の進み' },
}
/** はじめに来てもらえる従業員の数。スタッフの部屋を建てると増える。ボランティアは数えない */
export const SEATS_PAID = 2
/** 雇う時の手続き。だれを雇う時にも、同じように出す */
export const PAPERS = 'ここに出ているお給料は、施設が出す分。残りは、町の助成でまかなう。来てもらう時は、働く条件を書いた紙を、一緒に読む。外国籍の人には、来てもらうと決まった後に、在留カードを見せてもらい、ハローワークに届ける（特別永住者の人は、いらない）。'

/** 敷地に建てる物。一度に一つだけ工事をする */
export type Build = 'cells' | 'clinic' | 'staff' | 'branch'
export const BUILD: Record<Build, { name: string; note: string; prices: number[]; done: string; /** 工事か、支度にかかる日数 */ days: number; season: number }> = {
  cells: { name: '個室の棟', note: '個室が二つ増える。隣の町の猫も、合わせて四匹まで、二匹多く助けられる', prices: [90], done: '新しい個室に、朝の光が入っている。', days: 5, season: 1 },
  clinic: { name: '診察室', note: '医療費が軽くなり、一度に診てもらえる部屋が、一つ増える', prices: [70], done: '往診の先生が、道具を置く棚を決めていった。', days: 5, season: 1 },
  staff: { name: 'スタッフの部屋', note: '雇える従業員が、一人増える', prices: [50, 90], done: '休む場所ができて、みんなの声が明るい。', days: 5, season: 1 },
  branch: { name: '駅前の部屋', note: '大勢が苦手な猫も、一組ずつ人に会える', prices: [80], done: '窓から、電車が見える。猫が二匹、泊まれる。', days: 7, season: 3 },
}
export const BUILD_IDS = Object.keys(BUILD) as Build[]

/** 腕前。だれでも、どの仕事もできる。レベルで変わるのは、一日にはかどる分だけ */
export const MAX = 5
/** レベルごとの、はかどり（%）。Lv1 から順に */
export const PACE = [40, 70, 100, 125, 150]
/** そのレベルになる経験。はたらくと一つ、自分と一緒にすると二つ増える */
export const NEED = [0, 3, 8, 14, 26]
/** はじめの経験。してきた仕事は Lv3、覚えの早い仕事は Lv2、ほかは Lv1 から */
export const FROM = { can: 8, learn: 3, other: 0 }
/** 良いことが一つ増えるレベル */
export const PERK = 4
/** はかどり100%のお世話で、慣れるのが早まる日数 */
export const CARE = 2
/** 自分の腕前。ひとりで何でもするので、Lv2 から、ゆっくり育つ。よく考えてすると、経験が多く入る */
export type Mine = 'care' | 'fetch' | 'vet' | 'meet' | 'cafe'
export const MINE: Mine[] = ['care', 'meet', 'cafe', 'vet', 'fetch']
export const MY_NEED = [0, 0, 14, 36, 70]
/** 自分の腕前の名前と、効き目 */
export const MINE_NOTE: Record<Mine, [string, string]> = {
  care: ['お世話', '合う過ごし方の後、次の一歩が早まる'], meet: ['面会', '家族が決まった家から届く寄付が、増える。Lv4 で、聞けることが三つになる'], cafe: ['カフェ', 'お茶代が増える'], vet: ['検査', '検査の後、猫が早く落ち着く'], fetch: ['迎え', '来たばかりの猫が、早く落ち着く'],
}

export const SAID = {
  cafe: '{name}が、店を開けた。', visit: '{family}が、{cat}に会いたいという。', quiet: '猫と、ゆっくりした一日だった。',
  vet: '{name}が付き添って、{cat}の検査が済んだ。', fetch: '{name}が、{cat}を迎えに行った。',
  care: ['{name}が、{cat}の隣で、本を読んでいた。', '{name}が掃除をする間、{cat}が、箱から見ていた。', '{name}の声に、{cat}の耳が向いた。'],
  part: '{name}は、{job}の支度を進めた。あと{left}%。', level: '{job}が、Lv{lv}になった。',
  with: '{name}と、一緒に{job}をした。', short: '{name}には、休んでもらった。施設のお金が、少し足りない。', away: '{name}は、明日は用事で来られない。',
}
