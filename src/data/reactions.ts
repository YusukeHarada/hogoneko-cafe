import type { CareAct, CatId } from './types.ts'

export type Mood = 'wary' | 'normal' | 'relaxed' | 'asleep'
export type Gesture = 'still' | 'call' | 'push' | 'shrink' | 'play' | 'rub'
export type Prop = 'room' | 'door' | 'shelf' | 'under' | 'bowl' | 'cord' | 'mugi' | 'blanket'

export const MOOD_LABELS: Record<Mood, string> = { wary: '警戒している', normal: '普段の様子', relaxed: 'くつろいでいる', asleep: '眠っている' }

export interface Reaction { mood: Mood; gesture: Gesture; prop: Prop }
const r = (mood: Mood, gesture: Gesture = 'still', prop: Prop = 'room'): Reaction => ({ mood, gesture, prop })

export const OPENINGS: Record<CatId, Reaction> = { mugi: r('normal'), sumi: r('relaxed', 'still', 'shelf'), kohaku: r('normal', 'play') }

/** 行動への反応。[最初, 2回目] */
export const REACTIONS: Record<CatId, Record<CareAct, [Reaction, Reaction]>> = {
  mugi: {
    wait: [r('normal', 'still', 'door'), r('relaxed')],
    reach: [r('wary', 'push'), r('normal', 'rub')],
    watch: [r('normal', 'call'), r('normal', 'rub')],
  },
  sumi: {
    wait: [r('relaxed'), r('normal')],
    reach: [r('wary', 'shrink', 'under'), r('wary', 'still', 'under')],
    watch: [r('wary', 'shrink', 'bowl'), r('normal')],
  },
  kohaku: {
    wait: [r('normal', 'play', 'cord'), r('relaxed', 'play')],
    reach: [r('relaxed', 'rub'), r('normal', 'play')],
    watch: [r('asleep', 'still', 'mugi'), r('wary', 'push')],
  },
}
