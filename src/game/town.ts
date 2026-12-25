import { CASE_IDS, CASES, COST, TOWN_DAYS, type CaseId } from '../data/town.ts'

export type TownMove = 'look' | 'rush' | 'light' | 'deep'
export interface CaseState { looked: boolean; rushed: boolean; done: 'light' | 'deep' | null }
export interface Town { days: number; cases: Record<CaseId, CaseState> }

export const newTown = (): Town => ({ days: TOWN_DAYS, cases: Object.fromEntries(CASE_IDS.map((c) => [c, { looked: false, rushed: false, done: null }])) as Record<CaseId, CaseState> })
/** 力を合わせた相談で会った人が、手伝ってくれるか */
export const helped = (t: Town, id: CaseId): boolean => { const h = CASES[id].helper; return h !== null && t.cases[h].done === 'deep' }
export const costOf = (t: Town, id: CaseId, move: TownMove): number => COST[move] - (move === 'deep' && helped(t, id) ? 1 : 0)
/** 今、選べるもの（日数が足りないものも含む） */
export function movesOf(t: Town, id: CaseId): TownMove[] {
  const c = t.cases[id]
  if (c.done) return []
  return c.looked ? ['light', 'deep'] : c.rushed ? ['look'] : ['look', 'rush']
}
export const canMove = (t: Town, id: CaseId, move: TownMove): boolean => movesOf(t, id).includes(move) && t.days >= costOf(t, id, move)
export function moveTown(t: Town, id: CaseId, move: TownMove): Town | null {
  if (!canMove(t, id, move)) return null
  const patch: Partial<CaseState> = move === 'look' ? { looked: true } : move === 'rush' ? { rushed: true } : { done: move }
  return { days: t.days - costOf(t, id, move), cases: { ...t.cases, [id]: { ...t.cases[id], ...patch } } }
}
export const learned = (t: Town): CaseId[] => CASE_IDS.filter((c) => t.cases[c].looked || t.cases[c].rushed)
export const deepCount = (t: Town): number => CASE_IDS.filter((c) => t.cases[c].done === 'deep').length
export const allies = (t: Town): string[] => CASE_IDS.filter((c) => t.cases[c].done === 'deep').map((c) => CASES[c].ally)
export const validTown = (t: Town): boolean => Number.isInteger(t.days) && t.days >= 0 && t.days <= TOWN_DAYS && !!t.cases
  && CASE_IDS.every((c) => { const x = t.cases[c]; return !!x && typeof x.looked === 'boolean' && typeof x.rushed === 'boolean' && [null, 'light', 'deep'].includes(x.done) })
