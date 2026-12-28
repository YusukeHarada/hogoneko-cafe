// 新しく始めるたびに変わる、第1章の状況。番号から決まるので、同じ記録なら、いつ開いても同じになる。
// 変わるのは、会う順と、会いたい猫と、家の暮らし。結果は、いつも選んだことから決まる
import { APPLICANT_IDS, APPLICANTS, type Applicant } from '../data/applicants.ts'
import { CAT_IDS } from '../data/cats.ts'
import { OTHER, WISHES, type OtherLife } from '../data/lives.ts'
import { MATCHES } from '../data/matches.ts'
import { ROOMS_OF, type RoomSpot, type SpotId } from '../data/rooms.ts'
import { SCHEDULE, type FixedEvent } from '../data/schedule.ts'
import type { ApplicantId, CatId, Match } from '../data/types.ts'
import { dice, shuffle } from '../loop/engine.ts'

export interface Fate {
  schedule: { day: number; events: FixedEvent[] }[]
  wish: Record<ApplicantId, CatId>
  /** もう一つの暮らしの家 */
  other: Record<ApplicantId, boolean>
  /** それぞれの猫の、初めに見せる様子 */
  from: Record<CatId, number>
}

const each = <K extends string, T>(ids: K[], f: (id: K) => T) => Object.fromEntries(ids.map((x) => [x, f(x)])) as Record<K, T>
/** 番号のない、前からの記録 */
export const FIXED: Fate = { schedule: SCHEDULE, wish: each(APPLICANT_IDS, (a) => APPLICANTS[a].wish), other: each(APPLICANT_IDS, () => false), from: each(CAT_IDS, () => 0) }

/** 家族が会いに来る日。間が空きすぎず、月末までに、どの家のトライアルも進む */
const VISITS = [[2, 5, 10, 14, 18], [2, 6, 9, 13, 17], [3, 5, 10, 15, 18], [3, 6, 11, 14, 17], [2, 7, 10, 13, 18]]
/** 空き家の猫の相談ができる二組。どちらかは、後の方で来る */
const LATE: ApplicantId[] = ['noda', 'kataoka']

function build(seed: number): Fate {
  const roll = dice(seed, 1, 60)
  let people = shuffle(APPLICANT_IDS, roll)
  while (!people.slice(3).some((a) => LATE.includes(a))) people = shuffle(APPLICANT_IDS, roll)
  // どの猫にも、会いたい人がいる
  const wished = shuffle([...CAT_IDS, CAT_IDS[roll(3)], CAT_IDS[roll(3)]], roll), cats = shuffle(CAT_IDS, roll), visits = VISITS[roll(VISITS.length)]
  // はじめに会いに来る家族は、もう一緒に暮らしている猫に会いたい
  const one = APPLICANT_IDS.indexOf(people[0]), was = wished.indexOf(cats[0]);
  [wished[one], wished[was]] = [wished[was], wished[one]]
  const events = SCHEDULE.flatMap(({ day, events: list }) => list.map((e) => ({ day, e }))).filter(({ e }) => e.type !== 'interview')
  let n = 0
  const all = [...events.map(({ day, e }) => ({ day, e: e.type === 'cat' ? { ...e, cat: cats[n++] } : e })), ...people.map((applicant, i) => ({ day: visits[i], e: { type: 'interview', applicant } as FixedEvent }))]
  // 家の暮らしは、二組か三組が変わる
  const changed = shuffle(APPLICANT_IDS, roll).slice(0, 2 + roll(2))
  return {
    schedule: [...new Set(all.map((x) => x.day))].sort((a, b) => a - b).map((day) => ({ day, events: all.filter((x) => x.day === day).map((x) => x.e) })),
    wish: each(APPLICANT_IDS, (a) => wished[APPLICANT_IDS.indexOf(a)]), other: each(APPLICANT_IDS, (a) => changed.includes(a)), from: each(CAT_IDS, () => roll(3)),
  }
}
const made = new Map<number, Fate>()
export function fateOf(s: { seed?: number }): Fate {
  if (s.seed === undefined) return FIXED
  const f = made.get(s.seed) ?? build(s.seed)
  made.set(s.seed, f)
  return f
}

export const otherOf = (a: ApplicantId, f: Fate): OtherLife | null => (f.other[a] ? OTHER[a] : null)
/** その記録での、家の人の話 */
export function personOf(a: ApplicantId, f: Fate): Applicant {
  const p = APPLICANTS[a], o = otherOf(a, f), wish = f.wish[a]
  return { ...p, ...WISHES[a][wish], wish, answers: { ...p.answers, ...o?.answers }, heard: { ...p.heard, ...o?.heard } }
}
/** その記録での、家と猫の心配ごと。整えられない心配は、暮らしが変わっても残る */
export function matchOf(a: ApplicantId, cat: CatId, f: Fate): Match {
  const m = MATCHES[a][cat], o = otherOf(a, f)
  if (!o) return m
  const add = o.add[cat]
  return { ...m, settled: o.settled?.[cat] ?? m.settled, concerns: [...m.concerns.filter((c) => !o.drop.includes(c.topic)), ...(add ? [add] : [])] }
}
export const spotsOf = (a: ApplicantId, f: Fate): Record<SpotId, RoomSpot> => ({ ...ROOMS_OF[a].spots, ...otherOf(a, f)?.spots })
