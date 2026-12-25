import type { CareAct, CatId } from './types.ts'

export type Mood = 'wary' | 'normal' | 'relaxed' | 'asleep'
export type Gesture = 'still' | 'call' | 'push' | 'dash' | 'sneak' | 'shrink' | 'play' | 'pounce' | 'wiggle' | 'rub' | 'pace' | 'arrive' | 'leave' | 'snuggle'
export type Prop = 'room' | 'door' | 'shelf' | 'under' | 'bowl' | 'cord' | 'mugi' | 'blanket'

export const MOOD_LABELS: Record<Mood, string> = { wary: '警戒している', normal: '普段の様子', relaxed: 'くつろいでいる', asleep: '眠っている' }

export interface Reaction { mood: Mood; gesture: Gesture; prop: Prop }
const r = (mood: Mood, gesture: Gesture = 'still', prop: Prop = 'room'): Reaction => ({ mood, gesture, prop })

/** 癖が見つかった時の姿 */
export const HABIT_REACTIONS: Record<CatId, Record<CareAct, Reaction>> = {
  mugi: { wait: r('normal', 'still', 'door'), reach: r('wary', 'push'), watch: r('normal', 'pace') },
  sumi: { wait: r('relaxed', 'sneak'), reach: r('wary', 'dash', 'under'), watch: r('wary', 'shrink', 'bowl') },
  kohaku: { wait: r('normal', 'pounce', 'cord'), reach: r('relaxed', 'rub'), watch: r('asleep', 'snuggle', 'mugi') },
}

/** 癖を全部知った後に過ごす時の姿 */
export const FAMILIAR: Record<CatId, Reaction> = { mugi: r('relaxed'), sumi: r('relaxed', 'still', 'shelf'), kohaku: r('normal', 'play') }
export const FAMILIAR_REACTIONS: Record<CatId, Record<CareAct, Reaction>> = {
  mugi: { wait: r('relaxed'), reach: r('normal', 'rub'), watch: r('normal', 'arrive') },
  sumi: { wait: r('relaxed', 'sneak'), reach: r('wary', 'still', 'under'), watch: r('normal') },
  kohaku: { wait: r('relaxed', 'play'), reach: r('normal', 'pounce', 'cord'), watch: r('wary', 'push') },
}
