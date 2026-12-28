import { ASKS, SEE } from './visit.ts'
import { COOL, feelOf, likeOf, mannerOf, reactOf, RETURN, SHY_AWAY, SIGN, TEACH, type Feel } from './heart.ts'
import { FURNITURE_IDS, type FurnitureId } from '../data/furniture.ts'
import { ELDER_IDS, NEWCOMER_IDS, TALKS, type Elder } from '../data/chapters.ts'
import type { CaseId } from '../data/town.ts'
import { FOLLOW, HAND, HAVE, HOMES, LATER, NEEDS, NEW, OVER, SIBLINGS, TOGETHER, type Need, type NewCat } from './more.ts'
import { BUILD, BUILD_IDS, CARE, FROM, JOB, JOBS, MINE, MY_NEED, NEED, PACE, PERK, SAID, SEATS_PAID, STAFF, STAFF_IDS, type Build, type Job, type Mine, type StaffId } from './staff.ts'
import { ACT_IDS, BRANCH, CIVIC, CIVIC_FROM, ECHO, NEWSDAY, QUIET, ROUNDS, STAYS, VISITS, type Act } from './civic.ts'
import { PLAN, PLAN_COST, PLAN_DAYS, PLAN_FROM, PLAN_IDS, PLAN_NEWSDAY, type Plan, type Planned } from './plans.ts'
import { AIMS, CHEER, NIGHTS, type Aim } from './aims.ts'
import { AID, BACKERS, GRANT, HANDY, KEEP, LEND, WARE, type Ware, LATE } from './funds.ts'
import { ACTS, FLOOR, LIVELY, MEET, MIX, REGULAR } from './parts.ts'
import { farHomes, isExtra, NEAR, NEAR_TEXT, type ExtraCat, type Far } from './near.ts'
import { EXTRA_IDS, EXTRA_PER, PER, POOL, POOL_IDS, setOf, TWIN, YEARS, type PoolCat } from './pool.ts'
import { AFTER, AGAIN, ALONE, BACK, BOOTHS, NEXT, CALLS, CALLS_EMPTY, CALLS_NEXT, CAME, CAT_IDS, CATS, CLOSER, COINS, COLD, COME_BACK, COVER, FAIR, FAMILIES, FAMILY_IDS, FRESH, FINALE, FRIENDS, GUESTS, HELP, HOME, KNOWN, LAST, LETTER, LOAN, MEETS, MORE, NEWS, NIGHT, OUT, OVER_DAYS, OVER_FROM, PAIRS, prepCost, ROOM, seasonOf, SEASONS, SETTLE, SHOP, SHOP_IDS, SLOTS, SPARE, STATE_IDS, TEXT, TRIAL, TURNS, VISIT, WAYS, yen, type Cat, type FamilyId, type Goods, type OldCat, type Place, type State, type Way } from './data.ts'

/** wait 迎えを待っている / foster 預かりさんの家 / cell 個室 / hall 大部屋 / branch 駅前の部屋 / trial トライアル / home 家族 */
export type Where = 'wait' | 'foster' | 'cell' | 'hall' | 'branch' | 'trial' | 'home'
export interface Life {
  at: Where
  /** 個室か大部屋の、何番目の寝床か */
  spot: number
  /** 今の居場所になった日 */
  since: number
  came: number
  /** 慣れるまでの四つの姿。3 で、人のそばに来る */
  stage: number
  /** 今の姿になった日 */
  grew: number
  vet: boolean
  /** この姿の間に試した、合わなかった過ごし方 */
  tried: Way[]
  /** 迎えの車での様子から分かった、まだ早い過ごし方 */
  hint?: Way
  /** 最後に一歩近づいた日。grew は、早く落ち着いた分だけ前にずれる */
  step?: number
  /** カフェに出た次の日は 0。休むと増えて、2 で元気いっぱい */
  rest: number
  family?: FamilyId
  /** 腕前のおかげで、早く落ち着いた分（%）。100 で、一日ぶん */
  calm?: number
  /** 掲示を見た手紙が、最後に届く順番だった日。grew がずれても、順番は飛ばない */
  wrote?: number
  /** 初めの話で、暮らしがよく合った家へ行った */
  fit?: boolean
  /** 暮らしと合わない所が残ったまま、トライアルを始めた。訪ねるか、続けるうちに、支度が整う */
  gap?: Need
  /** 家の人の接し方が、猫に合っていない。訪ねて伝えるか、続けるうちに、慣れる */
  cool?: boolean
  /** 猫が、自分から選んだ家。最後の日が、一日早く来る */
  love?: boolean
  /** 訪ねた時に、家の人へ伝えた接し方 */
  taught?: Way
  /** 第1章から、預かりの約束で暮らしている */
  lent?: boolean
  /** 紹介の写真を撮ってある */
  photo?: boolean
  /** 駅前の部屋に、寝床がある。トライアルの間も、空けておく */
  away?: boolean
  /** トライアルの間に訪ねて、答えた相談 */
  told?: { ask: number; pick: 0 | 1 }
}
export interface Letter { family: FamilyId; cat: Cat; day: number; again?: boolean }
/** 猫の記録の一行。pose は、その時の姿 */
export interface Note { day: number; cat: Cat; text: string; rank: number; pose?: string }
export type CafeStep =
  | { kind: 'open' | 'glad' | 'idle'; family: FamilyId; text: string }
  | { kind: 'come'; family: FamilyId; cat: Cat; text: string; pose: string }
  | { kind: 'cat'; cat: Cat; text: string; pose: string }
export type Scene =
  | { k: 'stay'; cat: Cat; way: Way | null; ok: boolean; text: string; /** 一歩近づいた */ near?: boolean }
  | { k: 'fetch'; cat: Cat; to: 'cell' | 'foster' }
  | { k: 'vet'; cats: Cat[] }
  /** 隣の町の家族へ、送り出した */
  | { k: 'send'; cat: ExtraCat; pick: 0 | 1 }
  | { k: 'meet'; letter: Letter; said: 'go' | 'wait' | null; both?: boolean; /** 聞いたこと */ asked?: Need[]; /** 同じ猫に会いに来た、もう一組 */ rival?: { letter: Letter; asked: Need[] }; /** 選ばなかった組と、次に会いたい猫 */ passed?: { family: FamilyId; cat?: Cat } }
  | { k: 'cafe'; cats: Cat[]; steps: CafeStep[]; letters: Letter[]; earned: number; /** 暮らしの合う猫に会えた組 */ suits?: number; /** 開いている間に一度、過ごし方を選ぶ。at は、steps の何番目で選ぶか */ ask?: { cat: Cat; family: FamilyId; at: number; way: Way | null; ok?: boolean } }
  | { k: 'fair'; families: FamilyId[]; said: { family: FamilyId; cat: Cat | null; go: boolean; text: string }[] }
  | { k: 'civic'; act: Act; round: number; pick: 0 | 1 | null }
  | { k: 'visit'; cat: Cat; text: string; ask: number; pick: 0 | 1 | null; /** 家の人に伝えた接し方 */ way?: Way }
/** 手伝ってくれる人。duty はふだんの担当、today は今日だけの変更、done は仕事ごとの回数 */
export interface Helper { duty: Job | 'off'; today: Job | 'off' | null; done: Partial<Record<Job, number>>; /** 途中まで進めた仕事（%）。100 で、一つ済む */ prog?: Partial<Record<Job, number>>; /** 今は、休んで待っている。覚えたことは残る */ out?: boolean }
/** 任せた仕事の結果の一行 */
export interface Report { who: StaffId; text: string; cat?: Cat; up?: string; job?: Job }
export interface Team {
  staff: Partial<Record<StaffId, Helper>>
  /** 夜に一度、声をかけてくれた人 */
  asked: StaffId[]
  /** 今日の、任せた仕事とお給料 */
  report: Report[]
  paid: number
  /** 今日、自分でした仕事 */
  mine: Job[]
  /** はじめに、だれと始めるかを決めた */
  picked: boolean
}
/** 敷地に建った物の数と、今の工事。fresh は、今朝できた物 */
export interface Site { built: Record<Build, number>; /** 三年目からの、大きな計画 */ plan: Record<Plan, Planned>; now: { what: Build | Plan; until: number } | null; fresh: Build | Plan | null }
/** 町への活動。chose は回ごとに選んだこと、last は最後にした季節、echo は後から届く続き */
export interface Civic { chose: Record<Act, (0 | 1)[]>; last: Record<Act, number>; echo: { act: Act; round: number; day: number } | null; /** 今朝の、町からの知らせ */ news: string | null }
/** お金の出入り。food ごはんと砂、made 設備と建物、prep 季節の支度、back 返したお金、loan 借りたお金、help 足りない分を、町の人が持ち寄ったお金。adopt 譲渡費用、ware グッズの売り上げ、make グッズを作るお金、grant 助成金、aid 隣の町の治療、keep 建物の維持、bank 融資、dues 融資の返済 */
export type Flow = 'gift' | 'cafe' | 'thanks' | 'food' | 'rent' | 'vet' | 'wage' | 'made' | 'prep' | 'back' | 'loan' | 'help' | 'lent' | 'other' | 'adopt' | 'ware' | 'make' | 'grant' | 'aid' | 'keep' | 'bank' | 'dues' | 'box'
export type Book = Partial<Record<Flow, number>>
export interface Loop {
  v: 2
  seed: number
  /** 春、夏、秋に来る猫。前からの記録には、ない */
  cast?: Cat[][]
  day: number
  coins: number
  /** 今日、もう使った枠 */
  used: number
  phase: 'day' | 'evening' | 'end'
  scene: Scene | null
  cats: Partial<Record<Cat, Life>>
  /** これまでに届いた相談の数と、最後に届いた日 */
  calls: number
  called: number
  letters: Letter[]
  /** 「また来ます」と言った人が戻る日 */
  later: Letter[]
  goods: Record<Goods, number>
  bought: boolean | Goods
  /** 朝の知らせ */
  mail: Note[]
  notes: Note[]
  /** 今日カフェに来る人 */
  guests: FamilyId[]
  opened: boolean
  fairs: number
  /** 春 0、夏 1、秋 2。その後は、冬 3、二年目の春 4 …と続く。starts は、それぞれの季節が始まった日 */
  season: number
  starts: number[]
  /** 譲渡した家の人が入院して、しばらく預かっている猫。over 済みなら、もう起きない */
  over: { cat: Cat; until: number } | null
  overs: number
  /** 寒い夜のことを決めた、いちばん新しい冬 */
  chill: number
  /** 町の相談で知り合い、猫を迎えたいと言ってくれた人 */
  friends: FamilyId[]
  /** した事の数。施設とカフェの割合を見る */
  did: Record<Exclude<Scene['k'], 'send'>, number>
  team: Team
  site: Site
  civic: Civic
  /** 自分の腕前の経験 */
  me: Record<Mine, number>
  /** 今の場面で入った経験。閉じると消える */
  gain?: { m: Mine; n: number; up: boolean }
  /** 町の人から借りているお金 */
  debt: number
  /** 今日と、この季節の、お金の出入り */
  today: Book
  book: Book
  /** 今カフェに置いているグッズと、残りの数 */
  ware: { k: Ware; left: number } | null
  /** 助成金。申し込んだ季節と、届く日と、額。届いた後は 0 */
  grant: { season: number; day: number; coins: number } | null
  /** 町の人が、設備か建物を手伝ってくれた、いちばん新しい季節 */
  hand?: number
  /** この季節に、町の人が出してくれた医療費 */
  given?: number
  /** 隣の町の治療を手伝った季節 */
  aid: number[]
  /** 信用金庫の融資。coins は、まだ届いていない分。per は、一回に返す額。left は、あと何回か */
  bank: { day: number; coins: number; per: number; left: number } | null
  /** カフェに来た組と、暮らしの合う猫に会えた組。この季節と、前の季節 */
  folk: { all: number; suit: number; was: [number, number] | null }
  /** 相談室ができてから、いちばん新しく面会をした日 */
  met?: number
  /** 隣の町の家族へ、送り出した猫 */
  far: Far[]
  /** 一度で合う過ごし方を選んだ数と、撮った写真の数 */
  tally: { care: number; photo: number }
  /** 選んだ目当て。base は、選んだ時の数。won は、付いた印の数。fresh は、昨日付いた */
  aim: { season: number; k: Aim; base: number; won: number; fresh?: boolean } | null
  /** 届いた目当て。n は、印の数 */
  wins: { season: number; k: Aim; n: number }[]
}
export type Action =
  | { type: 'stay'; cat: Cat } | { type: 'way'; way: Way } | { type: 'fetch'; cat: Cat } | { type: 'vet' }
  /** 隣の町の猫を迎える。二通の手紙から、家族を決める */
  | { type: 'take' } | { type: 'send'; cat: Cat; pick: 0 | 1 }
  | { type: 'meet'; index: number } | { type: 'ask'; need: Need } | { type: 'reply'; yes: boolean; both?: boolean; to?: 0 | 1 }
  | { type: 'cafe'; cats: Cat[] } | { type: 'fair' } | { type: 'intro'; cat: Cat | null }
  | { type: 'close' } | { type: 'formal'; yes: boolean; back?: boolean } | { type: 'buy'; what: Goods } | { type: 'rest'; all?: boolean } | { type: 'next' } | { type: 'season' }
  | { type: 'hire'; who: StaffId; yes: boolean } | { type: 'duty'; who: StaffId; job: Job | 'off'; once?: boolean }
  | { type: 'ware'; what: Ware } | { type: 'grant' } | { type: 'aid' } | { type: 'lend'; size: number }
  | { type: 'repay' } | { type: 'begin'; who: StaffId[] } | { type: 'leave'; who: StaffId } | { type: 'build'; what: Build } | { type: 'plan'; what: Plan; way?: 0 | 1 } | { type: 'warm'; yes: boolean } | { type: 'aim'; k: Aim }
  | { type: 'visit'; cat: Cat } | { type: 'host'; way: Way } | { type: 'teach'; way: Way } | { type: 'civic'; act: Act } | { type: 'say'; pick: 0 | 1 } | { type: 'post'; cat: Cat; to: 'branch' | 'hall' }

/** 日替わりだけに使う数列。選んだ後の結果には使わない */
export function dice(seed: number, day: number, salt: number): (n: number) => number {
  let a = (Math.imul(seed ^ 0x9e3779b9, 2654435761) ^ Math.imul(day + 1, 40503) ^ Math.imul(salt + 1, 7919)) >>> 0
  return (n) => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % n }
}
export const shuffle = <T,>(list: readonly T[], roll: (n: number) => number): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = roll(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }

export const catsAt = (s: Loop, ...at: Where[]): Cat[] => CAT_IDS.filter((c) => s.cats[c] && at.includes(s.cats[c].at))
/** 使える個室の番号。四つ目までは建物の中、その先は個室の棟 */
export const cellSpots = (s: Loop): number[] => [...Array.from({ length: ROOM.cell + s.goods.cell }, (_, i) => i), ...(s.site.built.cells ? [WING, WING + 1] : [])]
export const WING = 4
export const roomOf = (s: Loop) => ({ cell: cellSpots(s).length, hall: ROOM.hall + s.goods.hall * 2, foster: ROOM.foster + s.goods.foster + Number(rounds(s, 'foster') > 0) + Number(rounds(s, 'foster') > 2), branch: s.site.built.branch ? STAYS : 0 })
/** 町への活動を、何回したか */
export const rounds = (s: Loop, a: Act): number => s.civic.chose[a].length
/** 今、町へ出てできる活動。一つの活動は、一つの季節に一回まで */
export const civics = (s: Loop): Act[] => s.season > CIVIC_FROM[0] || (s.season === CIVIC_FROM[0] && dayOf(s).n >= CIVIC_FROM[1]) ? ACT_IDS.filter((a) => rounds(s, a) < ROUNDS && s.civic.last[a] < s.season) : []
export const civicCost = (s: Loop, a: Act): number => (a === 'spay' ? priceOf(s, 'town') ?? 0 : 0)
/** 一緒に来たきょうだいの、二匹目。相談の電話は、一匹目が受け持つ */
export const isSecond = (c: Cat): boolean => c === 'arare' || (c in TWIN && Number(c.slice(1)) % 2 === 1)
/** 同じ所にいる、きょうだい */
export const mateOf = (s: Loop, c: Cat): Cat | null => { const m = SIBLINGS[c] as Cat | undefined; return m && s.cats[m] && s.cats[c] && s.cats[m].at === s.cats[c].at ? m : null }
/** きょうだいは一組で数える */
const leads = (s: Loop, cats: Cat[]): Cat[] => cats.filter((c) => { const m = mateOf(s, c); return !m || !cats.includes(m) || cats.indexOf(c) < cats.indexOf(m) })
const withMate = (s: Loop, c: Cat): Cat[] => { const m = mateOf(s, c); return m ? [c, m] : [c] }
/** 「ごまとあられ」 */
export const namesOf = (cats: Cat[]): string => cats.map((c) => CATS[c].name).join('と')
export const waiting = (s: Loop): Cat[] => leads(s, catsAt(s, 'wait'))
/** 春 0 / 夏 1 / 秋 2 / 冬 3 */
export const kindOf = (season: number): number => season % 4
/** 結びの後の猫は、遊ぶ人ごとに、来る年が変わる。その並び */
const yearsOf = (seed: number, kind: number): number[] => shuffle(Array.from({ length: YEARS }, (_, i) => i), dice(seed, kind, 98))
/** その猫が来る季節の番号。冬は結びのすぐ後、春から秋は二年目から */
export const seasonIn = (s: Loop, c: Cat): number => { if (!(c in POOL)) return s.cast ? Math.max(0, s.cast.findIndex((x) => x.includes(c))) : seasonOf(c); const block = isExtra(c) ? Math.floor(Number(c.slice(1)) / EXTRA_PER) - 2 : 0; if (block < 0) return block + 3; const { kind, set } = isExtra(c) ? { kind: Math.floor(block / YEARS), set: block % YEARS } : setOf(c as PoolCat); return kind + yearsOf(s.seed, kind).indexOf(set) * 4 + (kind === 3 ? 0 : 4) }
/** その季節に、行き先を探す猫 */
export const castOf = (s: Loop, season = s.season): Cat[] => season > FINALE ? (() => { const kind = kindOf(season), set = yearsOf(s.seed, kind)[Math.floor((season - FINALE - 1) / 4)], from = (kind * YEARS + set) * PER; return POOL_IDS.slice(from, from + PER) })() : s.cast ? [...(season ? [] : ELDER_IDS.filter((c) => s.cats[c])), ...s.cast[season]] : CAT_IDS.filter((c) => !(c in POOL) && seasonOf(c) === season && (season > 0 || !!s.cats[c] || (NEWCOMER_IDS as Cat[]).includes(c)))
/** 隣の町の猫を、この季節に何匹まで迎えられるか。個室と大部屋を増やすほど、多くなる */
export const nearMax = (s: Loop): number => (s.season < NEAR.from ? 0 : Math.min(NEAR.max, s.goods.cell + s.goods.hall + s.site.built.cells * 2))
/** 今、施設にいる、隣の町の猫 */
export const guestsOf = (s: Loop): ExtraCat[] => (Object.keys(s.cats) as Cat[]).filter(isExtra)
/** この季節に迎えた、隣の町の猫の数 */
export const nearDone = (s: Loop): number => guestsOf(s).length + s.far.filter((x) => x.season === s.season).length
/** 次に迎えられる、隣の町の猫。相談の猫が待っている間と、個室の空きがない間は、いない */
export const nearNext = (s: Loop): ExtraCat | null => {
  const n = nearDone(s)
  if (n >= nearMax(s) || spare(s).cell < 1 || waiting(s).length) return null
  const block = s.season > FINALE ? 2 + kindOf(s.season) * YEARS + yearsOf(s.seed, kindOf(s.season))[Math.floor((s.season - FINALE - 1) / 4)] : s.season - 1
  return EXTRA_IDS[block * EXTRA_PER + n] as ExtraCat
}
/** 慣れて、検査も済んだ、隣の町の猫。家族を決められる */
export const farReady = (s: Loop): ExtraCat[] => guestsOf(s).filter((c) => s.cats[c]!.vet && s.cats[c]!.stage === 3)
/** 猫カフェは、夏から */
export const hasCafe = (s: Loop): boolean => s.season > 0
/** 空いている数。トライアル中の猫の寝床は、戻れるように空けておく。きょうだいは、一つの個室で過ごす */
export const spare = (s: Loop) => { const r = roomOf(s); return { cell: r.cell - leads(s, catsAt(s, 'cell')).length, hall: r.hall - catsAt(s, 'hall', 'trial').filter((c) => !s.cats[c]!.away).length - (s.over ? 1 : 0), branch: r.branch - catsAt(s, 'branch', 'trial').filter((c) => s.cats[c]!.away).length, foster: r.foster - leads(s, catsAt(s, 'foster')).length } }
/** 大部屋にいる猫。しばらく預かっている猫も入る */
export const inHall = (s: Loop): Cat[] => [...catsAt(s, 'hall'), ...(s.over ? [s.over.cat] : [])]
/** 季節の何日目か */
export const dayOf = (s: Loop, day = s.day): { season: string; year: number; n: number } => { const i = s.starts.findLastIndex((d) => day >= d); return { season: SEASONS[kindOf(i)], year: Math.floor(i / 4) + 1, n: day - s.starts[i] + 1 } }
export const tired = (s: Loop, c: Cat): boolean => s.cats[c]!.rest <= 0
export const lively = (s: Loop, c: Cat): boolean => s.cats[c]!.rest >= 2
/** 今日の様子 */
export const stateOf = (s: Loop, c: Cat): State => { if (tired(s, c)) return 'sleep'; const r = dice(s.seed, s.day, 40 + CAT_IDS.indexOf(c)); return r(10) < 6 ? CATS[c].usual : STATE_IDS[r(4)] }
/** カフェに出られる猫。すっかり慣れる前でも、顔を出すようになったら出られる */
export const cafeCats = (s: Loop): Cat[] => !hasCafe(s) ? [] : catsAt(s, 'hall').filter((c) => !isExtra(c) && s.cats[c]!.vet && s.cats[c]!.stage >= 2 && !CATS[c].shy && !tired(s, c))
/** 自分から人のそばへ行く猫。慣れる前の猫は、箱から見ている */
const bold = (s: Loop, c: Cat): boolean => s.cats[c]!.stage === 3
/** 駅前の部屋へ移れる猫。きょうだいは一緒に。大勢が苦手な猫も行ける */
/** 訪ねられる、トライアル中の猫。始まった次の日から、一度だけ */
/** トライアル中の家ごとに、一匹。きょうだいでも、別々の家へ行ったら、別々に数える */
const homesOf = (s: Loop): Cat[] => catsAt(s, 'trial').filter((c, i, all) => all.indexOf(pairOf(s, c)[1] ?? c) >= i)
export const onTrial = (s: Loop): Cat[] => homesOf(s).filter((c) => !s.cats[c]!.told && !s.cats[c]!.taught && s.day > s.cats[c]!.since)
/** 同じ家へ行った、きょうだい。別々の家なら、その猫だけ */
export const pairOf = (s: Loop, c: Cat): Cat[] => { const m = mateOf(s, c); return m && s.cats[m]!.family === s.cats[c]!.family ? [c, m] : [c] }
/** 落ち着かない様子を見せる猫。きょうだいなら、その家の接し方が苦手なほう */
export const uneasy = (s: Loop, c: Cat): Cat => pairOf(s, c).find((x) => feelOf(x, s.cats[x]!.family!) === 'no') ?? c
export const postCats = (s: Loop): Cat[] => leads(s, catsAt(s, 'hall')).filter((c) => !isExtra(c) && withMate(s, c).every((x) => s.cats[x]!.vet && s.cats[x]!.stage === 3) && spare(s).branch >= withMate(s, c).length)
/** 家族になる人を探せる猫。検査が済んで、大部屋か、駅前の部屋に移っている */
export const readyCats = (s: Loop): Cat[] => catsAt(s, 'hall', 'branch').filter((c) => !isExtra(c) && s.cats[c]!.vet && s.cats[c]!.stage >= 2)
/** 譲渡会で、会場へ行ける猫と、写真で紹介する猫 */
export const byPhoto = (s: Loop, c: Cat): boolean => !!CATS[c].shy || s.cats[c]!.stage < 3 || s.cats[c]!.at === 'branch'
/** はじめの医療の、一匹分 */
export const fee = (s: Loop) => COINS.vet - s.goods.fund * COINS.fund - s.site.built.clinic * COINS.clinic
/** 持病のある猫の、治療。検査で分かる */
export const treatOf = (s: Loop) => COINS.treat - (s.goods.fund + s.site.built.clinic) * 3
export const sick = (c: Cat): boolean => needsOf(c).includes('care')
export const billOf = (s: Loop, c: Cat): number => fee(s) + (sick(c) ? treatOf(s) : 0)
/** この季節に、まだかかる医療費の見込み。これから来る猫は、検査の分だけ数える。here は、今いる猫の分だけ */
export const vetAhead = (s: Loop, here = false): number => castOf(s).reduce((n, c) => { const l = s.cats[c]; return n + (!l ? (here ? 0 : fee(s)) : l.vet ? 0 : billOf(s, c)) }, 0) + guestsOf(s).reduce((n, c) => n + (s.cats[c]!.vet ? 0 : billOf(s, c)), 0)
/** 審査の途中の助成金が、届く */
const arrived = (s: Loop): Loop => (s.grant?.coins ? { ...coin(s, 'grant', s.grant.coins), grant: { ...s.grant, coins: 0 } } : s)
/** お金を動かして、帳面に付ける */
const coin = (s: Loop, k: Flow, n: number): Loop => (n ? { ...s, coins: s.coins + n, today: { ...s.today, [k]: (s.today[k] ?? 0) + n }, book: { ...s.book, [k]: (s.book[k] ?? 0) + n } } : s)
/** ごはん、検査、家賃を払う。足りない分は、町の人が持ち寄る。keep は、手元に残すお金 */
const pay = (s: Loop, k: Flow, n: number, keep = 0): Loop => {
  const lack = n - Math.min(n, Math.max(0, s.coins - keep))
  // 夏からは、医療費の足りない分を、病院が決まった額まで待ってくれる。その先は、町の人が持ち寄る。猫の治療は、待たせない
  const late = k === 'vet' && s.season >= LATE.from ? Math.min(lack, Math.max(0, LATE.max - s.debt)) : 0
  // 家賃と維持の足りない分も、夏からは待ってもらい、後で返す。使い切った朝が、得にならないように。支度を済ませたばかりの、季節の初めの朝は、町の人が出す
  const owed = (k === 'rent' || k === 'keep') && s.season >= LATE.from && dayOf(s).n > 1 ? Math.min(lack, Math.max(0, LOAN.max - s.debt)) : late
  // 町の人が出してくれた医療費は、助成金の元に数えない
  const given = k === 'vet' && lack > late ? { given: (s.given ?? 0) + lack - late } : {}
  return coin(coin(coin({ ...s, ...given, debt: s.debt + owed }, 'loan', owed), 'help', lack - owed), k, -n)
}
/** 家賃と光熱。はじめの春は、しばらく大家さんが待ってくれる */
export const rentOf = (s: Loop): number => (s.season === 0 && dayOf(s).n <= COINS.wait ? 0 : COINS.rent)
/** 設備と建物の段階を、みな足したもの。町の手術は数えない */
/** 建物を保つお金。部屋や建物を増やすほど、毎朝の分が増える。はじめの春は、家賃と一緒に待ってもらう */
export const keepOf = (s: Loop): number => (rentOf(s) ? s.goods.cell * KEEP.cell + s.goods.hall * KEEP.hall + BUILD_IDS.reduce((n, b) => n + s.site.built[b] * KEEP[b], 0) + PLAN_IDS.reduce((n, p) => n + s.site.plan[p].n * KEEP.plan, 0) : 0)
export const siteLevel = (s: Loop): number => 1 + SHOP_IDS.reduce((n, g) => n + (g === 'town' ? 0 : s.goods[g]), 0) + BUILD_IDS.reduce((n, b) => n + s.site.built[b], 0) + PLAN_IDS.reduce((n, p) => n + s.site.plan[p].n, 0)
const topLevel = 1 + SHOP_IDS.reduce((n, g) => n + (g === 'town' ? 0 : SHOP[g].prices.length), 0) + BUILD_IDS.reduce((n, b) => n + BUILD[b].prices.length, 0)
/** 今、目ざせるいちばん上。三年目からは、大きな計画の分が増える */
export const topOf = (s: Loop): number => topLevel + (s.season >= PLAN_FROM ? PLAN_IDS.length * PLAN_COST.length : 0)
/** 計画の、選んだ形の段階。選んでいない形は 0 */
export const planOf = (s: Loop, p: Plan, way: 0 | 1): number => { const x = s.site.plan[p]; return x.way === way ? Math.max(0, x.n - 1) : 0 }
/** その設備が n 段階の時の効き目。画面にそのまま出す */
export function effectOf(was: Loop, g: Goods, n: number): string {
  const s: Loop = { ...was, goods: { ...was.goods, [g]: n } }
  return g === 'cell' ? `${roomOf(s).cell}部屋` : g === 'hall' ? `寝床${roomOf(s).hall}` : g === 'foster' ? `${roomOf(s).foster}匹まで` : g === 'fund' ? `一匹${yen(fee(s))}、治療は${yen(treatOf(s))}` : g === 'seat' ? `合う組から${yen(teaOf(s, mySkill(s, 'cafe').pace, true))}` : SHOP[g].effect[n]
}
/** 寄付を続けてくれる人の数。この一年に暮らしの合う家へ送り出した猫と、町への活動と、隣の町の手伝いで増える */
export const backers = (s: Loop): number => { const from = s.starts[Math.max(0, s.season - BACKERS.seasons + 1)]; return catsAt(s, 'home').filter((c) => s.cats[c]!.fit !== false && s.cats[c]!.since >= from).length + ACT_IDS.reduce((n, a) => n + rounds(s, a), 0) + s.aid.filter((x) => x > s.season - BACKERS.seasons).length * BACKERS.aid + s.wins.filter((x) => x.season > s.season - BACKERS.seasons).reduce((n, x) => n + x.n * CHEER.backers, 0) + s.far.filter((x) => x.day >= from && farHomes(x.cat)[x.pick].ok).length }
/** 毎朝の寄付 */
export const giftOf = (s: Loop): number => (hasCafe(s) ? COINS.gift : COINS.spring) + Math.floor(backers(s) / BACKERS.per)
/** グッズを作れるか。前に作った分が、売り切れてから */
export const canMake = (s: Loop, w: Ware): boolean => hasCafe(s) && s.phase !== 'end' && !s.scene && !s.ware && madeNow(s, w) && s.coins >= WARE[w].cost
export const madeNow = (s: Loop, w: Ware): boolean => WARE[w].kinds?.includes(kindOf(s.season)) ?? true
/** 今申し込むと、届く助成金。申し込めない時は 0 */
export const grantOf = (s: Loop): number => { const n = Math.floor((-(s.book.vet ?? 0) - (s.given ?? 0)) * GRANT.share); return s.season < GRANT.from || s.grant?.season === s.season || s.grant?.coins || n < GRANT.min ? 0 : Math.min(GRANT.max, n) }
export const aidCost = (s: Loop): number => AID.price + s.aid.length * AID.more
export const canAid = (s: Loop): boolean => s.season >= AID.from && s.phase !== 'end' && !s.scene && !s.debt && !s.aid.includes(s.season) && s.coins >= aidCost(s)
/** 施設にいる猫の、毎朝のごはんと砂。足りない日は町の人が持ち寄るので、猫が困ることはない */
export const foodOf = (s: Loop): number => Math.max(0, (catsAt(s, 'cell', 'hall', 'branch').length + (s.over ? 1 : 0)) * COINS.food - s.goods.stock)
/** レベルと、次のレベルまで */
export interface Skill { lv: number; xp: number; from: number; next: number | null; pace: number }
const skill = (need: number[], xp: number): Skill => { const lv = need.findLastIndex((n) => xp >= n) + 1; return { lv, xp, from: need[lv - 1], next: need[lv] ?? null, pace: PACE[lv - 1] } }
export const skillOf = (s: Loop, w: StaffId, as: Job): Skill => { const job = as === 'branch' ? 'cafe' : as, { can, learn } = STAFF[w]; return skill(NEED, (can.includes(job) ? FROM.can : learn.includes(job) ? FROM.learn : FROM.other) + (s.team.staff[w]?.done[job] ?? 0)) }
export const mySkill = (s: Loop, m: Mine): Skill => skill(MY_NEED, s.me[m])
const learnt = (s: Loop, m: Mine, n: number): Loop => { const t = { ...s, me: { ...s.me, [m]: s.me[m] + n } }; return { ...t, gain: { m, n: n + (s.gain?.m === m ? s.gain.n : 0), up: mySkill(t, m).lv > mySkill(s, m).lv || (s.gain?.m === m && s.gain.up) } } }
/** 早く落ち着く。一日ぶん貯まるごとに、次の一歩が一日早まる */
const soothe = (s: Loop, c: Cat, pct: number): Loop => { const l = s.cats[c]!, sum = (l.calm ?? 0) + Math.round(pct), days = Math.floor(sum / 100); return l.stage >= 3 ? s : change(s, c, { calm: sum - days * 100, grew: l.grew - days }) }
/** 家族が決まった家からの寄付 */
export const thanksOf = (s: Loop, fit: boolean): number => Math.round((COINS.thanks + (fit ? COINS.fit : 0)) * mySkill(s, 'meet').pace / 100)
/** 一組のお茶代。暮らしの合う猫に会えると、長くいてくれる。はかどりで変わる */
export const teaOf = (s: Loop, pace: number, suit: boolean): number => Math.round((suit ? COINS.suit + s.goods.seat * 3 : COINS.guest) * pace / 100)
/** みんなの行き先が決まってから季節が変わるまでに、隣の町の猫を預かる日数と、そのお礼 */
export const lentDays = (s: Loop): number => Math.max(0, SPARE.days - dayOf(s).n)
export const lentPay = (s: Loop): number => Math.round(lentDays(s) * roomOf(s).cell * SPARE.coins)
/** 次の季節の支度に、かかるお金 */
export const nextPrep = (s: Loop): number => (s.season < LAST ? prepCost(s.season + 1) : 0)
/** 季節が変わる時に返す、融資の一回分 */
export const duesOf = (s: Loop): number => s.bank?.per ?? 0
/** 次の季節へ進む時に、いるお金。支度と、融資の返済 */
export const needNext = (s: Loop): number => nextPrep(s) + duesOf(s)
/** 今、融資を頼めるか。返し終わる季節まで、続けられる間だけ */
export const lendOpen = (s: Loop): boolean => s.season >= LEND.from && s.season + LEND.times <= LAST
export const canLend = (s: Loop, size: number): boolean => lendOpen(s) && s.phase !== 'end' && !s.scene && !s.debt && !s.bank && backers(s) >= (LEND.plans[size]?.need ?? Infinity)
/** 今、次の季節へ進むと、借りることになるお金。支度と返済に足りない時だけ、手元に残す分も一緒に借りる */
export const shortOf = (s: Loop): number => { const has = readyCoins(s), need = needNext(s); return has >= need ? 0 : need + LOAN.keep - has }
/** そのうち、借りる分。借りているお金が決まった額になったら、その先は、町の人が持ち寄る */
export const lentNow = (s: Loop): number => Math.min(shortOf(s), Math.max(0, Math.floor((LOAN.max - s.debt) / (1 + LOAN.gift))))
/** 町の人から借りた時に、お礼として足して返す分 */
export const giftFor = (lend: number): number => Math.ceil(lend * LOAN.gift)
/** 次の季節へ進む時に、手元にあるお金。届く前の融資も入れる */
export const readyCoins = (s: Loop): number => s.coins + (s.bank?.coins ?? 0)
/** まだ検査の済んでいない、これから医療費のかかる猫 */
export const unvetted = (s: Loop): number => catsAt(s, 'wait', 'cell', 'foster').filter((c) => !s.cats[c]!.vet).length
/** 今、まとめて返せるお金。お給料の分は、手元に残す */
export const backNow = (s: Loop): number => Math.min(s.debt, Math.max(0, s.coins - LOAN.keep))
/** 検査は、個室ごとに頼む。きょうだいは、一緒に診てもらう。お金が足りなくても、止まらない */
export const vetCats = (s: Loop, rooms = 2 + s.site.built.clinic + Number(mySkill(s, 'vet').lv >= PERK)): Cat[] => leads(s, catsAt(s, 'cell').filter((c) => !s.cats[c]!.vet)).slice(0, rooms).flatMap((c) => withMate(s, c))
export const vetCost = (s: Loop, cats = vetCats(s)): number => cats.reduce((n, c) => n + billOf(s, c), 0)
export const stayCats = (s: Loop): Cat[] => [...catsAt(s, 'cell', 'hall'), ...(s.over ? [s.over.cat] : [])].filter((c) => c === s.over?.cat ? !lively(s, c) : s.cats[c]!.stage < 3 || (!lively(s, c) || (!isExtra(c) && s.cats[c]!.vet && !s.cats[c]!.photo && !s.letters.some((l) => l.cat === c))))
export const isFair = (s: Loop): boolean => s.day % FAIR === 0
export const toFair = (s: Loop): number => (FAIR - (s.day % FAIR)) % FAIR
type Talk = { go?: string; after?: string; later?: string }
/** 前の季節に迎えた猫が、もう家にいるか */
const housemate = (s: Loop, f: FamilyId): Cat | undefined => catsAt(s, 'home').find((c) => s.cats[c]!.family === f)
/** その猫に要る、二つのこと。知っていること二つと、同じ順 */
export const needsOf = (c: Cat): readonly Need[] => (c in NEW ? NEW[c as NewCat].needs : NEEDS[c as OldCat])
/** 面会で一つ聞いた時の、答え。+ は合う、- は支度がいる */
const homeSays = (s: Loop, f: FamilyId, n: Need, both: boolean): string => { const has = housemate(s, f); return (has && n === 'alone' ? `-${HAVE.alone}` : has && n === 'company' ? `+${HAVE.company}` : both && n === 'company' && HOMES[f][n][0] === '-' ? `+${TOGETHER}` : HOMES[f][n]).replace('{cat}', has ? CATS[has].name : '') }
export const answerOf = (s: Loop, f: FamilyId, n: Need): string => homeSays(s, f, n, false).slice(1)
/** 面会で聞ける数 */
export const asksOf = (s: Loop): number => 2 + Number(mySkill(s, 'meet').lv >= PERK)
/** 合わない所。なければ undefined */
const gapOf = (s: Loop, f: FamilyId, c: Cat, both: boolean): Need | undefined => needsOf(c).find((n) => homeSays(s, f, n, both)[0] === '-')
/** どの猫も、その猫に要る二つのことに、家の暮らしが答える */
export function talkOf(s: Loop, f: FamilyId, c: Cat, both = false): Talk {
  const lines = needsOf(c).map((n) => homeSays(s, f, n, both)), not = lines.find((x) => x[0] === '-')
  if (not) return { later: `「${not.slice(1)}」${LATER}` }
  const old = !(c in NEW) ? (f in MORE ? MORE[f as keyof typeof MORE][c as OldCat] : f in TALKS ? TALKS[f as keyof typeof TALKS][c as OldCat] : undefined) : undefined, says = `「${lines.map((x) => x.slice(1)).join('。')}」`
  return c in NEW ? { go: `${says}${NEW[c as NewCat].nod}`, after: `${FAMILIES[f].name}の家の${CATS[c].name}は、${NEW[c as NewCat].after}` } : { go: old?.go ?? says, after: old?.after }
}
export const afterOf = (s: Loop, f: FamilyId, c: Cat): string => talkOf(s, f, c, true).after ?? `${CATS[c].name}は、${FAMILIES[f].name}${AFTER}`
/** 一緒に迎えてもらえる、きょうだい */
export const partner = (s: Loop, c: Cat, f?: FamilyId): Cat | null => { const m = mateOf(s, c); return m && readyCats(s).includes(m) && (!f || !catsOf(s, f).length) ? m : null }
/** その家にいる猫 */
export const catsOf = (s: Loop, f: FamilyId): Cat[] => catsAt(s, 'trial', 'home').filter((c) => s.cats[c]!.family === f)
/** 猫が二匹になって、もう迎えない家。カフェには、顔を出してくれる */
export const full = (s: Loop, f: FamilyId): boolean => catsOf(s, f).length >= HOME
/** この季節に、もう家族か、トライアル中の猫がいる人。前の季節に迎えた家は、二匹目まで迎えられる */
const settled = (s: Loop, f: FamilyId) => full(s, f) || catsOf(s, f).some((c) => seasonIn(s, c) === s.season)
/** 施設の案内を、ほかの言葉でも出すと、知り合える人 */
const GUIDED: FamilyId = 'yang'
const people = (s: Loop) => FAMILY_IDS.filter((f) => (FAMILIES[f].season ?? 0) <= s.season && (!(f === GUIDED || Object.values(FRIENDS).includes(f)) || s.friends.includes(f)))
const busy = (s: Loop, f: FamilyId) => settled(s, f) || s.letters.some((l) => l.family === f) || s.later.some((l) => l.family === f && !['trial', 'home'].includes(s.cats[l.cat]?.at ?? ''))
const free = (s: Loop) => { const open = people(s).filter((f) => !settled(s, f)), calm = open.filter((f) => !busy(s, f)); return { open, calm } }

const change = (s: Loop, c: Cat, to: Partial<Life>): Loop => ({ ...s, cats: { ...s.cats, [c]: { ...s.cats[c]!, ...to } } })
/** 空いている、いちばん奥の寝床へ移る */
const settle = (s: Loop, c: Cat, at: 'cell' | 'hall', to: Partial<Life> = {}): Loop => { const taken = [...catsAt(s, ...(at === 'cell' ? ['cell' as const] : ['hall' as const, 'trial' as const])).filter((x) => !s.cats[x]!.away), ...(at === 'hall' && s.over ? [s.over.cat] : [])].map((x) => s.cats[x]!.spot); const all = at === 'cell' ? cellSpots(s) : Array.from({ length: 12 }, (_, i) => i), spot = all.find((x) => !taken.includes(x)) ?? all.length; return change(s, c, { ...to, at, spot, since: s.day }) }
/** きょうだいは、一緒に移る。個室では、同じ部屋 */
const move = (s: Loop, c: Cat, at: 'cell' | 'hall', to: Partial<Life> = {}): Loop => { const m = mateOf(s, c), t = settle(s, c, at, to); return !m ? t : at === 'cell' ? change(t, m, { ...to, at, spot: t.cats[c]!.spot, since: s.day }) : settle(t, m, at, to) }
const note = (s: Loop, cat: Cat, text: string, rank: number, pose?: string): Loop => (s.notes.some((n) => n.cat === cat && n.text === text) ? s : { ...s, notes: [...s.notes, { day: s.day, cat, text, rank, pose }] })
const mail = (s: Loop, cat: Cat, text: string, rank: number, keep = true): Loop => { const n = keep ? note(s, cat, text, rank) : s; return { ...n, mail: [...n.mail, { day: s.day, cat, text, rank }] } }
const grow = (s: Loop, c: Cat): Loop => change(s, c, { stage: s.cats[c]!.stage + 1, grew: s.day, step: s.day, tried: [], hint: undefined })
/** 同じ猫への、ほかの人の手紙は、ここで終わる。その人は、別の猫に会いに来られる。支度をしてくれた人との約束だけは、猫が戻った時のために残す */
const leave = (s: Loop, f: FamilyId, c: Cat): Loop => { const kept = (l: Letter) => l.cat === c && l.family !== f && !!l.again, other = (l: Letter) => l.cat !== c && l.family !== f; return { ...s, letters: s.letters.filter(other), later: [...s.later.filter((l) => other(l) || kept(l)), ...s.letters.filter(kept)] } }
/** トライアルを始める時と、終わる時に、消しておくこと */
const CLEAR = { told: undefined, taught: undefined, gap: undefined, cool: undefined, love: undefined }
const start = (s: Loop, f: FamilyId, c: Cat, fit: boolean, feel: Feel, gap?: Need): Loop => note(leave(change(s, c, { ...CLEAR, at: 'trial', since: s.day, family: f, fit, gap, ...(feel === 'no' ? { cool: true } : feel === 'like' ? { love: true } : {}) }), f, c), c, `${FAMILIES[f].name}の家で、トライアルが始まった。`, 8)
const putOff = (s: Loop, l: Letter): Loop => ({ ...s, letters: s.letters.filter((x) => x !== l && !(x.family === l.family && x.cat === l.cat)), later: [...s.later.filter((x) => x.family !== l.family || x.cat !== l.cat), { family: l.family, cat: l.cat, day: s.day + BACK, again: true }] })
/** 迎える話が進むか。支度をして戻った人とは、必ず進む */
export const goes = (s: Loop, l: Pick<Letter, 'family' | 'cat' | 'again'>, both = false): boolean => !!l.again || !!talkOf(s, l.family, l.cat, both).go
export const replyOf = (s: Loop, l: Letter, both = false): string => { const t = talkOf(s, l.family, l.cat, both); return l.again ? AGAIN : t.go ?? t.later ?? LATER }
/** 会った時の、猫の気持ち。支度をして戻った人は、接し方も覚えてきた。きょうだいは、手紙をもらった猫の後を、ついて行く */
export const feels = (l: Pick<Letter, 'family' | 'cat' | 'again'>): Feel => { const f = feelOf(l.cat, l.family); return l.again && f === 'no' ? 'ok' : f }
/** まだ落ち着かないわけの数。暮らしと、猫の気持ち。二つ残ると、猫は施設に帰る */
export const unsettled = (l: Life): number => Number(!!l.gap) + Number(!!l.cool)
/** トライアルの日数。猫が自分から選んだ家は、一日早い */
export const trialOf = (l: Life): number => TRIAL - Number(!!l.love && !l.gap)
/** トライアルへ。きょうだいが一緒なら、二匹で */
const launch = (s: Loop, { family: f, cat: c, again }: Pick<Letter, 'family' | 'cat' | 'again'>, both: boolean, fit: boolean, gap?: Need): Loop => { const m = both ? partner(s, c, f) : null, feel = feels({ family: f, cat: c, again }), t = start(s, f, c, fit, feel, gap); return m ? start(t, f, m, fit && !gapOf(s, f, m, true), feel, gap) : t }

/** その日の朝。知らせが届き、部屋の移動が済んでいる */
export function morning(was: Loop, day: number): Loop {
  const up = was.site.now && day >= was.site.now.until ? was.site.now.what : null
  let s: Loop = { ...was, day, used: 0, phase: 'day', scene: null, bought: false, mail: [], opened: false, today: {}, site: { built: up && !isPlan(up) ? { ...was.site.built, [up]: was.site.built[up] + 1 } : was.site.built, plan: up && isPlan(up) ? { ...was.site.plan, [up]: { ...was.site.plan[up], n: was.site.plan[up].n + 1 } } : was.site.plan, now: up ? null : was.site.now, fresh: up }, team: { ...was.team, report: [], paid: 0, mine: [], staff: Object.fromEntries(Object.entries(was.team.staff).map(([k, h]) => [k, { ...h, today: null }])) } }
  // -1 は昨日カフェに出た猫で、今日は休む。9 は昨日ゆっくり過ごした猫で、今日は元気いっぱい
  for (const c of [...catsAt(s, 'cell', 'branch'), ...inHall(s)]) { const { rest } = s.cats[c]!; s = change(s, c, { rest: rest === -1 ? Number(s.site.plan.garden.n > 0) : Math.min(2, rest + 1 + s.goods.tower) }) }
  s = eased(s)
  // 前からの約束
  for (const c of homesOf(s)) {
    const l = s.cats[c]!, n = day - l.since, f = l.family!, signs = [...(l.gap ? [SIGN[l.gap]] : []), ...(l.cool ? [COOL[mannerOf(f)].replace('{cat}', CATS[uneasy(s, c)].name)] : [])]
    if (n === 1 || (n === 2 && signs.length)) s = mail(s, c, `${FAMILIES[f].name}から。${signs.length ? signs[(n - 1) % signs.length] : NEWS[dice(s.seed, day, 8)(NEWS.length)]}`, signs.length ? 5 : 3)
  }
  for (const c of catsAt(s, 'home')) if (day - s.cats[c]!.since === 3) { s = mail(s, c, afterOf(s, s.cats[c]!.family!, c), 5); if (!fromBefore(s, c)) s = coin(s, 'thanks', thanksOf(s, !!s.cats[c]!.fit)) }
  for (const x of s.far) if (day - x.day === NEAR.news) { s = mail(s, x.cat, `隣の町から、便り。${NEW[x.cat].after}`, 5); s = coin(s, 'thanks', thanksOf(s, farHomes(x.cat)[x.pick].ok)) }
  // 譲渡した後も、縁は続く
  if (s.over && day >= s.over.until) { const { cat } = s.over; s = mail({ ...s, over: null }, cat, OVER.leave.replace('{family}', FAMILIES[s.cats[cat]!.family!].name).replace('{cat}', CATS[cat].name), 7) }
  if (kindOf(s.season) === 2 && !s.overs && day - s.starts[s.season] >= OVER_FROM && spare(s).hall > 0) {
    const old = catsAt(s, 'home').filter((c) => seasonIn(s, c) < s.season), cat = (s.season === FINALE ? old.find((c) => s.cats[c]!.family === 'noda') : undefined) ?? shuffle(old, dice(s.seed, day, 9))[0]
    if (cat) { const { since } = s.cats[cat]!; s = change(settle(s, cat, 'hall'), cat, { at: 'home', since, rest: 1 }); s = mail({ ...s, over: { cat, until: day + OVER_DAYS }, overs: 1 }, cat, OVER.come.replace('{family}', FAMILIES[s.cats[cat]!.family!].name).replace('{cat}', CATS[cat].name), 6) }
  }
  // 仲間と町の人が、手の回らない所を引き受ける
  for (const l of s.letters) {
    if (day - l.day < COVER || !s.letters.includes(l)) continue
    const both = !!partner(s, l.cat, l.family)
    s = goes(s, l, both) ? mail(launch(s, l, both, false), l.cat, `仲間が代わりに、${FAMILIES[l.family].name}と会った。トライアルが始まった。`, 7, false) : mail(putOff(s, l), l.cat, `仲間が代わりに、${FAMILIES[l.family].name}と会った。支度をして、また来るという。`, 2, false)
  }
  for (const c of catsAt(s, 'cell', 'foster')) if (!s.cats[c]!.vet && day - s.cats[c]!.came >= VISIT) s = mail(pay(change(s, c, { vet: true }), 'vet', billOf(s, c)), c, '往診の先生が、寄ってくれた。検査が済んだ。', 3)
  for (const c of farReady(s)) if (day - s.cats[c]!.grew >= NEAR.wait) { const pick = farHomes(c)[0].ok ? 0 : 1; s = mail(send(s, c, pick, true), c, NEAR_TEXT.by.replace('{cat}', CATS[c].name).replace('{family}', farHomes(c)[pick].name), 6) }
  // 部屋の移動
  for (const c of leads(s, catsAt(s, 'cell'))) if (s.cats[c]!.vet && spare(s).hall >= withMate(s, c).length) s = mail(move(s, c, 'hall'), c, '個室から、大部屋へ移った。', 3)
  for (const c of leads(s, catsAt(s, 'foster')).sort((a, b) => s.cats[a]!.since - s.cats[b]!.since)) {
    const to = s.cats[c]!.vet && spare(s).hall >= withMate(s, c).length ? 'hall' : spare(s).cell > 0 ? 'cell' : null
    if (to) s = mail(move(s, c, to), c, '部屋が空いた。預かりさんの家から、施設へ来た。', 4)
  }
  for (const c of catsAt(s, 'wait')) if (day - s.cats[c]!.since >= HELP) s = mail(change(s, c, { at: 'foster', since: day, came: day, grew: day }), c, `預かりさんの知り合いが、迎えに行ってくれた。${CAME[c].came}`, 4)
  // 先に慣れたきょうだいの後を、追いかける
  for (const c of catsAt(s, 'cell', 'foster', 'hall')) { const m = mateOf(s, c), l = s.cats[c]!; if (m && s.cats[m]!.stage > l.stage && s.cats[m]!.grew < day) s = mail(grow(s, c), c, FOLLOW[l.stage].replace('{mate}', CATS[m].name), 5) }
  // ひとりでも、少しずつ慣れる
  for (const c of catsAt(s, 'cell', 'foster', 'hall')) { const l = s.cats[c]!; if (l.stage < 3 && day - l.grew >= Math.max(1, SETTLE - s.goods.den - (l.at === 'foster' ? s.goods.foster + Number(rounds(s, 'foster') > 1) : 0))) s = mail(grow(s, c), c, ALONE[l.stage], 4) }
  // 新しい相談
  const today = day - s.starts[s.season] + 1, plan = s.season ? CALLS_NEXT : ELDER_IDS.some((c) => s.cats[c]?.came === 1) ? CALLS : CALLS_EMPTY
  const order: Cat[] = shuffle(s.season ? castOf(s).filter((c) => !isSecond(c)) : s.cast?.[0] ?? NEWCOMER_IDS, dice(s.seed, s.season, 2))
  // 夏のはじめの二匹がどちらも怖がりなら、二匹目を、怖がりでない猫と入れ替える。前の記録で、もう来ている時は、そのまま
  if (s.season === 1 && order.slice(0, 2).every((c) => CATS[c].shy) && s.cats[order[1]]?.came !== s.starts[1]) { const i = order.findIndex((c) => !CATS[c].shy); if (i > 0) [order[1], order[i]] = [order[i], order[1]] }
  // 手伝う人が増えると、受けられる相談も早まる
  const hands = crew(s).filter((w) => s.team.staff[w]!.duty !== 'off').length > 1
  // 夏の初日は、預かりさんの家で慣れた猫が、店に来る。初日から、カフェを開けられる
  const star = s.season === 1 && today === 1 && !s.calls ? order.slice(0, 2).filter((c) => !CATS[c].shy).sort((a, b) => Number(!!SIBLINGS[a]) - Number(!!SIBLINGS[b]))[0] : undefined
  // 一日に一件。季節の初めの日だけ、二件
  for (let n = 0; n < (today === 1 ? 2 : 1) && s.calls < order.length && (today >= plan[s.calls] || (today > (hands ? 2 : 4) && spare(s).cell > 0 && !catsAt(s, 'wait').length && day - s.called >= (hands ? 1 : 2))); n++) {
    const c = order[s.calls], life: Life = { at: 'wait', spot: 0, since: day, came: day, stage: 0, grew: day, vet: false, tried: [], rest: 1 }, m = SIBLINGS[c] as Cat | undefined
    s = { ...s, calls: s.calls + 1, called: day, cats: { ...s.cats, [c]: life, ...(m ? { [m]: life } : {}) } }
    if (c === star) s = mail(move(s, c, 'hall', { stage: 2, vet: true }), c, TEXT.star.replace('{cat}', CATS[c].name), 8)
    else s = mail(s, c, `相談の電話。${CAME[c].call}`, 6, false)
  }
  // 会いたいという手紙
  for (const l of s.later) if (day >= backOn(s, l) && !(l.again && s.cats[l.cat]?.at === 'trial')) { s = { ...s, later: s.later.filter((x) => x !== l) }; if (readyCats(s).includes(l.cat) && !settled(s, l.family)) s = { ...s, letters: [...s.letters, { ...l, day }] } }
  // 庭の渡り板で、手紙のない猫の写真を撮る
  const boards = planOf(s, 'garden', 0), posing = boards && (boards > 1 || day % 3 === 0) ? catsAt(s, 'hall').find((c) => readyCats(s).includes(c) && !s.cats[c]!.photo && !s.letters.some((l) => l.cat === c)) : undefined
  if (posing) s = change(s, posing, { photo: true })
  // 支度をしている人からは、待っている間に重ねて届かない。結びの後は施設が知られて、紹介を読んだ、暮らしの合う人から届きやすい
  const wants = (c: Cat, salt: number) => { const { open, calm } = free(s), pool = calm.length ? calm : open; const two = shuffle(pool, dice(s.seed, day, salt)).slice(0, [rounds(s, 'school') > 2 ? 3 : 2, 5, pool.length][planOf(s, 'desk', 0)]), f = ((s.season > FINALE || rounds(s, 'school') > 2) && two.find((x) => goes(s, { family: x, cat: c }))) || two[0]; return f && ![...s.letters, ...s.later].some((l) => l.cat === c && l.family === f) ? f : undefined }
  const gap = LETTER - s.goods.board - (rounds(s, 'school') > 1 ? 1 : 0)
  for (const c of readyCats(s)) {
    const none = !s.letters.some((l) => l.cat === c), l = s.cats[c]!
    const due = day - Math.max(l.wrote ?? 0, l.grew - 1) >= gap
    if (due) s = change(s, c, { wrote: day })
    if (!l.photo && !(none && due)) continue
    const f = wants(c, 50 + CAT_IDS.indexOf(c))
    s = change(s, c, { photo: false })
    if (f) s = { ...s, letters: [...s.letters, { family: f, cat: c, day }] }
  }
  s = { ...s, civic: { ...s.civic, ...tidings(s) } }
  // 今日カフェに来る人。まだ家族を探している人から
  const { open, calm } = free(s), roll = dice(s.seed, day, 1), first = shuffle(calm, roll)
  if (hasCafe(s)) {
    const all = [...first, ...shuffle(open.filter((f) => !first.includes(f)), roll), ...shuffle(people(s).filter((f) => !open.includes(f)), roll)]
    // 結びの後の夏は、一組多い。ほかの季節は三日に一度、猫を二匹迎えた家が、近況を話しに寄る
    const old = s.season > FINALE && kindOf(s.season) !== 1 && day % 3 === 0 ? all.filter((f) => full(s, f)).slice(0, 1) : []
    s = { ...s, guests: [...all.filter((f) => !old.includes(f)).slice(0, GUESTS + (s.season > FINALE && kindOf(s.season) === 1 ? 1 : 0)), ...old] }
  }
  if (day === 1) return s
  // 朝のお金。寄付が届き、ごはんと砂、家賃と光熱を払い、借りた分を少し返す
  s = coin(s, 'gift', giftOf(s))
  if (s.grant && day >= s.grant.day) s = arrived(s)
  s = pay(s, 'food', foodOf(s))
  if (s.bank?.coins && day >= s.bank.day) s = { ...coin(s, 'bank', s.bank.coins), bank: { ...s.bank, coins: 0 } }
  s = pay(s, 'rent', rentOf(s))
  s = pay(s, 'keep', keepOf(s))
  const back = Math.min(s.debt, Math.max(Math.min(s.coins, LOAN.back), s.coins - LOAN.hold))
  return { ...coin(s, 'back', -back), debt: s.debt - back }
}
const isPlan = (x: Build | Plan): x is Plan => (PLAN_IDS as string[]).includes(x)
/** 離れの付き添いと、庭の隠れ場所で、朝までに少し慣れる */
function eased(s: Loop): Loop {
  const night = planOf(s, 'annex', 0), shade = planOf(s, 'garden', 1)
  const first = night ? catsAt(s, 'cell').filter((c) => s.cats[c]!.stage < 3).sort((a, b) => s.cats[a]!.stage - s.cats[b]!.stage || s.cats[b]!.grew - s.cats[a]!.grew)[0] : undefined
  const t = first ? soothe(s, first, night * 50) : s
  return shade ? catsAt(t, 'hall').reduce((x, c) => soothe(x, c, shade * 25), t) : t
}
/** 町から届く、朝の知らせ。選んだことの続きと、引き継いだ後の季節ごとの便り */
function tidings(s: Loop): Pick<Civic, 'echo' | 'news'> {
  const { echo, chose } = s.civic
  if (echo && s.day >= echo.day) return { echo: null, news: CIVIC[echo.act].rounds[echo.round].picks[chose[echo.act][echo.round]].echo }
  const act = ACT_IDS.find((a) => rounds(s, a) >= ROUNDS && s.civic.last[a] < s.season && dayOf(s).n === NEWSDAY[a])
  const plan = PLAN_IDS.find((p) => s.site.plan[p].n === PLAN_COST.length && dayOf(s).n === PLAN_NEWSDAY[p])
  return { echo, news: act ? CIVIC[act].news[(s.season + ACT_IDS.indexOf(act)) % CIVIC[act].news.length] : plan ? PLAN[plan].news[s.season % PLAN[plan].news.length] : null }
}
/** 第1章の結果。elders は家に残った猫、gone は送り出した猫とその家 */
/** coins は、第1章の貯金から、施設に引き継ぐお金 */
export interface Origin { coins?: number; elders: Elder[]; gone: { cat: Elder; family: FamilyId; lent: boolean }[] }
/** 第1章の猫が来た時の様子。すみは、場所が変わって、また少し隠れている */
const ARRIVE: Record<Elder, number> = { mugi: 3, sumi: 1, kohaku: 3, kiji: 2 }
/** 腕前と帳面の、はじめ */
export const noFunds = (): Pick<Loop, 'ware' | 'grant' | 'aid' | 'bank' | 'folk' | 'far' | 'tally' | 'aim' | 'wins'> => ({ ware: null, grant: null, aid: [], bank: null, folk: { all: 0, suit: 0, was: null }, far: [], tally: { care: 0, photo: 0 }, aim: null, wins: [] })
export const noBooks = (): Pick<Loop, 'me' | 'debt' | 'today' | 'book'> => ({ me: Object.fromEntries(MINE.map((m) => [m, 0])) as Loop['me'], debt: 0, today: {}, book: {} })
export const noTeam = (): Team => ({ staff: {}, asked: [], report: [], paid: 0, mine: [], picked: false })
export const noSite = (): Site => ({ built: { cells: 0, clinic: 0, staff: 0, branch: 0 }, plan: { garden: { n: 0, way: null }, annex: { n: 0, way: null }, desk: { n: 0, way: null } }, now: null, fresh: null })
export const noCivic = (): Civic => ({ chose: { foster: [], spay: [], school: [] }, last: { foster: -1, spay: -1, school: -1 }, echo: null, news: null })
/** 結びまでの三つの季節に来る猫を、番号ごとに入れ替える。春は四匹、夏と秋は六匹。季節の話を持つ猫は、その季節のまま。
 *  春は、町で会える家がまだ少なく、お金も少ないので、合う家が二組以上ある猫だけで、薬の要る猫は一匹まで */
export function castFor(seed: number): Cat[][] {
  const roll = dice(seed, 3, 61), rest = (Object.keys(HAND) as Cat[]).filter((c) => !['goma', 'arare', 'konbu', 'warabi'].includes(c)), singles: Cat[] = [...NEWCOMER_IDS, ...rest]
  const early = FAMILY_IDS.filter((f) => !FAMILIES[f].season), homes = (c: Cat) => early.filter((f) => needsOf(c).every((n) => HOMES[f][n][0] === '+')).length
  const spring: Cat[] = []
  for (const c of shuffle(singles, roll)) if (spring.length < 4 && homes(c) > 1 && !(sick(c) && spring.some(sick)) && !(CATS[c].shy && spring.some((x) => CATS[x].shy))) spring.push(c)
  const left = shuffle(singles.filter((c) => !spring.includes(c)), roll), twins = roll(2)
  const summer: Cat[] = ['konbu', ...(twins ? [] : ['goma', 'arare'] as Cat[])], autumn: Cat[] = ['warabi', ...(twins ? ['goma', 'arare'] as Cat[] : [])]
  while (summer.length < 6) summer.push(left.pop()!)
  return [spring, summer, [...autumn, ...left]]
}
export function newLoop(seed: number, { elders, gone, coins }: Origin = { elders: ['mugi', 'sumi'], gone: [] }, cast?: Cat[][]): Loop {
  const life = (to: Partial<Life>): Life => ({ at: 'hall', spot: 0, since: 1, came: 1, stage: 3, grew: 1, vet: true, tried: [], rest: 0, ...to })
  const s: Loop = { v: 2, seed, ...(cast ? { cast } : {}), day: 0, coins: Math.max(COINS.start, coins ?? 0), used: 0, phase: 'day', scene: null,
    cats: { ...Object.fromEntries(elders.map((c, spot) => [c, life({ spot, stage: ARRIVE[c] })])), ...Object.fromEntries(gone.map(({ cat, family, lent }) => [cat, life({ at: 'home', since: BEFORE, came: BEFORE, grew: BEFORE, family, ...(lent ? { lent } : {}) })])) },
    calls: 0, called: 0, letters: [], later: [], season: 0, starts: [1], over: null, overs: 0, chill: -1, friends: [],
    goods: { cell: 0, hall: 0, foster: 0, den: 0, tower: 0, board: 0, fund: 0, stock: 0, seat: 0, town: 0 }, bought: false, mail: [], guests: [], opened: false, fairs: 0, did: { stay: 0, fetch: 0, vet: 0, meet: 0, cafe: 0, fair: 0, civic: 0, visit: 0 }, team: noTeam(), site: noSite(), civic: noCivic(), ...noBooks(), ...noFunds(),
    notes: elders.map((cat) => ({ day: 1, cat, text: CAME[cat].came, rank: 1 })) }
  return morning(s, 1)
}
/** 第1章のうちに家族が決まった猫の、日付の代わり */
const BEFORE = -30
export const fromBefore = (s: Loop, c: Cat): boolean => s.cats[c]!.came === BEFORE
/** 夏の開店。町の相談で力を合わせたことが、施設に残る */
export function openCafe(s: Loop, deep: CaseId[]): Loop {
  const friends = deep.flatMap((id) => FRIENDS[id] ?? [])
  return step({ ...s, friends: [...s.friends, ...friends], goods: deep.includes('many') ? { ...s.goods, den: Math.min(SHOP.den.prices.length, s.goods.den + 1) } : s.goods }, { type: 'season' })
}

/** カフェの床。5×4 マス */
export const COLS = 5
/** カフェの家具は、動かさない */
export const LAID: Partial<Record<FurnitureId, number>> = { box: 5, tower: 4, plant: 9, cushion: 17, books: 3 }
export const SEATS = [6, 13, 15]
export const goodAt = (cell: number): FurnitureId | null => FURNITURE_IDS.find((f) => LAID[f] === cell) ?? null
/** 猫が自分で選んだ居場所。turn が進むと、別の好きな所へ移る */
export function spots(s: Loop, cats: Cat[], turn = 0): Partial<Record<Cat, number>> {
  const at: Partial<Record<Cat, number>> = {}, used = new Set(SEATS)
  for (const c of cats) {
    const roll = dice(s.seed, s.day, 70 + CAT_IDS.indexOf(c))
    const like = shuffle((Object.keys(CATS[c].acts) as Place[]).filter((p) => p === 'floor' || LAID[p] !== undefined), roll)
    const all = [...like.map((_, i) => like[(i + turn) % like.length]).map((p) => (p === 'floor' ? shuffle([11, 12, 7, 18, 8], roll)[0] : LAID[p]!)), 12, 18, 11, 7]
    const cell = all.find((x) => !used.has(x))!
    used.add(cell)
    at[c] = cell
  }
  return at
}
/** 部品から組み立てた猫は、日がたつと、同じ所でも違うしぐさをする */
const vary = (s: Loop, c: Cat, list: readonly string[], text: string, more = 0): string => (c in POOL ? list[(list.indexOf(text) + more * 3 + Math.floor((s.day - s.cats[c]!.came) / 2)) % list.length] : text)
/** 合う過ごし方をした時の、猫の姿 */
const POSE: Record<Way, State> = { still: 'calm', hand: 'pet', toy: 'play' }
/** カフェを開ける。来た人のそばへ、猫が自分から寄っていく。mine は、自分で店に立つ日。一度だけ、過ごし方を選ぶ */
function runCafe(s: Loop, cats: Cat[], pace: number, mine = false): Extract<Scene, { k: 'cafe' }> {
  const steps: CafeStep[] = [], letters: Letter[] = [], at = spots(s, cats)
  let suits = 0
  // 出した順に、来た人のそばへ行く。同じ猫に二度会うより、別の猫を先に
  const turns = [...cats, ...cats.filter((c) => bold(s, c) && lively(s, c))]
  const own = (f: FamilyId) => (s.season > FINALE && full(s, f) ? catsOf(s, f) : null)
  // 慣れる前の猫から先に。いなければ、はじめに会う猫
  const pairs = s.guests.map((f, i) => (own(f) ? null : turns[i] ?? null)), young = pairs.findIndex((c) => c && !bold(s, c)), chosen = !mine ? -1 : young >= 0 ? young : pairs.findIndex(Boolean)
  let ask: Extract<Scene, { k: 'cafe' }>['ask']
  const acts = cats.map((cat): CafeStep => { if (!bold(s, cat)) return { kind: 'cat', cat, text: TURNS[cat][2].clue, pose: `${cat}:floor` }; if (lively(s, cat)) return { kind: 'cat', cat, text: vary(s, cat, LIVELY.a.includes(FRESH[cat]) ? LIVELY.a : LIVELY.q, FRESH[cat]), pose: `${cat}:fresh` }; const p = goodAt(at[cat]!) ?? 'floor', place = CATS[cat].acts[p] ? p : 'floor'; return { kind: 'cat', cat, text: vary(s, cat, place === 'floor' ? FLOOR[CATS[cat].usual] : ACTS[place]!, CATS[cat].acts[place]!), pose: `${cat}:${place}` } })
  s.guests.forEach((family, i) => {
    const old = own(family)
    if (old) { const roll = dice(s.seed, s.day, 90 + i); steps.push({ kind: 'open', family, text: `${FAMILIES[family].name}が、顔を出した。` }, { kind: 'idle', family, text: REGULAR[roll(REGULAR.length)].replace('{cat}', CATS[old[roll(old.length)]].name) }); return }
    const cat = turns[i], good = !!cat && bold(s, cat) && goes(s, { family, cat })
    if (good) suits++
    steps.push({ kind: 'open', family, text: `${FAMILIES[family].name}が来た。` }, ...acts.splice(0, 1))
    if (!cat) { steps.push({ kind: 'idle', family, text: FAMILIES[family].idle }); return }
    if (!bold(s, cat)) { if (i === chosen) ask = { cat, family, at: steps.length, way: null }; else steps.push({ kind: 'idle', family, text: `${FAMILIES[family].name}は、離れた席から、${CATS[cat].name}を見ていた。` }); return }
    const state = stateOf(s, cat)
    steps.push({ kind: 'come', family, cat, text: vary(s, cat, MEET[state], MEETS[cat][state], steps.filter((x) => x.kind === 'come' && x.cat === cat).length), pose: `${cat}@${state}` })
    if (i === chosen) ask = { cat, family, at: steps.length, way: null }
    const wish = !busy(s, family)
    if (wish) letters.push({ family, cat, day: s.day })
    steps.push({ kind: 'glad', family, text: wish ? `${FAMILIES[family].name}は、${CATS[cat].name}のことを聞いて帰った。${good ? '話が、はずんだ。' : ''}` : `${FAMILIES[family].name}は、写真を一枚撮った。` })
  })
  steps.push(...acts)
  const both = PAIRS.find((p) => cats.includes(p.from) && cats.includes(p.to))
  if (both) steps.push({ kind: 'cat', cat: both.to, text: both.text, pose: `${both.from}>${both.to}` })
  else if (s.season > FINALE && cats.length > 1 && cats.slice(0, 2).every((c) => c in NEW && !NEW[c as PoolCat].needs.includes('alone'))) { const roll = dice(s.seed, s.day, 95); if (roll(3)) steps.push({ kind: 'cat', cat: cats[1], text: MIX[roll(MIX.length)].replace('{a}', CATS[cats[0]].name).replace('{b}', CATS[cats[1]].name), pose: `${cats[0]}>${cats[1]}` }) }
  return { k: 'cafe', cats, steps, letters, suits, ...(ask ? { ask } : {}), earned: (s.guests.length - suits) * teaOf(s, pace, false) + suits * teaOf(s, pace, true) + cats.filter((c) => lively(s, c)).length * COINS.lively }
}

/** トライアルの最後の日の返事を待つ猫 */
export const formalOf = (s: Loop): Cat | null => (s.phase === 'evening' ? catsAt(s, 'trial').find((c) => s.day - s.cats[c]!.since >= trialOf(s.cats[c]!)) ?? null : null)
/** この季節の、町の人の手伝いが、まだ残っているか */
export const handy = (s: Loop): boolean => s.season >= HANDY.from && s.hand !== s.season
/** 手伝いの分を引いた値段 */
const helped = (s: Loop, price: number | undefined): number | null => (price === undefined ? null : handy(s) ? Math.round(price * (1 - HANDY.off)) : price)
/** 借りがある間は、町の人が手伝ってくれる一つだけ、増やせる */
export const mayGrow = (s: Loop): boolean => !s.debt || handy(s)
export const priceOf = (s: Loop, g: Goods): number | null => (g === 'town' ? SHOP.town.prices[s.goods.town] ?? null : helped(s, SHOP[g].prices[s.goods[g]]))
/** 設備を買えるか。借りたお金がある間は、先に返す */
export const canBuy = (s: Loop, g: Goods): boolean => s.phase !== 'end' && !s.scene && (g === 'town' || mayGrow(s)) && onSale(s).includes(g) && s.coins >= priceOf(s, g)!
export const onSale = (s: Loop): Goods[] => SHOP_IDS.filter((g) => priceOf(s, g) !== null && (SHOP[g].season ?? 0) <= s.season)
/** 今日いちばん残ること */
export const headline = (s: Loop): Note | null => s.notes.filter((n) => n.day === s.day).sort((a, b) => b.rank - a.rank)[0] ?? null
/** 明日、必ず起きること。夜に二つまで見せる */
export function ahead(s: Loop): { cat?: Cat; text: string }[] {
  const next = s.day + 1, trial = homesOf(s), of = (c: Cat) => FAMILIES[s.cats[c]!.family!].name
  return [
    ...trial.filter((c) => next - s.cats[c]!.since >= trialOf(s.cats[c]!)).map((cat) => ({ cat, text: `トライアルの、最後の日。${of(cat)}の家を訪ねる。` })),
    ...(next % FAIR === 0 && readyCats(s).length ? [{ text: '町の集会所で、譲渡会がある。' }] : []),
    // その猫を先に迎える人がいる時は、約束しない
    ...s.later.filter((l) => backOn(s, l) <= next && readyCats(s).includes(l.cat) && !settled(s, l.family) && !s.letters.some((x) => x.cat === l.cat)).map((l) => ({ cat: l.cat, text: `${FAMILIES[l.family].name}が、${l.again ? '支度をして、また来る' : `${CATS[l.cat].name}に会いに来る`}。` })),
    ...(s.over && s.over.until <= next ? [{ cat: s.over.cat, text: `${of(s.over.cat)}が、迎えに来る。` }] : []),
    ...trial.filter((c) => next - s.cats[c]!.since === 1).map((cat) => ({ cat, text: `${of(cat)}から、最初の知らせが届く。` })),
    ...catsAt(s, 'home').filter((c) => next - s.cats[c]!.since === 3).map((cat) => ({ cat, text: `${of(cat)}から、便りが届く。` })),
  ].slice(0, 2)
}
/** 「また来ます」の人が戻る日。最後の一匹だけが待っている時は、急いで支度をしてくれる */
const backOn = (s: Loop, l: Letter): number => l.day - Math.max([0, 2, 3][planOf(s, 'desk', 1)], castOf(s).filter((c) => s.cats[c]?.at !== 'home').length === 1 ? BACK - 2 : 0)
export const finished = (s: Loop): boolean => !s.over && !guestsOf(s).length && castOf(s).every((c) => s.cats[c]?.at === 'home')
/** 慣れるうちに分かったこと */
export const known = (s: Loop, c: Cat): string[] => KNOWN[c].slice(0, Math.max(0, (s.cats[c]?.stage ?? 0) - 1))

/** まだ頼んでいない、会える人 */
export const newFaces = (s: Loop): StaffId[] => STAFF_IDS.filter((w) => { const { from: [season, day], met } = STAFF[w]; return (!met || rounds(s, met) > 0) && (!s.team.staff[w] || !!s.team.staff[w].out) && (s.season > season || (s.season === season && dayOf(s).n >= day)) })
/** 今、来てくれている人。休んで待っている人は入らない */
export const crew = (s: Loop): StaffId[] => STAFF_IDS.filter((w) => s.team.staff[w] && !s.team.staff[w].out)
/** 雇える従業員の数と、あと何人か */
export const seats = (s: Loop): number => SEATS_PAID + s.site.built.staff
/** 二日目の朝。施設に来てくれる人を選ぶ。はじめの一日は、自分だけで猫と過ごす */
export const hiring = (s: Loop): boolean => !s.team.picked && s.day > 1 && s.phase === 'day' && !s.scene
/** はじめの一日。お金や人のことは、まだ出さない */
export const firstDay = (s: Loop): boolean => !s.team.picked && s.day === 1
export const openSeats = (s: Loop): number => Math.max(0, seats(s) - crew(s).filter((w) => STAFF[w].wage).length)
/** はじめの担当。カフェは夏から */
const firstDuty = (s: Loop, w: StaffId): Job => [...STAFF[w].can, ...STAFF[w].learn].find((j) => j !== 'cafe' || hasCafe(s))!
const join = (s: Loop, w: StaffId): Loop => ({ ...s, friends: STAFF[w].speaks && !s.friends.includes(GUIDED) ? [...s.friends, GUIDED] : s.friends, team: { ...s.team, staff: { ...s.team.staff, [w]: { today: null, done: {}, ...s.team.staff[w], duty: firstDuty(s, w), out: false } } } })
/** まだ慣れていない、施設の猫 */
const unsure = (s: Loop): Cat[] => catsAt(s, 'cell', 'hall').filter((c) => s.cats[c]!.stage < 3)
/** 次の季節の支度を済ませる。足りない分は、町の人から借りる。進めなくなることはない */
const prepared = (s: Loop): Pick<Loop, 'coins' | 'debt' | 'book' | 'today' | 'bank' | 'given'> => {
  // 融資が届く前に季節が変わる時は、その日に届いたことにする
  const prep = nextPrep(s), dues = duesOf(s), short = shortOf(s), lend = lentNow(s), help = short - lend, got = s.bank?.coins ?? 0
  return { given: 0, coins: s.coins + got + short - prep - dues + COINS.box, debt: s.debt + lend + giftFor(lend), bank: s.bank && s.bank.left > 1 ? { ...s.bank, coins: 0, left: s.bank.left - 1 } : null,
    book: { box: COINS.box, prep: -prep, ...(dues ? { dues: -dues } : {}), ...(got ? { bank: got } : {}), ...(lend ? { loan: lend } : {}), ...(help ? { help } : {}) }, today: {} }
}
/** 季節に一度の夜の、助けになる猫。春は手紙のない猫、夏は大部屋の猫、秋はトライアル中の猫、冬は慣れていない猫 */
const nightCats = (s: Loop): Cat[] => [() => readyCats(s).filter((c) => !s.cats[c]!.photo && !s.letters.some((l) => l.cat === c)), () => catsAt(s, 'hall').filter((c) => s.cats[c]!.stage === 3), () => catsAt(s, 'trial'), () => unsure(s)][kindOf(s.season)]()
/** 季節に一度の夜。何もしなくても、悪いことは起きない */
export const nightOf = (s: Loop): typeof NIGHTS[number] | null => (s.phase === 'evening' && s.season > FINALE && s.chill < s.season && dayOf(s).n >= COLD.day && nightCats(s).length ? NIGHTS[kindOf(s.season)] ?? { ...TEXT.cold, coins: COLD.coins } : null)

/** この季節の、三つの目当て。結びの後から */
export const aimsOf = (season: number) => (season > FINALE ? AIMS[kindOf(season)] : [])
/** 目当ての、今の数。季節の途中で選んだ時は、そこから数える */
const countOf = (s: Loop, k: Aim): number => ({
  care: () => s.tally.care, photo: () => s.tally.photo, visit: () => s.did.visit, ware: () => s.book.ware ?? 0, tea: () => s.folk.suit,
  grow: () => siteLevel(s) + Number(!!s.site.now), near: () => s.far.filter((x) => x.season === s.season).length,
  fit: () => catsAt(s, 'home').filter((c) => s.cats[c]!.fit === true && !fromBefore(s, c) && seasonIn(s, c) === s.season).length + s.far.filter((x) => x.season === s.season && farHomes(x.cat)[x.pick].ok).length,
})[k]()
/** 選べない目当ての、わけ */
export const aimShut = (s: Loop, k: Aim): string | null => (k === 'near' && nearMax(s) < 2 ? '個室と大部屋を、合わせて二段階増やすと選べる' : k === 'grow' && topOf(s) - siteLevel(s) - Number(!!s.site.now) < 1 ? '施設は、もう仕上がっている' : null)
/** この季節に選んだ目当てと、進み具合 */
export const aimNow = (s: Loop) => { const x = s.aim?.season === s.season ? s.aim : null, a = x && aimsOf(s.season).find((y) => y.k === x.k); return x && a ? { ...a, won: x.won, fresh: !!x.fresh, n: Math.max(0, countOf(s, x.k) - x.base) } : null }
export const canAim = (s: Loop): boolean => s.season > FINALE && s.phase === 'day' && !s.scene && s.aim?.season !== s.season
/** 目当てに届いた夜の次の朝、お祝いが届く */
function cheered(s: Loop): Loop {
  const x = aimNow(s)
  if (!x) return s
  const won = x.to.filter((n) => x.n >= n).length
  if (won <= x.won) return s.aim!.fresh ? { ...s, aim: { ...s.aim!, fresh: false } } : s
  return { ...coin(s, 'gift', CHEER.coins.slice(x.won, won).reduce((a, b) => a + b, 0)), aim: { ...s.aim!, won, fresh: true }, wins: [...s.wins.filter((w) => w.season !== s.season), { season: s.season, k: x.k, n: won }] }
}
/** 結びの後も、続けられるか */
export const canGoOn = (s: Loop): boolean => s.phase === 'end' && s.season >= FINALE && s.season < LAST
/** これから建てられる物。夏から、一度に一つ */
export const buildPrice = (s: Loop, b: Build): number | null => helped(s, BUILD[b].prices[s.site.built[b]])
export const sites = (s: Loop): Build[] => (s.site.now ? [] : BUILD_IDS.filter((b) => s.season >= BUILD[b].season && buildPrice(s, b) !== null))
/** 工事は一度に一つ */
export const canBuild = (s: Loop, b: Build): boolean => s.phase !== 'end' && !s.scene && mayGrow(s) && sites(s).includes(b) && s.coins >= buildPrice(s, b)!
/** できた物の名前と、朝の一言 */
export const madeOf = (s: Loop, x: Build | Plan): { name: string; done: string } => { if (!isPlan(x)) return BUILD[x]; const { n, way } = s.site.plan[x], p = PLAN[x]; return n > 1 && way !== null ? { name: `${p.name}の、${p.ways[way].name}`, done: p.ways[way].done[n - 2] } : p }
/** 次に頼める、計画の段階。値段がない時は、もう仕上がっている */
export const planPrice = (s: Loop, p: Plan): number | null => PLAN_COST[s.site.plan[p].n] ?? null
/** 二つ目の段階だけ、形を選ぶ。工事は、建物と合わせて一度に一つ */
export const canPlan = (s: Loop, p: Plan): boolean => s.season >= PLAN_FROM && s.phase !== 'end' && !s.scene && !s.debt && !s.site.now && planPrice(s, p) !== null && s.coins >= planPrice(s, p)!
const FREE_DAY = 5
/** その日に来るか。ボランティアは、決まった日に来て、たまに用事で休む。来るかどうかは、前の夜に分かる */
export const comes = (s: Loop, w: StaffId, day = s.day): boolean => !STAFF[w].days || (due(w, day) && dice(s.seed, day, 70 + STAFF_IDS.indexOf(w))(FREE_DAY) > 0)
const due = (w: StaffId, day: number) => STAFF[w].days!.includes(day % 7)
/** 次に来るまでの日数。明日のことだけが確かで、その先は決まった日を伝える */
export const nextVisit = (s: Loop, w: StaffId): number => { let n = 1; while (!(n === 1 ? comes(s, w, s.day + 1) : !STAFF[w].days || due(w, s.day + n))) n++; return n }
/** 明日は用事で来られない人 */
export const away = (s: Loop): StaffId[] => crew(s).filter((w) => s.team.staff[w]!.duty !== 'off' && STAFF[w].days && due(w, s.day + 1) && !comes(s, w, s.day + 1))
/** 駅前の部屋の担当は、部屋ができてから */
export const canHost = (s: Loop): boolean => s.site.built.branch > 0
export const dutyOf = (s: Loop, w: StaffId): Job | 'off' => s.team.staff[w]!.today ?? s.team.staff[w]!.duty
/** 今日の人。来る日で、休みにしていない人 */
export const onDuty = (s: Loop): StaffId[] => crew(s).filter((w) => comes(s, w) && dutyOf(s, w) !== 'off')
/** 今日、その仕事を任せてある人 */
export const handed = (s: Loop, job: Job): StaffId | undefined => onDuty(s).find((w) => dutyOf(s, w) === job)
/** 夜まで進める。二つ済んだら、任せた仕事の結果が出る */
const pass = (s: Loop, used: number): Loop => (used >= SLOTS ? work({ ...s, used, phase: 'evening' }) : { ...s, used })
/** 任せた仕事を、まとめて進める。自分がした仕事の残りだけをする。面会と、トライアルの返事と、譲渡会は、だれにも任せない */
function work(s: Loop): Loop {
  const order = onDuty(s).sort((a, b) => JOBS.indexOf(dutyOf(s, a) as Job) - JOBS.indexOf(dutyOf(s, b) as Job))
  for (const w of order) {
    const { name, wage } = STAFF[w], want = dutyOf(s, w) as Job
    let short = false
    // 担当の仕事がない日は、得意な仕事から手伝う
    for (const job of [want, ...JOBS.filter((j) => j !== want && j !== 'branch' && (j !== 'cafe' || hasCafe(s)) && skillOf(s, w, j).lv > 1).sort((a, b) => skillOf(s, w, b).lv - skillOf(s, w, a).lv)]) {
      const was = skillOf(s, w, job), by = s.team.mine.includes(job), got = doJob(s, w, job) ?? (job === want && by ? { s, text: SAID.with.replace('{job}', JOB[job].name), cat: undefined } : null)
      if (!got) continue
      // お給料の足りない日は、休んでもらう
      if (got.s.coins < wage) { short = true; continue }
      short = false
      const h = got.s.team.staff[w]!, did = job === 'branch' ? 'cafe' : job, t: Loop = { ...coin(got.s, 'wage', -wage), team: { ...got.s.team, staff: { ...got.s.team.staff, [w]: { ...h, done: { ...h.done, [did]: (h.done[did] ?? 0) + (by ? 2 : 1) } } } } }
      const { lv } = skillOf(t, w, job), up = lv > was.lv ? (lv === PERK ? JOB[job].best : lv === 3 ? JOB[job].alone : '').replace('{name}', name) + SAID.level.replace('{job}', JOB[did].name).replace('{lv}', String(lv)) : undefined
      s = { ...t, team: { ...t.team, paid: t.team.paid + wage, report: [...t.team.report, { who: w, text: got.text.replace('{name}', name), cat: got.cat, up, job }] } }
      break
    }
    if (short) s = { ...s, team: { ...s.team, report: [...s.team.report, { who: w, text: SAID.short.replace('{name}', name) }] } }
  }
  return s
}
/** 人気の店には、もう一組来る */
const invite = (s: Loop, more: boolean): Loop => (more ? { ...s, guests: [...s.guests, ...shuffle(free(s).calm.filter((f) => !s.guests.includes(f)), dice(s.seed, s.day, 6)).slice(0, 1)].slice(0, SEATS.length) } : s)
type Done = { s: Loop; text: string; cat?: Cat }
/** 一人が一日にする、一つの仕事。することがない時は null。検査と迎えと駅前は、はかどりが 100% 貯まると、一つ済む */
function doJob(s: Loop, w: StaffId, job: Job): Done | null {
  const { lv, pace } = skillOf(s, w, job), best = lv >= PERK
  const gather = (did: (t: Loop) => Done | null): Done | null => {
    const h = s.team.staff[w]!, sum = (h.prog?.[job] ?? 0) + pace, keep = (t: Loop, n: number): Loop => ({ ...t, team: { ...t.team, staff: { ...t.team.staff, [w]: { ...h, prog: { ...h.prog, [job]: n } } } } })
    if (sum < 100) return { s: keep(s, sum), text: SAID.part.replace('{job}', JOB[job].name).replace('{left}', String(100 - sum)) }
    // 200% 貯まった日は、二つ済む。することがなければ、次の日へ残る
    const x = did(s), y = x && sum >= 200 ? did(x.s) : null
    return x && { ...x, text: y ? `${x.text}\n${y.text}` : x.text, s: keep((y ?? x).s, Math.min(sum - (y ? 200 : 100), 99)) }
  }
  if (job === 'branch') return s.site.built.branch && catsAt(s, 'branch').length && !s.team.report.some((x) => x.job === 'branch') ? gather((t) => visits(t, best ? 2 : 1)) : null
  if (job === 'cafe') {
    // 手紙の届いていない猫と、元気な猫から
    const cats = cafeCats(s).filter((c) => bold(s, c)).sort((a, b) => Number(s.letters.some((l) => l.cat === a)) - Number(s.letters.some((l) => l.cat === b)) || s.cats[b]!.rest - s.cats[a]!.rest).slice(0, OUT)
    if (s.opened || !cats.length) return null
    const t = invite(s, best), scene = runCafe(t, cats, pace), first = scene.letters[0]
    return { s: closed(t, scene), text: SAID.cafe + (first ? scene.letters.map((l) => SAID.visit.replace('{family}', FAMILIES[l.family].name).replace('{cat}', CATS[l.cat].name)).join('') : SAID.quiet), cat: first?.cat ?? cats[0] }
  }
  if (job === 'vet') {
    const next = (t: Loop) => vetCats(t, 2 + s.site.built.clinic + (best ? 1 : 0))
    return next(s).length ? gather((t) => { const cats = next(t); return cats.length ? { s: examine(t, cats, pace, STAFF[w].wage), text: SAID.vet.replace('{cat}', namesOf(cats)), cat: cats[0] } : null }) : null
  }
  if (job === 'fetch') {
    const next = (t: Loop): Cat | undefined => (spare(t).cell < 1 ? undefined : waiting(t)[0])
    return next(s) ? gather((t) => { const cat = next(t); return cat ? { s: bring(t, cat, 'cell', pace, best), text: SAID.fetch.replace('{cat}', namesOf(withMate(t, cat))), cat } : null }) : null
  }
  // 今日もう一歩進んだ猫と、先にだれかがそばにいた猫のほかで、いちばん慣れていない猫
  const seen = s.team.report.map((x) => x.cat), cats = catsAt(s, 'cell', 'hall').filter((c) => s.cats[c]!.stage < 3 && (s.cats[c]!.step ?? s.cats[c]!.grew) < s.day && s.cats[c]!.came < s.day && !seen.includes(c)).sort((a, b) => s.cats[a]!.stage - s.cats[b]!.stage || s.cats[a]!.grew - s.cats[b]!.grew).slice(0, best ? 2 : 1)
  if (!cats.length) return null
  return { s: cats.reduce((t, c) => soothe(t, c, pace * CARE), s), text: SAID.care[dice(s.seed, s.day, 80 + STAFF_IDS.indexOf(w))(SAID.care.length)].replace('{cat}', namesOf(cats)), cat: cats[0] }
}
/** 駅前の部屋の一日。予約の人が一組ずつ来る。手紙のない猫から、先に会ってもらう */
function visits(s: Loop, n: number): { s: Loop; text: string; cat?: Cat } | null {
  const texts: string[] = [], seen: Cat[] = []
  for (let i = 0; i < n; i++) {
    const roll = dice(s.seed, s.day, 100 + i), count = (c: Cat) => s.letters.filter((l) => l.cat === c).length
    const cat = catsAt(s, 'branch').filter((c) => !seen.includes(c)).sort((a, b) => count(a) - count(b) || (s.day % 2 ? 1 : -1) * (CAT_IDS.indexOf(a) - CAT_IDS.indexOf(b)))[0]
    if (!cat) break
    // 紹介を読んで、予約をする人。暮らしの合う人が、来やすい
    const calm = shuffle(free(s).calm.filter((f) => !s.guests.includes(f)), roll).slice(0, 3), family = calm.find((f) => goes(s, { family: f, cat })) ?? calm[0] ?? shuffle(people(s).filter((f) => !s.guests.includes(f)), roll)[0]
    if (!family) break
    const ask = !busy(s, family) && count(cat) < 2, f = FAMILIES[family].name, lines = QUIET[stateOf({ ...s, cats: { ...s.cats, [cat]: { ...s.cats[cat]!, rest: 1 } } }, cat)]
    const text = lines[(s.day + CAT_IDS.indexOf(cat)) % lines.length].replace('{cat}', CATS[cat].name)
    seen.push(cat)
    texts.push(BRANCH.came.replace('{family}', f) + text + (ask ? BRANCH.ask.replace('{cat}', CATS[cat].name) : BRANCH.look))
    const fit = goes(s, { family, cat })
    s = note({ ...sell(coin(s, 'cafe', VISITS.coins), 1, Number(fit)), letters: ask ? [...s.letters, { family, cat, day: s.day }] : s.letters }, cat, BRANCH.record.replace('{family}', f), 3)
  }
  return seen.length ? { s, text: texts.join('\n'), cat: seen[0] } : null
}
/** 迎える。きょうだいは一緒に */
function bring(s: Loop, cat: Cat, to: 'cell' | 'foster', pace: number, best: boolean): Loop {
  const all = withMate(s, cat)
  const t = to === 'cell' ? move(s, cat, to, { came: s.day, grew: s.day }) : all.reduce((x, c) => change(x, c, { at: to, since: s.day, came: s.day, grew: s.day }), s)
  // 腕前が上がると、車での様子から、まだ早い過ごし方が一つ分かる
  const calm = pace + (s.site.plan.annex.n ? 50 : 0)
  return all.reduce((x, c) => note(soothe(best ? change(x, c, { hint: (['toy', 'hand', 'still'] as Way[]).find((y) => y !== TURNS[c][0].way) }) : x, c, calm), c, CAME[c].came, c === cat ? 6 : 5), t)
}
/** 隣の町の家族へ、送り出す。部屋が、一つ空く */
function send(s: Loop, c: ExtraCat, pick: 0 | 1, by = false): Loop {
  const { [c]: _, ...cats } = s.cats
  return coin({ ...s, cats, far: [...s.far, { cat: c, pick, day: s.day, season: s.season, ...(by ? { by } : {}) }] }, 'adopt', COINS.adopt)
}
/** 検査。済むと、大部屋へ移る */
function examine(s: Loop, cats: Cat[], pace: number, keep = 0): Loop {
  let t: Loop = pay(s, 'vet', vetCost(s, cats), keep)
  for (const c of cats) t = note(change(soothe(t, c, pace), c, { vet: true }), c, '往診の先生に診てもらい、検査が済んだ。', 3)
  for (const c of leads(s, cats)) if (spare(t).hall >= withMate(t, c).length) t = move(t, c, 'hall')
  return t
}
/** 来た組を数え、グッズを売る。売り切れると、次を作れる */
function sell(s: Loop, all: number, suit: number): Loop {
  const t = { ...s, folk: { ...s.folk, all: s.folk.all + all, suit: s.folk.suit + suit } }
  if (!s.ware) return t
  const { price, suit: only } = WARE[s.ware.k], n = Math.min(s.ware.left, only ? suit : all), left = s.ware.left - n
  return { ...coin(t, 'ware', n * price), ware: left ? { ...s.ware, left } : null }
}
/** 閉店。手紙とお茶代が残る。-1 は、明日休む印 */
function closed(s: Loop, scene: Extract<Scene, { k: 'cafe' }>): Loop {
  const suits = scene.suits ?? 0
  let t: Loop = { ...sell(coin(s, 'cafe', scene.earned), s.guests.length, suits), opened: true, letters: [...s.letters, ...scene.letters] }
  for (const x of scene.steps) if ('pose' in x) t = note(t, x.cat, x.text, x.kind === 'come' ? 3 : 2, x.pose)
  return scene.cats.reduce((x, c) => change(x, c, { rest: -1 }), t)
}
export const introCats = (s: Loop): Cat[] => (s.scene?.k === 'fair' ? readyCats(s).filter((c) => s.scene?.k === 'fair' && !s.scene.said.some((x) => x.cat === c)) : [])

/** 面会で聞いたこと。二組の時は、一つの質問に、二組とも答える */
export const askedOf = (sc: Extract<Scene, { k: 'meet' }>): Need[] => [...new Set([...(sc.asked ?? []), ...(sc.rival?.asked ?? [])])]
/** 面会で、あと聞ける数 */
export const asksLeft = (s: Loop): number => (s.scene?.k === 'meet' ? asksOf(s) - askedOf(s.scene).length : 0)
/** 選ばなかった人が、次に会いたい猫。暮らしが合って、まだ手紙のない猫がいれば */
const another = (s: Loop, f: FamilyId): Cat | undefined => (settled(s, f) ? undefined : readyCats(s).find((c) => ![...s.letters, ...s.later].some((l) => l.cat === c) && goes(s, { family: f, cat: c })))
/** 二組と会った後。一組を選ぶか、二組とも、支度をして、また来てもらう */
function choosing(s: Loop, sc: Extract<Scene, { k: 'meet' }>, rival: NonNullable<Extract<Scene, { k: 'meet' }>['rival']>, a: Extract<Action, { type: 'reply' }>): Loop {
  const pair = [sc.letter, rival.letter], after = { ...sc, rival: undefined }, same = (l: Letter) => pair.some((x) => x.family === l.family && x.cat === l.cat)
  if (!a.yes) {
    const not = pair.filter((l) => !goes(s, l, !!a.both && !!partner(s, l.cat, l.family))), t = not.reduce((x, l) => putOff(x, l), s)
    const met = note({ ...t, letters: [...t.letters.filter((l) => !same(l)), ...t.letters.filter(same).map((l) => ({ ...l, day: s.day }))] }, sc.letter.cat, `${pair.map((l) => FAMILIES[l.family].name).join('と、')}に会った。`, 4)
    return { ...(not.length ? learnt(met, 'meet', 2) : met), scene: { ...after, rival, said: 'wait' } }
  }
  const l = pair[a.to ?? 0], other = pair[a.to ? 0 : 1].family, both = !!a.both && !!partner(s, l.cat, l.family), fits = goes(s, l, both)
  const t = launch(s, l, both, fits, fits ? undefined : gapOf(s, l.family, l.cat, both)), cat = another(t, other)
  const u = cat ? { ...t, later: [...t.later, { family: other, cat, day: s.day + NEXT }] } : t
  return { ...learnt(u, 'meet', fits && !l.again ? 3 : 1), scene: { ...after, letter: l, asked: a.to ? rival.asked : sc.asked, said: 'go', both, passed: { family: other, ...(cat ? { cat } : {}) } } }
}

export function step(s: Loop, a: Action): Loop {
  const idle = s.phase === 'day' && s.scene === null && s.used < SLOTS
  const go = (scene: Exclude<Scene, { k: 'send' }>, t: Loop = s): Loop => { const job = scene.k === 'stay' ? 'care' : scene.k; return { ...t, scene, did: { ...t.did, [scene.k]: t.did[scene.k] + 1 }, team: job === 'meet' || job === 'fair' || job === 'civic' || job === 'visit' ? t.team : { ...t.team, mine: [...t.team.mine, job] } } }
  const sc = s.scene
  switch (a.type) {
    case 'stay': {
      if (!idle || !stayCats(s).includes(a.cat)) return s
      if (a.cat === s.over?.cat) { const text = OVER.stay.replace('{family}', FAMILIES[s.cats[a.cat]!.family!].name); return go({ k: 'stay', cat: a.cat, way: 'still', ok: true, text }, note(change(s, a.cat, { rest: 9 }), a.cat, text, 4)) }
      if (s.cats[a.cat]!.stage < 3) return go({ k: 'stay', cat: a.cat, way: null, ok: false, text: '' })
      // 慣れた猫とは、ゆっくり過ごして、紹介の写真を撮る。9 は、明日元気いっぱいの印
      return go({ k: 'stay', cat: a.cat, way: 'still', ok: true, text: NIGHT[a.cat] }, note(change({ ...s, tally: { ...s.tally, photo: s.tally.photo + Number(s.cats[a.cat]!.vet && !s.cats[a.cat]!.photo) } }, a.cat, { photo: s.cats[a.cat]!.vet, rest: s.cats[a.cat]!.rest < 0 ? -1 : tired(s, a.cat) ? 1 : 9 }), a.cat, NIGHT[a.cat], 2, `${a.cat}:night`))
    }
    case 'way': {
      if (sc?.k !== 'stay' || sc.way) return s
      const l = s.cats[sc.cat]!, t = TURNS[sc.cat][l.stage]
      if (l.tried.includes(a.way) || l.hint === a.way) return s
      if (t.way !== a.way) return { ...change(s, sc.cat, { tried: [...l.tried, a.way] }), scene: { ...sc, way: a.way, text: WAYS[a.way].no } }
      // 一度で合う過ごし方を選ぶと、経験が多く入る。腕前の分だけ、次の一歩も早まる
      const near = soothe(note(grow(s, sc.cat), sc.cat, t.ok, 5 + l.stage * .1), sc.cat, mySkill(s, 'care').pace)
      // 見守りの窓から、もう一匹が見ている。いちばん慣れていない猫から
      const glass = planOf(s, 'annex', 1), other = glass ? unsure(near).filter((c) => c !== sc.cat).sort((a, b) => near.cats[a]!.stage - near.cats[b]!.stage)[0] : undefined
      const t0 = learnt(other ? soothe(near, other, glass * 50) : near, 'care', l.tried.length ? 1 : 2)
      return { ...t0, tally: { ...t0.tally, care: t0.tally.care + Number(!l.tried.length) }, scene: { ...sc, way: a.way, ok: true, near: true, text: t.ok } }
    }
    case 'fetch': {
      const room = spare(s), to = room.cell > 0 ? 'cell' : room.foster > 0 ? 'foster' : null
      return idle && to && s.cats[a.cat]?.at === 'wait' ? go({ k: 'fetch', cat: a.cat, to }, learnt(bring(s, a.cat, to, mySkill(s, 'fetch').pace, mySkill(s, 'fetch').lv >= PERK), 'fetch', 2)) : s
    }
    case 'take': {
      const c = nearNext(s)
      if (!idle || !c) return s
      const t: Loop = { ...s, cats: { ...s.cats, [c]: { at: 'wait', spot: 0, since: s.day, came: s.day, stage: 0, grew: s.day, vet: false, tried: [], rest: 1 } } }
      return go({ k: 'fetch', cat: c, to: 'cell' }, learnt(bring(t, c, 'cell', mySkill(s, 'fetch').pace, mySkill(s, 'fetch').lv >= PERK), 'fetch', 2))
    }
    case 'send': {
      const c = a.cat
      if (!idle || !isExtra(c) || !farReady(s).includes(c)) return s
      const home = farHomes(c)[a.pick]
      return { ...learnt(note(send(s, c, a.pick), c, NEAR_TEXT.went.replace('{cat}', CATS[c].name).replace('{family}', home.name), 6), 'meet', home.ok ? 3 : 1), scene: { k: 'send', cat: c, pick: a.pick } }
    }
    case 'vet': { const cats = vetCats(s); return idle && cats.length ? go({ k: 'vet', cats }, learnt(examine(s, cats, mySkill(s, 'vet').pace), 'vet', 1 + cats.length)) : s }
    case 'meet': {
      const letter = s.letters[a.index]
      if (!idle || !letter) return s
      // 同じ猫に会いたい人が、もう一組いれば、一緒に会って、見比べる
      const rival = s.letters.find((l) => l !== letter && l.cat === letter.cat && l.family !== letter.family)
      return go({ k: 'meet', letter, said: null, ...(rival ? { rival: { letter: rival, asked: [] } } : {}) })
    }
    // 二つまで（腕前が上がると三つ）聞いて、始めるかどうかを決める。二組なら、一つの質問に、二組とも答える
    case 'ask': {
      if (sc?.k !== 'meet' || sc.said || asksLeft(s) <= 0) return s
      const { rival } = sc, asked = [...askedOf(sc), a.need]
      return askedOf(sc).includes(a.need) || (sc.letter.again && (!rival || rival.letter.again)) ? s : { ...s, scene: { ...sc, asked, ...(rival ? { rival: { ...rival, asked } } : {}) } }
    }
    case 'reply': {
      if (sc?.k !== 'meet' || sc.said || (a.to && !sc.rival)) return s
      if (sc.rival) return choosing(s, sc, sc.rival, a)
      const { letter: l } = sc, c = CATS[l.cat].name, mate = partner(s, l.cat, l.family)
      const both = !!a.both && !!mate
      const fits = goes(s, l, both), gap = fits ? undefined : gapOf(s, l.family, l.cat, both)
      // 合わない所を聞かずに始めても、進める。最後の日までに、支度がいる
      if (a.yes) return { ...learnt(launch(s, l, both, fits, gap), 'meet', fits && !l.again ? 3 : 1), scene: { ...sc, said: 'go', both } }
      if (!fits) return { ...learnt(note(putOff(s, l), l.cat, `${FAMILIES[l.family].name}と会った。また来ることになった。`, 4), 'meet', 2), scene: { ...sc, said: 'wait' } }
      // 待ってもらっても、手紙は残る
      return { ...note({ ...s, letters: s.letters.map((x) => (x === l || (x.family === l.family && x.cat === l.cat) ? { ...x, day: s.day } : x)) }, l.cat, `${FAMILIES[l.family].name}に、${c}のことを話した。`, 2), scene: { ...sc, said: 'wait' } }
    }
    case 'cafe': {
      const cats = a.cats.filter((c, i) => cafeCats(s).includes(c) && a.cats.indexOf(c) === i)
      if (!idle || s.opened || !cats.length || cats.length > OUT) return s
      const { pace, lv } = mySkill(s, 'cafe'), t = invite(s, lv >= PERK), scene = runCafe(t, cats, pace, true)
      return go(scene, learnt(closed(t, scene), 'cafe', 1 + cats.filter((c) => lively(s, c)).length))
    }
    case 'fair': return idle && isFair(s) && s.fairs < s.day / FAIR && readyCats(s).length ? go({ k: 'fair', families: shuffle(free(s).open, dice(s.seed, s.day, 5)).slice(0, BOOTHS), said: [] }, { ...coin(s, 'gift', COINS.fair), fairs: s.day / FAIR }) : s
    case 'intro': {
      if (sc?.k !== 'fair' || sc.said.length >= sc.families.length) return s
      const family = sc.families[sc.said.length], cat = a.cat
      const say = (t: Loop, goNow: boolean, text: string): Loop => ({ ...t, scene: { ...sc, said: [...sc.said, { family, cat, go: goNow, text }] } })
      if (cat === null) return say(s, false, FAMILIES[family].idle)
      if (!introCats(s).includes(cat)) return s
      const l: Letter = { family, cat, day: s.day }, n = CATS[cat].name, feel = feels(l)
      // 会場に来ていない猫は、後日、施設で会う
      if (byPhoto(s, cat)) return say(note({ ...s, letters: [...s.letters.filter((x) => x.family !== family || x.cat !== cat), l], later: s.later.filter((x) => x.family !== family || x.cat !== cat) }, cat, `譲渡会で、写真を見てもらった。`, 3), false, `写真を、長く見ていた。「今度、${n}に会いに行きます」`)
      const both = !!partner(s, cat, family)
      return goes(s, l, both) ? say(note(learnt(launch(s, l, both, true), 'meet', 2), cat, `譲渡会で、${FAMILIES[family].name}に会った。`, 7), true, `${feel === 'like' || !(cat in NEW) ? replyOf(s, l, both) : replyOf(s, l, both).replace(NEW[cat as NewCat].nod, '')}${both ? '二匹一緒に、行くことになった。' : ''}${feel === 'no' ? SHY_AWAY.replace('{cat}', n) : reactOf(feel, cat, family)}`) : say(note(putOff(s, l), cat, `譲渡会で、${FAMILIES[family].name}に会った。`, 3), false, replyOf(s, l, both))
    }
    // カフェで一度だけ選ぶ、過ごし方。合うと、猫は疲れず、来た人も長くいてくれる
    case 'host': {
      if (sc?.k !== 'cafe' || !sc.ask || sc.ask.way) return s
      const { cat, family, at } = sc.ask, l = s.cats[cat]!, young = !bold(s, cat), who = FAMILIES[family].name, { name } = CATS[cat], turn = TURNS[cat][2]
      if (young && (l.tried.includes(a.way) || l.hint === a.way)) return s
      const ok = (young ? turn.way : likeOf(cat)) === a.way, wish = ok && young && !busy(s, family), text = !ok ? WAYS[a.way].no : young ? turn.ok : TEACH[a.way].yes.replace('家の人', who).replace('{cat}', name)
      const said: CafeStep[] = [{ kind: 'cat', cat, text, pose: ok ? `${cat}@${POSE[a.way]}` : `${cat}:floor` }, ...(young ? [{ kind: ok ? 'glad' : 'idle', family, text: !ok ? `${who}は、「また、来ます」と言って帰った。` : wish ? `${who}は、${name}のことを聞いて帰った。` : `${who}は、写真を一枚撮った。` } as CafeStep] : [])]
      const letter: Letter = { family, cat, day: s.day }, scene = { ...sc, steps: [...sc.steps.slice(0, at), ...said, ...sc.steps.slice(at)], letters: wish ? [...sc.letters, letter] : sc.letters, earned: sc.earned + (ok ? COINS.glad : 0), ask: { ...sc.ask, way: a.way, ok } }
      if (!ok) return { ...(young ? change(s, cat, { tried: [...l.tried, a.way] }) : s), scene }
      const t = change(coin(note(s, cat, text, 4, `${cat}@${POSE[a.way]}`), 'cafe', COINS.glad), cat, { rest: 0 })
      return { ...(young ? grow(t, cat) : t), letters: wish ? [...s.letters, letter] : s.letters, scene }
    }
    case 'close': {
      if (!sc || (sc.k === 'cafe' && sc.ask && !sc.ask.way) || (sc.k === 'stay' && !sc.way) || (sc.k === 'meet' && !sc.said) || ((sc.k === 'civic' || sc.k === 'visit') && sc.pick === null) || (sc.k === 'fair' && sc.said.length < sc.families.length && introCats(s).length > 0)) return s
      // 相談室があれば、その日のはじめの面会は、時間がたたない
      const free = sc.k === 'meet' && s.site.plan.desk.n > 0 && s.met !== s.day
      return free ? { ...s, scene: null, gain: undefined, met: s.day } : pass({ ...s, scene: null, gain: undefined }, s.used + 1)
    }
    // 手の空いた時は、仲間と施設の仕事をする。all は、することのない日を、夜まで進める
    case 'rest': { const used = a.all ? SLOTS : s.used + 1; return idle ? pass(s, used) : s }
    case 'formal': {
      const c = formalOf(s)
      if (!c) return s
      const f = s.cats[c]!.family!
      const m = mateOf(s, c), all = m && s.cats[m]!.family === f ? [c, m] : [c]
      const was = s.cats[c]!, left = unsettled(was)
      if (left && a.yes) return s
      // 二つとも残っている時は、猫が、施設に帰ることを選ぶ
      const back = !a.yes && (a.back || left > 1)
      // 一つだけ残っている家は、もう三日かけて整える
      if (left && !back) return all.reduce((t, x) => note(change(t, x, { since: s.day, ...CLEAR }), x, `${FAMILIES[f].name}の家で、${was.gap ? '支度を手伝った' : '猫との過ごし方を、一緒に考えた'}。もう三日、続ける。`, 6), s)
      // 寝床は空けてある。戻った後も、支度をして、また会える
      if (back) return { ...all.reduce((t, x) => note(change(t, x, { ...CLEAR, at: t.cats[x]!.away ? 'branch' : 'hall', since: s.day, family: undefined, rest: 1 }), x, left > 1 ? RETURN.replace('{family}', FAMILIES[f].name) : COME_BACK, 6), s), later: [...s.later, { family: f, cat: c, day: s.day + BACK, again: true }] }
      return all.reduce((t, x) => { const since = s.day - trialOf(t.cats[x]!) + 1; return a.yes ? note(change(coin(t, 'adopt', COINS.adopt), x, { at: 'home', since: s.day, told: undefined, taught: undefined }), x, `${FAMILIES[f].name}の、家族になった。`, 10) : s.cats[x]!.stage < 3 ? note(change(t, x, { since, stage: 3, grew: s.day }), x, CLOSER, 6) : change(t, x, { since }) }, s)
    }
    case 'buy': return canBuy(s, a.what) ? coin({ ...s, ...(a.what === 'town' || !handy(s) ? {} : { hand: s.season }), bought: a.what, goods: { ...s.goods, [a.what]: s.goods[a.what] + 1 } }, 'made', -priceOf(s, a.what)!) : s
    case 'begin': {
      const who = a.who.filter((w, i) => newFaces(s).includes(w) && STAFF[w].wage && a.who.indexOf(w) === i)
      return s.team.picked || who.length !== a.who.length || who.length > openSeats(s) ? s : who.reduce(join, { ...s, team: { ...s.team, picked: true } })
    }
    case 'hire': {
      if (s.scene || s.phase === 'end' || !newFaces(s).includes(a.who) || (a.yes && STAFF[a.who].wage && !openSeats(s))) return s
      const t = { ...s, team: { ...s.team, asked: [...s.team.asked.filter((x) => x !== a.who), a.who] } }
      return a.yes ? join(t, a.who) : t
    }
    // 覚えたことは残して、休んで待っていてもらう
    case 'leave': return s.scene || s.phase === 'end' || !crew(s).includes(a.who) ? s : { ...s, team: { ...s.team, staff: { ...s.team.staff, [a.who]: { ...s.team.staff[a.who]!, today: null, out: true } } } }
    case 'build': return canBuild(s, a.what) ? coin({ ...s, ...(handy(s) ? { hand: s.season } : {}), site: { ...s.site, now: { what: a.what, until: s.day + BUILD[a.what].days } } }, 'made', -buildPrice(s, a.what)!) : s
    case 'plan': {
      if (!canPlan(s, a.what)) return s
      const { n, way } = s.site.plan[a.what], chosen = n === 1 ? a.way : way
      return chosen === undefined ? s : coin({ ...s, site: { ...s.site, plan: { ...s.site.plan, [a.what]: { n, way: chosen } }, now: { what: a.what, until: s.day + PLAN_DAYS } } }, 'made', -planPrice(s, a.what)!)
    }
    case 'ware': return canMake(s, a.what) ? { ...coin(s, 'make', -WARE[a.what].cost), ware: { k: a.what, left: WARE[a.what].stock } } : s
    // 書類を書くと、枠を一つ使う。お金は、審査の後に届く
    case 'grant': return idle && grantOf(s) ? pass({ ...s, grant: { season: s.season, day: s.day + GRANT.days, coins: grantOf(s) } }, s.used + 1) : s
    case 'lend': { const p = LEND.plans[a.size]; return canLend(s, a.size) ? { ...s, bank: { day: s.day + LEND.days, coins: p.coins, per: p.per, left: LEND.times } } : s }
    case 'aid': return canAid(s) ? { ...coin(s, 'aid', -aidCost(s)), aid: [...s.aid, s.season] } : s
    case 'repay': { const n = backNow(s); return n > 0 && s.phase !== 'end' && !s.scene ? { ...coin(s, 'back', -n), debt: s.debt - n } : s }
    case 'warm': {
      const x = nightOf(s)
      if (!x || (a.yes && s.coins < x.coins)) return s
      const to = (c: Cat): Partial<Life> => [{ photo: true }, { rest: 9 }, { gap: undefined, cool: undefined }, { grew: s.cats[c]!.grew - COLD.days }][kindOf(s.season)]
      return !a.yes ? { ...s, chill: s.season } : nightCats(s).reduce((t, c, i) => note(change(t, c, to(c)), c, x.done, i ? 2 : 6), { ...coin(s, 'other', -x.coins), chill: s.season })
    }
    // 目当ては、季節に一つ。いつ選んでもいい
    case 'aim': return canAim(s) && aimsOf(s.season).some((x) => x.k === a.k) && !aimShut(s, a.k) ? { ...s, aim: { season: s.season, k: a.k, base: countOf(s, a.k), won: 0 } } : s
    case 'duty': {
      const h = s.team.staff[a.who]
      if (!h || h.out || s.scene || s.phase === 'end' || (a.job === 'branch' && !canHost(s)) || (a.job === 'cafe' && !hasCafe(s)) || (a.once && (s.phase !== 'day' || !comes(s, a.who)))) return s
      return { ...s, team: { ...s.team, staff: { ...s.team.staff, [a.who]: a.once ? { ...h, today: a.job === h.duty ? null : a.job } : { ...h, duty: a.job, today: null } } } }
    }
    // 町へ出る。手術の日だけ、お金を使う
    case 'civic': return idle && civics(s).includes(a.act) && s.coins >= civicCost(s, a.act) ? go({ k: 'civic', act: a.act, round: rounds(s, a.act), pick: null }, { ...coin(s, 'other', -civicCost(s, a.act)), goods: a.act === 'spay' ? { ...s.goods, town: s.goods.town + 1 } : s.goods }) : s
    // 合わない所があれば、最後の日の前に、整えられる
    case 'visit': {
      if (!idle || !onTrial(s).includes(a.cat)) return s
      const l = s.cats[a.cat]!, r = dice(s.seed, 0, 21), n = s.did.visit, shy = pairOf(s, a.cat).some((c) => s.cats[c]!.stage < 3), list = SEE[shy || l.cool ? 'shy' : CATS[a.cat].usual], asks = ASKS.filter((x) => (!shy || !x.near) && !(x.ear && a.cat === 'shiratama'))
      const text = list[(r(4) + n) % list.length].replace('{cat}', CATS[a.cat].name)
      return go({ k: 'visit', cat: a.cat, text, ask: ASKS.indexOf(asks[(r(asks.length) + n) % asks.length]), pick: null }, note(s, a.cat, `${FAMILIES[l.family!].name}の家を、訪ねた。${text}`, 4))
    }
    // 家の人に、猫の好きな接し方を伝える
    case 'teach': {
      if (sc?.k !== 'visit' || sc.pick !== null || !s.cats[sc.cat]!.cool || a.way === mannerOf(s.cats[sc.cat]!.family!)) return s
      const all = pairOf(s, sc.cat), who = uneasy(s, sc.cat), ok = likeOf(who) === a.way, { name } = CATS[who]
      const t = all.reduce((x, c) => change(x, c, { taught: a.way, gap: undefined, ...(ok ? { cool: undefined, love: true } : {}) }), s)
      return { ...(ok ? learnt(note(t, sc.cat, TEACH[a.way].yes.replace('{cat}', name), 7), 'meet', 2) : t), scene: { ...sc, pick: 0, way: a.way } }
    }
    case 'say': if (sc?.k === 'visit' && sc.pick === null) return { ...pairOf(s, sc.cat).reduce((t, c) => change(t, c, { told: { ask: sc.ask, pick: a.pick }, gap: undefined }), s), scene: { ...sc, pick: a.pick } }
      return sc?.k !== 'civic' || sc.pick !== null ? s : { ...s, scene: { ...sc, pick: a.pick }, civic: { ...s.civic, chose: { ...s.civic.chose, [sc.act]: [...s.civic.chose[sc.act], a.pick] }, last: { ...s.civic.last, [sc.act]: s.season }, echo: { act: sc.act, round: sc.round, day: s.day + ECHO } } }
    // 駅前の部屋との行き来。仲間が送っていくので、枠は使わない
    case 'post': {
      if (s.scene || s.phase !== 'day') return s
      const all = withMate(s, a.cat)
      if (a.to === 'branch') return postCats(s).includes(a.cat) ? all.reduce((t, c) => note(change(t, c, { at: 'branch', away: true, since: s.day }), c, BRANCH.go, 3), s) : s
      return s.cats[a.cat]?.at === 'branch' && spare(s).hall >= all.length ? all.reduce((t, c) => note(settle(change(t, c, { at: 'wait', away: undefined }), c, 'hall'), c, BRANCH.back, 2), s) : s
    }
    // 施設も、写真も、記録も、次の季節へ続く
    case 'season': {
      if (s.phase !== 'end' || s.season >= LAST) return s
      const day = s.day + 1
      // 店を開ける日に、カフェのできる人が、店に立つ
      const host = s.season === 0 ? crew(s).find((w) => STAFF[w].can.includes('cafe')) : undefined, staff = host ? { ...s.team.staff, [host]: { ...s.team.staff[host]!, duty: 'cafe' as const } } : s.team.staff
      return morning({ ...s, team: { ...s.team, staff }, season: s.season + 1, starts: [...s.starts, day], calls: 0, called: day, letters: [], later: [], overs: 0, folk: { all: 0, suit: 0, was: hasCafe(s) ? [s.folk.all, s.folk.suit] : null }, ware: s.ware && madeNow({ ...s, season: s.season + 1 }, s.ware.k) ? s.ware : null, ...prepared(s) }, day)
    }
    case 'next': return s.phase !== 'evening' || formalOf(s) ? s : finished(s) ? { ...arrived(coin(cheered(s), 'lent', lentPay(s))), phase: 'end' } : cheered(morning(s, s.day + 1))
  }
}
