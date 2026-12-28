import { ELDER_IDS, STORY } from '../data/chapters.ts'
import { APPLICANTS } from '../data/applicants.ts'
import { KIN, TRACE } from '../data/kin.ts'
import { CASE_IDS, TOWN, type CaseId } from '../data/town.ts'
import type { ApplicantId } from '../data/types.ts'
import { canGoOn, castFor, dice, fromBefore, namesOf, newLoop, openCafe, step as stepLoop, type Action as LoopAction, type Loop, type Origin } from '../loop/engine.ts'
import { COINS, FINALE } from '../loop/data.ts'
import { MEDICAL, MONEY } from '../data/money.ts'
import { validLoop } from '../loop/save.ts'
import { askKin, deepCount, moveTown, newTown, validTown, type Town, type TownMove } from './town.ts'
import type { GameState } from './state.ts'

/** shelter は施設の一日（春）、cafe は施設と猫カフェの一日（夏と秋） */
export const LATER_STEPS = ['spring', 'shelter', 'town', 'case', 'townend', 'bridge', 'autumn', 'cafe', 'finale'] as const
export type LaterStep = (typeof LATER_STEPS)[number]
export interface Later { shelter: Loop; town: Town }
export interface LaterScene { type: 'later'; step: LaterStep; index: number }
export type LaterAction =
  | { type: 'next' }
  | { type: 'openCase'; id: CaseId }
  | { type: 'town'; move: TownMove }
  | { type: 'kin'; who: ApplicantId }
  | { type: 'shelter'; do: LoopAction }

/** 第1章で払った医療費（万円）。施設をつくる時に、助成金で戻る */
export const refundOf = (s: Pick<GameState, 'ledger'>): number => -s.ledger.filter((l) => (Object.values(MEDICAL) as string[]).includes(l.label)).reduce((n, l) => n + l.amount, 0)
/** 貯金と戻った医療費から、施設をつくるお金を引いた残りを、施設の最初のお金にする。足りない人も、町の人の持ち寄りで、決まった額から始められる。left は貯金（万円）、返すのは千円の数 */
/** 町の人の持ち寄りが、いるか。left は貯金（万円） */
export const fundShort = (s: Pick<GameState, 'ledger'>, left = MONEY.start + s.ledger.reduce((n, l) => n + l.amount, 0)): boolean => left + refundOf(s) - MONEY.goal < COINS.start / 10
export const fundOf = (s: Pick<GameState, 'ledger'>, left = MONEY.start + s.ledger.reduce((n, l) => n + l.amount, 0)): number => Math.max(COINS.start, (left + refundOf(s) - MONEY.goal) * 10)
/** 家に残った猫は施設で家族を探し、送り出した猫は写真に並ぶ。自分で引き取った猫は、施設の猫に数えない */
export function originOf(s: GameState): Origin {
  return {
    coins: fundOf(s),
    elders: ELDER_IDS.filter((c) => (c === 'kiji' ? s.rescue === 'accept' : s.places[c] === 'home')),
    gone: ELDER_IDS.flatMap((cat): Origin['gone'] => {
      const t = cat !== 'kiji' && s.trials.find((x) => x.cats.includes(cat) && (x.status === 'formal' || x.status === 'foster'))
      return t ? [{ cat, family: t.applicant, lent: t.status === 'foster' }] : []
    }),
  }
}
/** 日替わりの元。第1章の過ごし方から決めるので、同じ記録なら同じになる */
const seedOf = (s: GameState): number => { let n = 7; for (const x of JSON.stringify([s.ledger, s.clues, s.trials, s.interviews, ...(s.seed === undefined ? [] : [s.seed])])) n = (Math.imul(n, 31) + x.charCodeAt(0)) | 0; return dice(n, 0, 0)(1000000007) }
export const newLater = (s: GameState, kin: ApplicantId[]): Later => ({ shelter: newLoop(seedOf(s), originOf(s), s.seed === undefined ? undefined : castFor(seedOf(s))), town: newTown(kin) })

const eased = (l: Later, id: CaseId): boolean => l.town.cases[id].done === 'deep'
/** 第2章の初めの、猫たちの紹介 */
export function springLines(l: Later): string[] {
  const here = ELDER_IDS.filter((c) => l.shelter.cats[c] && !fromBefore(l.shelter, c)), gone = ELDER_IDS.filter((c) => l.shelter.cats[c] && fromBefore(l.shelter, c))
  return [...(here.length ? [STORY.elders.replace('{names}', namesOf(here))] : []), ...(gone.length ? [STORY.gone.replace('{names}', namesOf(gone))] : [])]
}
/** 開店の支度に、町の相談が残したこと */
export const traces = (l: Later): string[] => {
  const kin = l.town.kin.filter((a) => l.town.asked[a])
  return [...CASE_IDS.filter((id) => eased(l, id)).map((id) => TRACE[id]), ...(kin.length ? [TRACE.kin.replace('{names}', kin.map((a) => APPLICANTS[a].name).join('、'))] : [])]
}
export const kinAfter = (t: Town, id: CaseId): string[] => t.kin.flatMap((a) => { const h = t.asked[a]; return h && KIN[a][h].case === id && t.cases[id].done === h ? [KIN[a][h].after] : [] })
export const isCafe = (step: LaterStep): boolean => LATER_STEPS.indexOf(step) >= LATER_STEPS.indexOf('autumn')
/** 施設の一日を遊んでいる場面 */
export const isDays = (step: LaterStep): boolean => step === 'shelter' || step === 'cafe'
export const finaleLines = (l: Later): string[] => [STORY.finale, deepCount(l.town) >= 2 ? TOWN.finaleQuiet : TOWN.finaleBusy, STORY.next]

/** 今の場面で、先へ進めるか */
export const ready = (l: Later, step: LaterStep): boolean => !isDays(step) || (l.shelter.phase === 'end' && (step === 'shelter' ? l.shelter.season === 0 : l.shelter.season >= FINALE))

/** 記録から、次の季節へ続ける */
export const goOn = (l: Later | null): { later: Later; to: LaterScene } | null => (l && canGoOn(l.shelter) ? { later: { ...l, shelter: stepLoop(l.shelter, { type: 'season' }) }, to: { type: 'later', step: 'cafe', index: 0 } } : null)

/** 効かない操作なら null。step が 'end' なら、記録へ */
export function stepLater(l: Later, scene: LaterScene, a: LaterAction): { later: Later; to: LaterScene | 'end' } | null {
  const { step, index } = scene
  const at = (s: LaterStep, i = 0): LaterScene => ({ type: 'later', step: s, index: i })
  switch (a.type) {
    case 'shelter': {
      // 春から夏へは、町の相談を通る
      if (!isDays(step) || (step === 'shelter' && a.do.type === 'season')) return null
      const shelter = stepLoop(l.shelter, a.do)
      return shelter === l.shelter ? null : { later: { ...l, shelter }, to: scene }
    }
    case 'openCase': {
      const i = CASE_IDS.indexOf(a.id)
      return step === 'town' && i >= 0 ? { later: l, to: at('case', i) } : null
    }
    case 'town': case 'kin': {
      const town = step !== 'case' ? null : a.type === 'town' ? moveTown(l.town, CASE_IDS[index], a.move) : askKin(l.town, CASE_IDS[index], a.who)
      return town ? { later: { ...l, town }, to: scene } : null
    }
    case 'next':
      if (!ready(l, step)) return null
      if (step === 'case') return { later: l, to: at('town') }
      if (step === 'town') return { later: l, to: at('townend') }
      if (step === 'autumn') return { later: { ...l, shelter: openCafe(l.shelter, CASE_IDS.filter((id) => eased(l, id))) }, to: at('cafe') }
      // 結びの後の季節は、いつやめても、記録へ
      if (step === 'finale' || (step === 'cafe' && l.shelter.season > FINALE)) return { later: l, to: 'end' }
      return { later: l, to: at(LATER_STEPS[LATER_STEPS.indexOf(step) + 1]) }
    default: return null
  }
}

export const validLater = (l: Later | null | undefined): l is Later => !!l && !!l.town && validTown(l.town) && validLoop(l.shelter)
export const validScene = (x: LaterScene, l?: Later | null): boolean => !!l && LATER_STEPS.includes(x.step) && Number.isInteger(x.index) && x.index >= 0 && x.index < (x.step === 'case' ? CASE_IDS.length : 1)
  // 店を開いてからは夏か秋、それまでは春
  && (l.shelter.season > 0) === (x.step === 'cafe' || x.step === 'finale') && (isDays(x.step) || x.step === 'spring' || l.shelter.phase === 'end')
