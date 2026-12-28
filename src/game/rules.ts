import { CAT_IDS } from '../data/cats.ts'
import { MONEY } from '../data/money.ts'
import { LIMITS } from '../data/schedule.ts'
import type { ApplicantId, CatId, Concern, TopicId } from '../data/types.ts'
import { FIXED, matchOf, type Fate } from './fate.ts'

export type CatPlace = 'home' | 'trial' | 'formal' | 'foster' | 'self'
export type CatPlaces = Record<CatId, CatPlace>

export interface Remaining {
  concerns: Concern[]
  /** すみの病状が分からない */
  illness: boolean
  count: number
}

export function remainingConcerns(
  applicant: ApplicantId, cat: CatId, conditions: readonly TopicId[], sumiKnown: boolean, f: Fate = FIXED,
): Remaining {
  const concerns = matchOf(applicant, cat, f).concerns.filter(
    (c) => c.condition === null || !conditions.includes(c.topic),
  )
  const illness = cat === 'sumi' && !sumiKnown
  return { concerns, illness, count: concerns.length + (illness ? 1 : 0) }
}

export type Outcome = 'calm' | 'uneasy' | 'return'
export function outcomeOf(count: number): Outcome {
  return count === 0 ? 'calm' : count === 1 ? 'uneasy' : 'return'
}

/** 2匹で迎える条件は、両方の猫が家にいる時だけ選べる */
export function conditionAvailable(concern: Concern, places: CatPlaces): boolean {
  if (concern.condition === null) return false
  return !concern.pairWith || places[concern.pairWith] === 'home'
}

/** 報告で明らかになる心配ごと。整えられるものを優先する */
export function revealedConcern(concerns: Concern[], places: CatPlaces): Concern | null {
  return concerns.find((c) => conditionAvailable(c, places)) ?? concerns[0] ?? null
}

/** 定員に数える猫。正式譲渡と預かりは数えない */
export function occupancy(places: CatPlaces): number {
  return CAT_IDS.filter((id) => ['home', 'trial', 'self'].includes(places[id])).length
}
export function hasRoom(places: CatPlaces): boolean {
  return occupancy(places) < LIMITS.capacity
}

/** 30日目に払う、猫にかかるお金 */
export function keepCost(places: CatPlaces): number {
  return CAT_IDS.filter((id) => places[id] === 'home' || places[id] === 'foster').length * MONEY.keepPerCat
}

/** 30日目の残り（検算用） */
export function moneyAtDay30(x: { retest: boolean; formal: number; kept: number; self: number; rescued?: boolean }): number {
  return MONEY.start + MONEY.living + MONEY.surgery
    + (x.retest ? MONEY.retest : 0)
    + x.formal * MONEY.formal
    + x.kept * MONEY.keepPerCat
    + x.self * MONEY.selfAdopt
    + (x.rescued ? MONEY.rescue : 0)
}

export function canOpen(money: number): boolean {
  return money >= MONEY.goal
}
