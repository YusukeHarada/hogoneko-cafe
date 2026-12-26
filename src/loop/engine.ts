import { FURNITURE_IDS, type FurnitureId } from '../data/furniture.ts'
import { ELDER_IDS, NEWCOMER_IDS, TALKS, type Elder } from '../data/chapters.ts'
import type { CaseId } from '../data/town.ts'
import { FOLLOW, HAVE, HOMES, LATER, NEW, OVER, SIBLINGS, TOGETHER, type Need, type NewCat } from './more.ts'
import { AFTER, AGAIN, ALONE, BACK, BOOTHS, CALLS, CALLS_EMPTY, CALLS_NEXT, CAME, CAT_IDS, CATS, CLOSER, COINS, COME_BACK, COVER, FAIR, FAMILIES, FAMILY_IDS, FRESH, FRIENDS, GUESTS, HELP, KNOWN, LETTER, MEETS, MORE, NEWS, NIGHT, OUT, OVER_DAYS, OVER_FROM, PAIRS, ROOM, seasonOf, SEASONS, SETTLE, SHOP, SHOP_IDS, SLOTS, STATE_IDS, TRIAL, TURNS, VISIT, WAYS, type Cat, type FamilyId, type Goods, type OldCat, type Place, type State, type Way } from './data.ts'

/** wait 迎えを待っている / foster 預かりさんの家 / cell 個室 / hall 大部屋 / trial トライアル / home 家族 */
export type Where = 'wait' | 'foster' | 'cell' | 'hall' | 'trial' | 'home'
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
  /** カフェに出た次の日は 0。休むと増えて、2 で元気いっぱい */
  rest: number
  family?: FamilyId
  /** 第1章から、預かりの約束で暮らしている */
  lent?: boolean
  /** 紹介の写真を撮ってある */
  photo?: boolean
}
export interface Letter { family: FamilyId; cat: Cat; day: number; again?: boolean }
/** 猫の記録の一行。pose は、その時の姿 */
export interface Note { day: number; cat: Cat; text: string; rank: number; pose?: string }
export type CafeStep =
  | { kind: 'open' | 'glad' | 'idle'; family: FamilyId; text: string }
  | { kind: 'come'; family: FamilyId; cat: Cat; text: string; pose: string }
  | { kind: 'cat'; cat: Cat; text: string; pose: string }
export type Scene =
  | { k: 'stay'; cat: Cat; way: Way | null; ok: boolean; text: string }
  | { k: 'fetch'; cat: Cat; to: 'cell' | 'foster' }
  | { k: 'vet'; cats: Cat[] }
  | { k: 'meet'; letter: Letter; said: 'go' | 'wait' | null; both?: boolean }
  | { k: 'cafe'; cats: Cat[]; steps: CafeStep[]; letters: Letter[]; earned: number }
  | { k: 'fair'; families: FamilyId[]; said: { family: FamilyId; cat: Cat | null; go: boolean; text: string }[] }
export interface Loop {
  v: 2
  seed: number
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
  bought: boolean
  /** 朝の知らせ */
  mail: Note[]
  notes: Note[]
  /** 今日カフェに来る人 */
  guests: FamilyId[]
  opened: boolean
  fairs: number
  /** 春 0、夏 1、秋 2。starts は、それぞれの季節が始まった日 */
  season: number
  starts: number[]
  /** 譲渡した家の人が入院して、しばらく預かっている猫。over 済みなら、もう起きない */
  over: { cat: Cat; until: number } | null
  overs: number
  /** 町の相談で知り合い、猫を迎えたいと言ってくれた人 */
  friends: FamilyId[]
  /** した事の数。施設とカフェの割合を見る */
  did: Record<Scene['k'], number>
}
export type Action =
  | { type: 'stay'; cat: Cat } | { type: 'way'; way: Way } | { type: 'fetch'; cat: Cat } | { type: 'vet' }
  | { type: 'meet'; index: number } | { type: 'reply'; yes: boolean; both?: boolean }
  | { type: 'cafe'; cats: Cat[] } | { type: 'fair' } | { type: 'intro'; cat: Cat | null }
  | { type: 'close' } | { type: 'formal'; yes: boolean; back?: boolean } | { type: 'buy'; what: Goods } | { type: 'rest'; all?: boolean } | { type: 'next' } | { type: 'season' }

/** 日替わりだけに使う数列。選んだ後の結果には使わない */
export function dice(seed: number, day: number, salt: number): (n: number) => number {
  let a = (Math.imul(seed ^ 0x9e3779b9, 2654435761) ^ Math.imul(day + 1, 40503) ^ Math.imul(salt + 1, 7919)) >>> 0
  return (n) => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % n }
}
const shuffle = <T,>(list: readonly T[], roll: (n: number) => number): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = roll(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }

export const catsAt = (s: Loop, ...at: Where[]): Cat[] => CAT_IDS.filter((c) => s.cats[c] && at.includes(s.cats[c].at))
export const roomOf = (s: Loop) => ({ cell: ROOM.cell + s.goods.cell, hall: ROOM.hall + s.goods.hall * 2, foster: ROOM.foster + s.goods.foster })
/** 同じ所にいる、きょうだい */
export const mateOf = (s: Loop, c: Cat): Cat | null => { const m = SIBLINGS[c] as Cat | undefined; return m && s.cats[m] && s.cats[c] && s.cats[m].at === s.cats[c].at ? m : null }
/** きょうだいは一組で数える */
const leads = (s: Loop, cats: Cat[]): Cat[] => cats.filter((c) => { const m = mateOf(s, c); return !m || !cats.includes(m) || cats.indexOf(c) < cats.indexOf(m) })
const withMate = (s: Loop, c: Cat): Cat[] => { const m = mateOf(s, c); return m ? [c, m] : [c] }
/** 「ごまとあられ」 */
export const namesOf = (cats: Cat[]): string => cats.map((c) => CATS[c].name).join('と')
export const waiting = (s: Loop): Cat[] => leads(s, catsAt(s, 'wait'))
/** その季節に、行き先を探す猫 */
export const castOf = (s: Loop, season = s.season): Cat[] => CAT_IDS.filter((c) => seasonOf(c) === season && (season > 0 || !!s.cats[c] || (NEWCOMER_IDS as Cat[]).includes(c)))
/** 猫カフェは、夏から */
export const hasCafe = (s: Loop): boolean => s.season > 0
/** 空いている数。トライアル中の猫の寝床は、戻れるように空けておく。きょうだいは、一つの個室で過ごす */
export const spare = (s: Loop) => { const r = roomOf(s); return { cell: r.cell - leads(s, catsAt(s, 'cell')).length, hall: r.hall - catsAt(s, 'hall', 'trial').length - (s.over ? 1 : 0), foster: r.foster - leads(s, catsAt(s, 'foster')).length } }
/** 大部屋にいる猫。しばらく預かっている猫も入る */
export const inHall = (s: Loop): Cat[] => [...catsAt(s, 'hall'), ...(s.over ? [s.over.cat] : [])]
/** 季節の何日目か */
export const dayOf = (s: Loop, day = s.day): { season: string; n: number } => { const i = s.starts.findLastIndex((d) => day >= d); return { season: SEASONS[i], n: day - s.starts[i] + 1 } }
export const tired = (s: Loop, c: Cat): boolean => s.cats[c]!.rest <= 0
export const lively = (s: Loop, c: Cat): boolean => s.cats[c]!.rest >= 2
/** 今日の様子 */
export const stateOf = (s: Loop, c: Cat): State => { if (tired(s, c)) return 'sleep'; const r = dice(s.seed, s.day, 40 + CAT_IDS.indexOf(c)); return r(10) < 6 ? CATS[c].usual : STATE_IDS[r(4)] }
/** カフェに出られる猫 */
export const cafeCats = (s: Loop): Cat[] => !hasCafe(s) ? [] : catsAt(s, 'hall').filter((c) => s.cats[c]!.vet && s.cats[c]!.stage === 3 && !CATS[c].shy && !tired(s, c))
/** 家族になる人を探せる猫。検査が済んで、大部屋に移っている */
export const readyCats = (s: Loop): Cat[] => catsAt(s, 'hall').filter((c) => s.cats[c]!.vet && s.cats[c]!.stage >= 2)
/** 譲渡会で、会場へ行ける猫と、写真で紹介する猫 */
export const byPhoto = (s: Loop, c: Cat): boolean => !!CATS[c].shy || s.cats[c]!.stage < 3
const fee = (s: Loop) => COINS.vet - s.goods.fund * COINS.fund
/** 検査は、個室ごとに頼む。きょうだいは、一緒に診てもらう */
export const vetCats = (s: Loop): Cat[] => leads(s, catsAt(s, 'cell').filter((c) => !s.cats[c]!.vet)).slice(0, Math.min(2, Math.floor(s.coins / fee(s)))).flatMap((c) => withMate(s, c))
export const vetCost = (s: Loop): number => leads(s, vetCats(s)).length * fee(s)
export const stayCats = (s: Loop): Cat[] => [...catsAt(s, 'cell', 'hall'), ...(s.over ? [s.over.cat] : [])].filter((c) => c === s.over?.cat ? !lively(s, c) : s.cats[c]!.stage < 3 || (!lively(s, c) || (s.cats[c]!.vet && !s.cats[c]!.photo && !s.letters.some((l) => l.cat === c))))
export const isFair = (s: Loop): boolean => s.day % FAIR === 0
export const toFair = (s: Loop): number => (FAIR - (s.day % FAIR)) % FAIR
type Talk = { go?: string; after?: string; later?: string }
/** 前の季節に迎えた猫が、もう家にいるか */
const housemate = (s: Loop, f: FamilyId): Cat | undefined => catsAt(s, 'home').find((c) => s.cats[c]!.family === f)
/** 春の猫の話は、一組ずつ書いてある。夏からの猫は、その猫に要る二つのことに、家の暮らしが答える */
export function talkOf(s: Loop, f: FamilyId, c: Cat, both = false): Talk {
  if (!(c in NEW)) return f in MORE ? MORE[f as keyof typeof MORE][c as OldCat] : f in TALKS ? TALKS[f as keyof typeof TALKS][c as OldCat] ?? {} : {}
  const { needs, nod, after } = NEW[c as NewCat], has = housemate(s, f)
  const say = (n: Need): string => (has && n === 'alone' ? `-${HAVE.alone}` : has && n === 'company' ? `+${HAVE.company}` : both && n === 'company' && HOMES[f][n][0] === '-' ? `+${TOGETHER}` : HOMES[f][n]).replace('{cat}', has ? CATS[has].name : '')
  const lines = needs.map(say), not = lines.find((x) => x[0] === '-')
  return not ? { later: `「${not.slice(1)}」${LATER}` } : { go: `「${lines.map((x) => x.slice(1)).join('。')}」${nod}`, after: `${FAMILIES[f].name}の家の${CATS[c].name}は、${after}` }
}
export const afterOf = (s: Loop, f: FamilyId, c: Cat): string => talkOf(s, f, c, true).after ?? `${CATS[c].name}は、${FAMILIES[f].name}${AFTER}`
/** 一緒に迎えてもらえる、きょうだい */
export const partner = (s: Loop, c: Cat): Cat | null => { const m = mateOf(s, c); return m && readyCats(s).includes(m) ? m : null }
/** この季節に、もう家族か、トライアル中の猫がいる人。前の季節に迎えた家は、もう一匹迎えられる */
const settled = (s: Loop, f: FamilyId) => catsAt(s, 'trial', 'home').some((c) => s.cats[c]!.family === f && seasonOf(c) === s.season)
const people = (s: Loop) => FAMILY_IDS.filter((f) => (FAMILIES[f].season ?? 0) <= s.season && (!Object.values(FRIENDS).includes(f) || s.friends.includes(f)))
const busy = (s: Loop, f: FamilyId) => settled(s, f) || s.letters.some((l) => l.family === f) || s.later.some((l) => l.family === f)
const free = (s: Loop) => { const open = people(s).filter((f) => !settled(s, f)), calm = open.filter((f) => !busy(s, f)); return { open, calm } }

const change = (s: Loop, c: Cat, to: Partial<Life>): Loop => ({ ...s, cats: { ...s.cats, [c]: { ...s.cats[c]!, ...to } } })
/** 空いている、いちばん奥の寝床へ移る */
const settle = (s: Loop, c: Cat, at: 'cell' | 'hall', to: Partial<Life> = {}): Loop => { const taken = [...catsAt(s, ...(at === 'cell' ? ['cell' as const] : ['hall' as const, 'trial' as const])), ...(at === 'hall' && s.over ? [s.over.cat] : [])].map((x) => s.cats[x]!.spot); let spot = 0; while (taken.includes(spot)) spot++; return change(s, c, { ...to, at, spot, since: s.day }) }
/** きょうだいは、一緒に移る。個室では、同じ部屋 */
const move = (s: Loop, c: Cat, at: 'cell' | 'hall', to: Partial<Life> = {}): Loop => { const m = mateOf(s, c), t = settle(s, c, at, to); return !m ? t : at === 'cell' ? change(t, m, { ...to, at, spot: t.cats[c]!.spot, since: s.day }) : settle(t, m, at, to) }
const note = (s: Loop, cat: Cat, text: string, rank: number, pose?: string): Loop => (s.notes.some((n) => n.cat === cat && n.text === text) ? s : { ...s, notes: [...s.notes, { day: s.day, cat, text, rank, pose }] })
const mail = (s: Loop, cat: Cat, text: string, rank: number, keep = true): Loop => { const n = keep ? note(s, cat, text, rank) : s; return { ...n, mail: [...n.mail, { day: s.day, cat, text, rank }] } }
const grow = (s: Loop, c: Cat): Loop => change(s, c, { stage: s.cats[c]!.stage + 1, grew: s.day, tried: [] })
/** 同じ猫への、ほかの人の手紙は、ここで終わる。その人は、別の猫に会いに来られる */
const leave = (s: Loop, f: FamilyId, c: Cat): Loop => ({ ...s, letters: s.letters.filter((l) => l.cat !== c && l.family !== f), later: s.later.filter((l) => l.cat !== c && l.family !== f) })
const start = (s: Loop, f: FamilyId, c: Cat): Loop => note(leave(change(s, c, { at: 'trial', since: s.day, family: f }), f, c), c, `${FAMILIES[f].name}の家で、トライアルが始まった。`, 8)
const putOff = (s: Loop, l: Letter): Loop => ({ ...s, letters: s.letters.filter((x) => x !== l && !(x.family === l.family && x.cat === l.cat)), later: [...s.later, { family: l.family, cat: l.cat, day: s.day + BACK, again: true }] })
/** 迎える話が進むか。支度をして戻った人とは、必ず進む */
export const goes = (s: Loop, l: Pick<Letter, 'family' | 'cat' | 'again'>, both = false): boolean => !!l.again || !!talkOf(s, l.family, l.cat, both).go
export const replyOf = (s: Loop, l: Letter, both = false): string => { const t = talkOf(s, l.family, l.cat, both); return l.again ? AGAIN : t.go ?? t.later ?? LATER }
/** トライアルへ。きょうだいが一緒なら、二匹で */
const launch = (s: Loop, f: FamilyId, c: Cat, both: boolean): Loop => { const m = both ? partner(s, c) : null, t = start(s, f, c); return m ? start(t, f, m) : t }

/** その日の朝。知らせが届き、部屋の移動が済んでいる */
export function morning(was: Loop, day: number): Loop {
  let s: Loop = { ...was, day, used: 0, phase: 'day', scene: null, bought: false, mail: [], opened: false }
  // -1 は昨日カフェに出た猫で、今日は休む。9 は昨日ゆっくり過ごした猫で、今日は元気いっぱい
  for (const c of [...catsAt(s, 'cell'), ...inHall(s)]) { const { rest } = s.cats[c]!; s = change(s, c, { rest: rest === -1 ? 0 : Math.min(2, rest + 1 + s.goods.tower) }) }
  // 前からの約束
  for (const c of leads(s, catsAt(s, 'trial'))) if (day - s.cats[c]!.since === 1) s = mail(s, c, `${FAMILIES[s.cats[c]!.family!].name}から。${NEWS[dice(s.seed, day, 8)(NEWS.length)]}`, 3)
  for (const c of catsAt(s, 'home')) if (day - s.cats[c]!.since === 3) s = mail(s, c, afterOf(s, s.cats[c]!.family!, c), 5)
  // 譲渡した後も、縁は続く
  if (s.over && day >= s.over.until) { const { cat } = s.over; s = mail({ ...s, over: null }, cat, OVER.leave.replace('{family}', FAMILIES[s.cats[cat]!.family!].name).replace('{cat}', CATS[cat].name), 7) }
  if (s.season === 2 && !s.overs && day - s.starts[2] >= OVER_FROM && spare(s).hall > 0) {
    const old = catsAt(s, 'home').filter((c) => seasonOf(c) < 2), cat = old.find((c) => s.cats[c]!.family === 'noda') ?? shuffle(old, dice(s.seed, day, 9))[0]
    if (cat) { const { since } = s.cats[cat]!; s = change(settle(s, cat, 'hall'), cat, { at: 'home', since, rest: 1 }); s = mail({ ...s, over: { cat, until: day + OVER_DAYS }, overs: 1 }, cat, OVER.come.replace('{family}', FAMILIES[s.cats[cat]!.family!].name).replace('{cat}', CATS[cat].name), 6) }
  }
  // 仲間と町の人が、手の回らない所を引き受ける
  for (const l of s.letters) {
    if (day - l.day < COVER || !s.letters.includes(l)) continue
    const both = !!partner(s, l.cat)
    s = goes(s, l, both) ? mail(launch(s, l.family, l.cat, both), l.cat, `仲間が代わりに、${FAMILIES[l.family].name}と会った。トライアルが始まった。`, 7, false) : mail(putOff(s, l), l.cat, `仲間が代わりに、${FAMILIES[l.family].name}と会った。支度をして、また来るという。`, 2, false)
  }
  for (const c of catsAt(s, 'cell', 'foster')) if (!s.cats[c]!.vet && day - s.cats[c]!.came >= VISIT) s = mail({ ...change(s, c, { vet: true }), coins: Math.max(0, s.coins - fee(s)) }, c, '往診の先生が、寄ってくれた。検査が済んだ。', 3)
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
  for (const c of catsAt(s, 'cell', 'foster', 'hall')) { const l = s.cats[c]!; if (l.stage < 3 && day - l.grew >= SETTLE - s.goods.den) s = mail(grow(s, c), c, ALONE[l.stage], 4) }
  // 新しい相談
  const today = day - s.starts[s.season] + 1, plan = s.season ? CALLS_NEXT : ELDER_IDS.some((c) => s.cats[c]?.came === 1) ? CALLS : CALLS_EMPTY
  const order: Cat[] = shuffle(s.season ? castOf(s).filter((c) => c !== 'arare') : NEWCOMER_IDS, dice(s.seed, s.season, 2))
  // 一日に一件。季節の初めの日だけ、二件
  for (let n = 0; n < (today === 1 ? 2 : 1) && s.calls < order.length && (today >= plan[s.calls] || (today > 4 && spare(s).cell > 0 && !catsAt(s, 'wait').length && day - s.called >= 2)); n++) {
    const c = order[s.calls], life: Life = { at: 'wait', spot: 0, since: day, came: day, stage: 0, grew: day, vet: false, tried: [], rest: 1 }, m = SIBLINGS[c] as Cat | undefined
    s = { ...s, calls: s.calls + 1, called: day, cats: { ...s.cats, [c]: life, ...(m ? { [m]: life } : {}) } }
    s = mail(s, c, `相談の電話。${CAME[c].call}`, 6, false)
  }
  // 会いたいという手紙
  for (const l of s.later) if (day >= l.day) { s = { ...s, later: s.later.filter((x) => x !== l) }; if (readyCats(s).includes(l.cat) && !settled(s, l.family)) s = { ...s, letters: [...s.letters, { ...l, day }] } }
  // 支度をしている人からは、待っている間に重ねて届かない
  const wants = (c: Cat, salt: number) => { const { open, calm } = free(s), pool = calm.length ? calm : open; const f = shuffle(pool, dice(s.seed, day, salt))[0]; return f && ![...s.letters, ...s.later].some((l) => l.cat === c && l.family === f) ? f : undefined }
  for (const c of readyCats(s)) {
    const none = !s.letters.some((l) => l.cat === c), l = s.cats[c]!
    if (!l.photo && !(none && (day - l.grew) % (LETTER - s.goods.board) === LETTER - s.goods.board - 1)) continue
    const f = wants(c, 50 + CAT_IDS.indexOf(c))
    s = change(s, c, { photo: false })
    if (f) s = { ...s, letters: [...s.letters, { family: f, cat: c, day }] }
  }
  // 今日カフェに来る人。まだ家族を探している人から
  const { open, calm } = free(s), roll = dice(s.seed, day, 1), first = shuffle(calm, roll)
  if (hasCafe(s)) s = { ...s, guests: [...first, ...shuffle(open.filter((f) => !first.includes(f)), roll), ...shuffle(people(s).filter((f) => !open.includes(f)), roll)].slice(0, GUESTS) }
  return { ...s, coins: s.coins + (day > 1 ? (hasCafe(s) ? COINS.gift : COINS.spring) : 0) }
}
/** 第1章の結果。elders は家に残った猫、gone は送り出した猫とその家 */
export interface Origin { elders: Elder[]; gone: { cat: Elder; family: FamilyId; lent: boolean }[] }
/** 第1章の猫が来た時の様子。すみは、場所が変わって、また少し隠れている */
const ARRIVE: Record<Elder, number> = { mugi: 3, sumi: 1, kohaku: 3, kiji: 2 }
export function newLoop(seed: number, { elders, gone }: Origin = { elders: ['mugi', 'sumi'], gone: [] }): Loop {
  const life = (to: Partial<Life>): Life => ({ at: 'hall', spot: 0, since: 1, came: 1, stage: 3, grew: 1, vet: true, tried: [], rest: 0, ...to })
  const s: Loop = { v: 2, seed, day: 0, coins: COINS.start, used: 0, phase: 'day', scene: null,
    cats: { ...Object.fromEntries(elders.map((c, spot) => [c, life({ spot, stage: ARRIVE[c] })])), ...Object.fromEntries(gone.map(({ cat, family, lent }) => [cat, life({ at: 'home', since: BEFORE, came: BEFORE, grew: BEFORE, family, ...(lent ? { lent } : {}) })])) },
    calls: 0, called: 0, letters: [], later: [], season: 0, starts: [1], over: null, overs: 0, friends: [],
    goods: { cell: 0, hall: 0, foster: 0, den: 0, tower: 0, board: 0, fund: 0 }, bought: false, mail: [], guests: [], opened: false, fairs: 0, did: { stay: 0, fetch: 0, vet: 0, meet: 0, cafe: 0, fair: 0 },
    notes: elders.map((cat) => ({ day: 1, cat, text: CAME[cat].came, rank: 1 })) }
  return morning(s, 1)
}
/** 第1章のうちに家族が決まった猫の、日付の代わり */
const BEFORE = -30
export const fromBefore = (s: Loop, c: Cat): boolean => s.cats[c]!.came === BEFORE
/** 夏の開店。町の相談で力を合わせたことが、施設に残る */
export function openCafe(s: Loop, deep: CaseId[]): Loop {
  const friends = deep.flatMap((id) => FRIENDS[id] ?? [])
  return step({ ...s, friends, goods: deep.includes('many') ? { ...s.goods, den: 1 } : s.goods }, { type: 'season' })
}

/** カフェの床。5×4 マス */
export const COLS = 5
/** カフェの家具は、動かさない */
export const LAID: Partial<Record<FurnitureId, number>> = { box: 5, tower: 4, plant: 9, cushion: 17, books: 3 }
export const SEATS = [6, 13]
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
/** カフェを開ける。来た人のそばへ、猫が自分から寄っていく */
function runCafe(s: Loop, cats: Cat[]): Extract<Scene, { k: 'cafe' }> {
  const steps: CafeStep[] = [], letters: Letter[] = [], at = spots(s, cats)
  const slots = cats.flatMap((c) => (lively(s, c) ? [c, c] : [c]))
  const acts = cats.map((cat): CafeStep => { if (lively(s, cat)) return { kind: 'cat', cat, text: FRESH[cat], pose: `${cat}:fresh` }; const p = goodAt(at[cat]!) ?? 'floor', place = CATS[cat].acts[p] ? p : 'floor'; return { kind: 'cat', cat, text: CATS[cat].acts[place]!, pose: `${cat}:${place}` } })
  s.guests.forEach((family, i) => {
    // 同じ猫に二度会うより、別の猫を先に
    const cat = slots.filter((c, j) => slots.indexOf(c) === j)[i] ?? slots.filter((c, j) => slots.indexOf(c) !== j)[0]
    steps.push({ kind: 'open', family, text: `${FAMILIES[family].name}が来た。` }, ...acts.splice(0, 1))
    if (!cat) { steps.push({ kind: 'idle', family, text: FAMILIES[family].idle }); return }
    const state = stateOf(s, cat)
    steps.push({ kind: 'come', family, cat, text: MEETS[cat][state], pose: `${cat}@${state}` })
    const ask = !busy(s, family)
    if (ask) letters.push({ family, cat, day: s.day })
    steps.push({ kind: 'glad', family, text: ask ? `${FAMILIES[family].name}は、${CATS[cat].name}のことを聞いて帰った。` : `${FAMILIES[family].name}は、写真を一枚撮った。` })
  })
  steps.push(...acts)
  const both = PAIRS.find((p) => cats.includes(p.from) && cats.includes(p.to))
  if (both) steps.push({ kind: 'cat', cat: both.to, text: both.text, pose: `${both.from}>${both.to}` })
  return { k: 'cafe', cats, steps, letters, earned: s.guests.length * COINS.guest + cats.filter((c) => lively(s, c)).length * COINS.lively }
}

/** トライアルの最後の日の返事を待つ猫 */
export const formalOf = (s: Loop): Cat | null => (s.phase === 'evening' ? catsAt(s, 'trial').find((c) => s.day - s.cats[c]!.since >= TRIAL) ?? null : null)
export const priceOf = (s: Loop, g: Goods): number | null => SHOP[g].prices[s.goods[g]] ?? null
export const canBuy = (s: Loop, g: Goods): boolean => s.phase === 'evening' && !s.bought && onSale(s).includes(g) && s.coins >= priceOf(s, g)!
export const onSale = (s: Loop): Goods[] => SHOP_IDS.filter((g) => priceOf(s, g) !== null && (SHOP[g].season ?? 0) <= s.season)
/** 今日いちばん残ること */
export const headline = (s: Loop): Note | null => s.notes.filter((n) => n.day === s.day).sort((a, b) => b.rank - a.rank)[0] ?? null
/** 明日、必ず起きること。夜に二つまで見せる */
export function ahead(s: Loop): { cat?: Cat; text: string }[] {
  const next = s.day + 1, trial = leads(s, catsAt(s, 'trial')), of = (c: Cat) => FAMILIES[s.cats[c]!.family!].name
  return [
    ...trial.filter((c) => next - s.cats[c]!.since >= TRIAL).map((cat) => ({ cat, text: `トライアルの、最後の日。${of(cat)}の家を訪ねる。` })),
    ...(next % FAIR === 0 && readyCats(s).length ? [{ text: '町の集会所で、譲渡会がある。' }] : []),
    // その猫を先に迎える人がいる時は、約束しない
    ...s.later.filter((l) => l.day <= next && readyCats(s).includes(l.cat) && !settled(s, l.family) && !s.letters.some((x) => x.cat === l.cat)).map((l) => ({ cat: l.cat, text: `${FAMILIES[l.family].name}が、支度をして、また来る。` })),
    ...(s.over && s.over.until <= next ? [{ cat: s.over.cat, text: `${of(s.over.cat)}が、迎えに来る。` }] : []),
    ...trial.filter((c) => next - s.cats[c]!.since === 1).map((cat) => ({ cat, text: `${of(cat)}から、最初の知らせが届く。` })),
    ...catsAt(s, 'home').filter((c) => next - s.cats[c]!.since === 3).map((cat) => ({ cat, text: `${of(cat)}から、便りが届く。` })),
  ].slice(0, 2)
}
export const finished = (s: Loop): boolean => !s.over && castOf(s).every((c) => s.cats[c]?.at === 'home')
/** 慣れるうちに分かったこと */
export const known = (s: Loop, c: Cat): string[] => KNOWN[c].slice(0, Math.max(0, (s.cats[c]?.stage ?? 0) - 1))
export const introCats = (s: Loop): Cat[] => (s.scene?.k === 'fair' ? readyCats(s).filter((c) => s.scene?.k === 'fair' && !s.scene.said.some((x) => x.cat === c)) : [])

export function step(s: Loop, a: Action): Loop {
  const idle = s.phase === 'day' && s.scene === null && s.used < SLOTS
  const go = (scene: Scene, t: Loop = s): Loop => ({ ...t, scene, did: { ...t.did, [scene.k]: t.did[scene.k] + 1 } })
  const sc = s.scene
  switch (a.type) {
    case 'stay': {
      if (!idle || !stayCats(s).includes(a.cat)) return s
      if (a.cat === s.over?.cat) { const text = OVER.stay.replace('{family}', FAMILIES[s.cats[a.cat]!.family!].name); return go({ k: 'stay', cat: a.cat, way: 'still', ok: true, text }, note(change(s, a.cat, { rest: 9 }), a.cat, text, 4)) }
      if (s.cats[a.cat]!.stage < 3) return go({ k: 'stay', cat: a.cat, way: null, ok: false, text: '' })
      // 慣れた猫とは、ゆっくり過ごして、紹介の写真を撮る。9 は、明日元気いっぱいの印
      return go({ k: 'stay', cat: a.cat, way: 'still', ok: true, text: NIGHT[a.cat] }, note(change(s, a.cat, { photo: s.cats[a.cat]!.vet, rest: tired(s, a.cat) ? 1 : 9 }), a.cat, NIGHT[a.cat], 2, `${a.cat}:night`))
    }
    case 'way': {
      if (sc?.k !== 'stay' || sc.way) return s
      const l = s.cats[sc.cat]!, t = TURNS[sc.cat][l.stage]
      if (l.tried.includes(a.way)) return s
      if (t.way !== a.way) return { ...change(s, sc.cat, { tried: [...l.tried, a.way] }), scene: { ...sc, way: a.way, text: WAYS[a.way].no } }
      return { ...note(grow(s, sc.cat), sc.cat, t.ok, 5 + l.stage * .1), scene: { ...sc, way: a.way, ok: true, text: t.ok } }
    }
    case 'fetch': {
      const room = spare(s), to = room.cell > 0 ? 'cell' : room.foster > 0 ? 'foster' : null
      if (!idle || !to || s.cats[a.cat]?.at !== 'wait') return s
      const all = withMate(s, a.cat)
      let t = to === 'cell' ? move(s, a.cat, to, { came: s.day, grew: s.day }) : all.reduce((x, c) => change(x, c, { at: to, since: s.day, came: s.day, grew: s.day }), s)
      for (const c of all) t = note(t, c, CAME[c].came, c === a.cat ? 6 : 5)
      return go({ k: 'fetch', cat: a.cat, to }, t)
    }
    case 'vet': {
      const cats = vetCats(s)
      if (!idle || !cats.length) return s
      let t: Loop = { ...s, coins: s.coins - vetCost(s) }
      for (const c of cats) t = note(change(t, c, { vet: true }), c, '往診の先生に診てもらい、検査が済んだ。', 3)
      for (const c of leads(s, cats)) if (spare(t).hall >= withMate(t, c).length) t = move(t, c, 'hall')
      return go({ k: 'vet', cats }, t)
    }
    case 'meet': { const letter = s.letters[a.index]; return idle && letter ? go({ k: 'meet', letter, said: null }) : s }
    case 'reply': {
      if (sc?.k !== 'meet' || sc.said) return s
      const { letter: l } = sc, c = CATS[l.cat].name
      const both = !!a.both && !!partner(s, l.cat)
      if (!goes(s, l, both) && !(partner(s, l.cat) && goes(s, l, true))) return { ...note(putOff(s, l), l.cat, `${FAMILIES[l.family].name}と会った。また来ることになった。`, 4), scene: { ...sc, said: 'wait' } }
      // 待ってもらっても、手紙は残る
      return a.yes && goes(s, l, both) ? { ...launch(s, l.family, l.cat, both), scene: { ...sc, said: 'go', both } } : { ...note({ ...s, letters: s.letters.map((x) => (x === l || (x.family === l.family && x.cat === l.cat) ? { ...x, day: s.day } : x)) }, l.cat, `${FAMILIES[l.family].name}に、${c}のことを話した。`, 2), scene: { ...sc, said: 'wait' } }
    }
    case 'cafe': {
      const cats = a.cats.filter((c, i) => cafeCats(s).includes(c) && a.cats.indexOf(c) === i)
      if (!idle || s.opened || !cats.length || cats.length > OUT) return s
      const scene = runCafe(s, cats)
      let t: Loop = { ...s, opened: true, coins: s.coins + scene.earned, letters: [...s.letters, ...scene.letters] }
      for (const x of scene.steps) if ('pose' in x) t = note(t, x.cat, x.text, x.kind === 'come' ? 3 : 2, x.pose)
      // -1 は、明日休む印
      for (const c of cats) t = change(t, c, { rest: -1 })
      return go(scene, t)
    }
    case 'fair': return idle && isFair(s) && s.fairs < s.day / FAIR && readyCats(s).length ? go({ k: 'fair', families: shuffle(free(s).open, dice(s.seed, s.day, 5)).slice(0, BOOTHS), said: [] }, { ...s, fairs: s.day / FAIR, coins: s.coins + COINS.fair }) : s
    case 'intro': {
      if (sc?.k !== 'fair' || sc.said.length >= sc.families.length) return s
      const family = sc.families[sc.said.length], cat = a.cat
      const say = (t: Loop, goNow: boolean, text: string): Loop => ({ ...t, scene: { ...sc, said: [...sc.said, { family, cat, go: goNow, text }] } })
      if (cat === null) return say(s, false, FAMILIES[family].idle)
      if (!introCats(s).includes(cat)) return s
      const l: Letter = { family, cat, day: s.day }, n = CATS[cat].name
      // 会場に来ていない猫は、後日、施設で会う
      if (byPhoto(s, cat)) return say(note({ ...s, letters: [...s.letters.filter((x) => x.family !== family || x.cat !== cat), l] }, cat, `譲渡会で、写真を見てもらった。`, 3), false, `写真を、長く見ていた。「今度、${n}に会いに行きます」`)
      const both = !!partner(s, cat)
      return goes(s, l, both) ? say(note(launch(s, family, cat, both), cat, `譲渡会で、${FAMILIES[family].name}に会った。`, 7), true, `${replyOf(s, l, both)}${both ? '二匹一緒に、行くことになった。' : ''}`) : say(note(putOff(s, l), cat, `譲渡会で、${FAMILIES[family].name}に会った。`, 3), false, replyOf(s, l, both))
    }
    case 'close': {
      if (!sc || (sc.k === 'stay' && !sc.way) || (sc.k === 'meet' && !sc.said) || (sc.k === 'fair' && sc.said.length < sc.families.length && introCats(s).length > 0)) return s
      return { ...s, scene: null, used: s.used + 1, phase: s.used + 1 >= SLOTS ? 'evening' : 'day' }
    }
    // 手の空いた時は、仲間と施設の仕事をする。all は、することのない日を、夜まで進める
    case 'rest': { const used = a.all ? SLOTS : s.used + 1; return idle ? { ...s, used, phase: used >= SLOTS ? 'evening' : 'day' } : s }
    case 'formal': {
      const c = formalOf(s)
      if (!c) return s
      const f = s.cats[c]!.family!
      const m = mateOf(s, c), all = m && s.cats[m]!.family === f ? [c, m] : [c]
      // 寝床は空けてある。戻った後も、支度をして、また会える
      if (a.back) return { ...all.reduce((t, x) => note(change(t, x, { at: 'hall', since: s.day, family: undefined, rest: 1 }), x, COME_BACK, 6), s), later: [...s.later, { family: f, cat: c, day: s.day + BACK, again: true }] }
      return all.reduce((t, x) => (a.yes ? note(change(t, x, { at: 'home', since: s.day }), x, `${FAMILIES[f].name}の、家族になった。`, 10) : s.cats[x]!.stage < 3 ? note(change(t, x, { since: s.day - TRIAL + 1, stage: 3, grew: s.day }), x, CLOSER, 6) : change(t, x, { since: s.day - TRIAL + 1 })), s)
    }
    case 'buy': return canBuy(s, a.what) ? { ...s, bought: true, coins: s.coins - priceOf(s, a.what)!, goods: { ...s.goods, [a.what]: s.goods[a.what] + 1 } } : s
    // 施設も、写真も、記録も、次の季節へ続く
    case 'season': {
      if (s.phase !== 'end' || s.season >= SEASONS.length - 1) return s
      const day = s.day + 1
      return morning({ ...s, season: s.season + 1, starts: [...s.starts, day], calls: 0, called: day, letters: [], later: [], coins: s.coins + COINS.season }, day)
    }
    case 'next': return s.phase !== 'evening' || formalOf(s) ? s : finished(s) ? { ...s, phase: 'end' } : morning(s, s.day + 1)
  }
}
