import {
  ELDER_IDS, ELDERS, FLOOR, FLOOR_LIMIT, GUEST_IDS, NEWCOMER_IDS, NEWCOMERS, NOT_TODAY, ROOM_IDS, ROOMS, RULE_IDS, RULE_LIMIT, STORY, TALKS, TOOL_IDS, TOOL_LIMIT, WEEK,
  type Elder, type Guest, type Newcomer, type Resident, type Room, type Rule, type Tool,
} from '../data/chapters.ts'
import { KIN, TRACE } from '../data/kin.ts'
import { APPLICANTS } from '../data/applicants.ts'
import { CASE_IDS, TOWN, type CaseId } from '../data/town.ts'
import { askKin, deepCount, moveTown, newTown, validTown, type Town, type TownMove } from './town.ts'
import type { ApplicantId, CatId, RescueChoice } from '../data/types.ts'

export const LATER_STEPS = ['spring', 'meet', 'rooms', 'week1', 'adjust', 'week2', 'town', 'case', 'townend', 'bridge', 'autumn', 'rules', 'floor', 'open', 'guest', 'reply', 'finale'] as const
export type LaterStep = (typeof LATER_STEPS)[number]
export interface Later {
  /** 第1章から家にいる猫 */
  elders: Elder[]
  rooms: Record<Newcomer, Room | null>
  /** 最初の一週間を過ごした部屋。始まるまでは null */
  first: Record<Newcomer, Room | null> | null
  /** 町の相談。この場面がなかった頃の記録の続きでは null */
  town: Town | null
  tools: Tool[]
  rules: Rule[]
  floor: Newcomer[]
  /** その人に紹介した猫。none は、紹介しなかった時 */
  guests: Partial<Record<Guest, Resident | 'none'>>
}
export interface LaterScene { type: 'later'; step: LaterStep; index: number }
export type LaterAction =
  | { type: 'next' }
  | { type: 'room'; cat: Newcomer; room: Room }
  | { type: 'tool'; tool: Tool }
  | { type: 'rule'; rule: Rule }
  | { type: 'floor'; cat: Newcomer }
  | { type: 'openCase'; id: CaseId }
  | { type: 'town'; move: TownMove }
  | { type: 'kin'; who: ApplicantId }
  | { type: 'introduce'; cat: Resident | 'none' }

export const newLater = (elders: Elder[] = [], kin: ApplicantId[] = []): Later => ({ elders, rooms: { azuki: null, shiratama: null, hachi: null, maru: null }, first: null, town: newTown(kin), tools: [], rules: [], floor: [], guests: {} })
/** 家に残っている猫。引き取った猫は入らない */
export const eldersOf = (places: Record<CatId, string>, rescue: RescueChoice | null): Elder[] =>
  ELDER_IDS.filter((c) => (c === 'kiji' ? rescue === 'accept' : places[c] === 'home'))
/** 町の人と力を合わせて落ち着いた相談か */
const eased = (l: Later, id: CaseId): boolean => l.town?.cases[id].done === 'deep'
/** カフェに来る人 */
export const guestsOf = (l: Later): Guest[] => GUEST_IDS.filter((g) => (g !== 'sakaki' || eased(l, 'park')) && (g !== 'nakano' || eased(l, 'lease')))
/** 店をのぞきに来る、手を貸してくれた家族 */
export const kinGuests = (l: Later): ApplicantId[] => (l.town ? l.town.kin.filter((a) => l.town!.asked[a]) : [])
/** 開店の日に、町の相談が残したこと */
export const traces = (l: Later): string[] => [...(eased(l, 'lost') ? [TRACE.lost] : []), ...(kinGuests(l).length ? [TRACE.kin.replace('{names}', kinGuests(l).map((a) => APPLICANTS[a].name).join('、'))] : [])]
export const kinAfter = (t: Town, id: CaseId): string[] => t.kin.flatMap((a) => { const h = t.asked[a]; return h && KIN[a][h].case === id && t.cases[id].done === h ? [KIN[a][h].after] : [] })
export const isCafe = (step: LaterStep): boolean => LATER_STEPS.indexOf(step) >= LATER_STEPS.indexOf('autumn')
export const inRoom = (l: Later, room: Room): Newcomer[] => NEWCOMER_IDS.filter((c) => l.rooms[c] === room)

export interface Note { cat: Newcomer; text: string; calm: boolean }

/** 部屋と工夫から決まる、一週間の様子 */
export function week(l: Later): Note[] {
  const has = (t: Tool) => l.tools.includes(t)
  return NEWCOMER_IDS.map((cat): Note => {
    const room = l.rooms[cat]
    const mates = NEWCOMER_IDS.filter((c) => c !== cat && l.rooms[c] === room)
    const chased = mates.includes('hachi') && !has('play')
    const note = (text: string, calm = true): Note => ({ cat, text, calm })
    switch (cat) {
      case 'azuki': return mates.length === 0 ? note(WEEK.azuki.alone) : has('cloth') ? note(WEEK.azuki.cloth) : note(WEEK.azuki.trouble, false)
      case 'shiratama':
        if (room === 'wide' && !has('knock')) return note(WEEK.shiratama.passing, false)
        if (chased) return note(WEEK.shiratama.hachi, false)
        return note(room === 'wide' ? WEEK.shiratama.knock : WEEK.shiratama.fine)
      case 'hachi': return has('play') ? note(WEEK.hachi.play) : mates.length > 0 ? note(WEEK.hachi.together) : note(WEEK.hachi.trouble, false)
      case 'maru':
        if (room === 'small') return note(WEEK.maru.dark, false)
        if (room === 'wide' && !has('step')) return note(WEEK.maru.high, false)
        if (chased) return note(WEEK.maru.hachi, false)
        return note(room === 'wide' ? WEEK.maru.step : WEEK.maru.sunny)
    }
  })
}

/** 店に出た日の様子 */
export const openDay = (l: Later): Note[] => NEWCOMER_IDS.map((cat) => {
  const f = FLOOR[cat]
  if (!l.floor.includes(cat)) return { cat, text: f.rest, calm: true }
  const calm = l.rules.includes(f.rule)
  if (!calm && cat === 'azuki' && eased(l, 'many')) return { cat, text: TRACE.many.floor, calm: true }
  return { cat, text: calm ? f.ok : f.no, calm }
})

/** その人に、その猫を紹介した時の話 */
export function talk(l: Later, guest: Guest, cat: Resident | 'none'): { text: string; after: string | null } {
  if (cat === 'none') return { text: NOT_TODAY, after: null }
  if (guest === 'ogawa' && cat === 'azuki' && eased(l, 'many')) return { text: TRACE.many.ogawa.go, after: TRACE.many.ogawa.after }
  const t = TALKS[guest][cat]
  return t.go && (!t.rule || l.rules.includes(t.rule)) ? { text: t.go, after: t.after! } : { text: t.later!, after: null }
}
/** 新しい家が決まった猫と、その家 */
export const homes = (l: Later): { cat: Resident; guest: Guest; after: string }[] => GUEST_IDS.flatMap((guest) => {
  const cat = l.guests[guest]
  if (!cat || cat === 'none') return []
  const { after } = talk(l, guest, cat)
  return after ? [{ cat, guest, after }] : []
})
export const staying = (l: Later): Resident[] => [...NEWCOMER_IDS, ...l.elders].filter((c) => !homes(l).some((h) => h.cat === c))

export const isElder = (c: Resident): c is Elder => c in ELDERS
export const infoOf = (c: Resident): { name: string; note: string } => (isElder(c) ? ELDERS[c] : NEWCOMERS[c])
export const namesOf = (cats: Resident[]): string => cats.map((c) => infoOf(c).name).join('、')

export function finaleLines(l: Later): string[] {
  const left = staying(l)
  return [...homes(l).map((h) => h.after), ...(left.length > 0 ? [STORY.waiting.replace('{names}', namesOf(left))] : []), left.length === 0 ? STORY.finaleEmpty : !l.town ? STORY.finale : deepCount(l.town) >= 2 ? TOWN.finaleQuiet : TOWN.finaleBusy, STORY.next]
}


const flip = <T,>(list: T[], x: T, limit: number): T[] => (list.includes(x) ? list.filter((y) => y !== x) : list.length < limit ? [...list, x] : list)

/** 今の場面で、先へ進めるか */
export function ready(l: Later, step: LaterStep): boolean {
  if (step === 'rooms' || step === 'adjust') return NEWCOMER_IDS.every((c) => l.rooms[c])
  if (step === 'rules') return l.rules.length === RULE_LIMIT
  if (step === 'floor') return l.floor.length > 0
  return step !== 'guest'
}

/** 効かない操作なら null。step が 'end' なら、記録へ */
export function stepLater(l: Later, scene: LaterScene, a: LaterAction): { later: Later; to: LaterScene | 'end' } | null {
  const { step, index } = scene
  const at = (s: LaterStep, i = 0): LaterScene => ({ type: 'later', step: s, index: i })
  const keep = (next: Partial<Later>) => ({ later: { ...l, ...next }, to: scene })
  switch (a.type) {
    case 'room': {
      if (!['rooms', 'adjust'].includes(step) || !NEWCOMER_IDS.includes(a.cat) || !ROOM_IDS.includes(a.room)) return null
      const now = l.rooms[a.cat]
      if (now === a.room) return null
      const there = inRoom(l, a.room)
      if (there.length < ROOMS[a.room].size) return keep({ rooms: { ...l.rooms, [a.cat]: a.room } })
      // いっぱいなら、先にいた猫と入れ替える
      return keep({ rooms: { ...l.rooms, [there[0]]: now, [a.cat]: a.room } })
    }
    case 'tool': {
      const tools = flip(l.tools, a.tool, TOOL_LIMIT)
      return step === 'adjust' && TOOL_IDS.includes(a.tool) && tools !== l.tools ? keep({ tools }) : null
    }
    case 'rule': {
      if (!RULE_IDS.includes(a.rule)) return null
      // 開けてみた後は、一枚だけ書き足せる
      if (step === 'open') return l.rules.length === RULE_LIMIT && !l.rules.includes(a.rule) ? keep({ rules: [...l.rules, a.rule] }) : null
      const rules = flip(l.rules, a.rule, RULE_LIMIT)
      return step === 'rules' && rules !== l.rules ? keep({ rules }) : null
    }
    case 'floor': {
      const floor = flip(l.floor, a.cat, FLOOR_LIMIT)
      return step === 'floor' && NEWCOMER_IDS.includes(a.cat) && floor !== l.floor ? keep({ floor }) : null
    }
    case 'introduce':
      if (step !== 'guest' || (a.cat !== 'none' && !staying(l).includes(a.cat))) return null
      return { later: { ...l, guests: { ...l.guests, [guestsOf(l)[index]]: a.cat } }, to: at('reply', index) }
    case 'openCase': {
      const i = CASE_IDS.indexOf(a.id)
      return step === 'town' && i >= 0 ? { later: l, to: at('case', i) } : null
    }
    case 'town': {
      const town = step === 'case' && l.town ? moveTown(l.town, CASE_IDS[index], a.move) : null
      return town ? keep({ town }) : null
    }
    case 'kin': {
      const town = step === 'case' && l.town ? askKin(l.town, CASE_IDS[index], a.who) : null
      return town ? keep({ town }) : null
    }
    case 'next':
      if (!ready(l, step)) return null
      if (step === 'case') return { later: l, to: at('town') }
      if (step === 'town') return { later: l, to: at('townend') }
      if (step === 'rooms') return { later: { ...l, first: l.rooms }, to: at('week1') }
      if (step === 'finale') return { later: l, to: 'end' }
      if (step === 'meet' && index + 1 < NEWCOMER_IDS.length) return { later: l, to: at('meet', index + 1) }
      if (step === 'reply' && index + 1 < guestsOf(l).length) return { later: l, to: at('guest', index + 1) }
      return { later: l, to: at(LATER_STEPS[LATER_STEPS.indexOf(step) + 1]) }
  }
}

const inList = <T,>(list: unknown, all: T[]): boolean => Array.isArray(list) && new Set(list).size === list.length && list.every((x) => all.includes(x as T))
export function validLater(l: Later | null | undefined): boolean {
  return !!l && !!l.rooms && !!l.guests && NEWCOMER_IDS.every((c) => l.rooms[c] === null || ROOM_IDS.includes(l.rooms[c]!))
    && (l.first === null || NEWCOMER_IDS.every((c) => ROOM_IDS.includes(l.first?.[c]!)))
    && (l.town === null || (!!l.town && validTown(l.town)))
    && inList(l.elders, ELDER_IDS)
    && inList(l.tools, TOOL_IDS) && inList(l.rules, RULE_IDS) && inList(l.floor, NEWCOMER_IDS)
    && Object.entries(l.guests).every(([g, c]) => GUEST_IDS.includes(g as Guest) && (c === 'none' || [...NEWCOMER_IDS, ...l.elders].includes(c as Resident)))
}
export const validScene = (x: LaterScene, l?: Later | null): boolean => !!l && (l.town !== null || !['town', 'case', 'townend'].includes(x.step)) && LATER_STEPS.includes(x.step) && Number.isInteger(x.index) && x.index >= 0
  && x.index < (x.step === 'meet' ? NEWCOMER_IDS.length : ['guest', 'reply'].includes(x.step) ? guestsOf(l).length : x.step === 'case' ? CASE_IDS.length : 1)
