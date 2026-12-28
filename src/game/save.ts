import { CELLS, defaultDecor, FURNITURE_IDS } from '../data/furniture.ts'
import { kinOf } from './engine.ts'
import { fundOf, newLater, validLater, validScene, type Later } from './chapters.ts'
import { validLayout } from './arrange.ts'
import { withTeam } from '../loop/save.ts'
import type { GameState, Scene } from './state.ts'

export const KEY = 'hogineko-cafe:v3'
/** 分けて残せる記録の数。一つ目は、分けられる前からの場所 */
export const SLOTS = [1, 2, 3, 4, 5] as const
export type Slot = (typeof SLOTS)[number]
export const keyOf = (n: Slot): string => (n === 1 ? KEY : `${KEY}:${n}`)
/** 読めなかった記録の控え */
const keptOf = (n: Slot): string => `${keyOf(n)}:kept`
/** いちばん新しく遊んだ記録と、それぞれを最後に残した時 */
const NOTE = `${KEY}:slots`

const SCENES: Record<Scene['type'], true> = {
  intro: true, cat: true, interview: true, sendoff: true, arrange: true, report: true, formal: true, return: true, deadline: true,
  retest: true, neighbor: true, surgery: true, rescue: true, tabby: true, preview: true, payment: true, self: true, notice: true,
  letters: true, ending: true, album: true, later: true,
}
const PLACES = ['home', 'trial', 'formal', 'foster', 'self']
const isScene = (x: Scene | null | undefined, later?: Later | null): boolean => !!x && Object.hasOwn(SCENES, x.type) && (x.type !== 'later' || validScene(x, later))

/** 置き場所のない前の記録や、重なった置き場所は、初めの並びに戻す */
function decorOf(s: GameState): GameState['decor'] {
  const cells = FURNITURE_IDS.map((f) => s.decor?.[f])
  const ok = cells.every((c) => Number.isInteger(c) && c >= 0 && c < CELLS) && new Set(cells).size === cells.length
  return ok ? s.decor : defaultDecor()
}

/** 壊れたデータは null にして、最初から始められるようにする */
export function parseSave(raw: string | null): GameState | null {
  if (!raw) return null
  try {
    const was = JSON.parse(raw) as GameState
    // 施設の一日ができる前の第2章・第3章の記録は、第1章の結果を残して、第2章の初めから
    const old = !!was?.later && !was.later.shelter
    const s: GameState = !old ? (was?.later ? { ...was, later: { ...was.later, shelter: withTeam(was.later.shelter) } } : was) : was.scene?.type === 'later' ? { ...was, later: newLater(was, kinOf(was)), scene: { type: 'later', step: 'spring', index: 0 } } : { ...was, later: null }
    const ok = s && s.version === 3 && Number.isInteger(s.day) && (s.seed === undefined || Number.isInteger(s.seed))
      && (s.later == null || validLater(s.later))
      && (s.scene === null || isScene(s.scene, s.later))
      && [s.ledger, s.queue, s.clues, s.trials].every(Array.isArray)
      && s.queue.every((x) => isScene(x))
      && ['mugi', 'sumi', 'kohaku'].every((c) => PLACES.includes(s.places?.[c as 'mugi']))
      && ['miura', 'saeki', 'mizuno', 'noda', 'kataoka'].every((a) => ['asked', 'pairs'].every((k) => Array.isArray(s.interviews?.[a as 'miura']?.[k as 'asked'])))
    if (!ok || (s.scene?.type === 'arrange' && (!s.trials[s.scene.trial] || !validLayout(s.scene.layout) || ![0, 1, 2].includes(s.scene.part)))) return null
    // 引き継ぎができる前に、第2章の扉で休んだ記録。まだ何も始めていないので、第1章の残りを渡す
    if (s.later && s.scene?.type === 'later' && s.scene.step === 'spring' && s.later.shelter.coins < fundOf(s)) s.later = { ...s.later, shelter: { ...s.later.shelter, coins: fundOf(s) } }
    return { ...s, trials: s.trials.map((t) => ({ ...t, layout: validLayout(t.layout) ? t.layout : null })), decor: decorOf(s), tabby: s.tabby ?? null, later: s.later ?? null }
  } catch {
    return null
  }
}

/** 施設の記録だけが読めない時は、第1章の結果を残して、第2章の初めから続ける */
export function salvage(raw: string | null): GameState | null {
  if (!raw) return null
  try {
    const was = JSON.parse(raw) as GameState
    return was?.later ? parseSave(JSON.stringify({ ...was, later: { town: was.later.town } })) : null
  } catch { return null }
}
/** 記録を読む。読めない時は、控えを残す。trouble は、画面で知らせること */
export function readGame(n: Slot = 1): { game: GameState | null; trouble: 'part' | 'all' | null } {
  try {
    const raw = localStorage.getItem(keyOf(n)), game = parseSave(raw)
    if (game || !raw) return { game, trouble: null }
    // 控えを書けない時も、読める所は続ける
    try { localStorage.setItem(keptOf(n), raw) } catch { /* 元の記録は、まだ残っている */ }
    const part = salvage(raw)
    return { game: part, trouble: part ? 'part' : 'all' }
  } catch { return { game: null, trouble: null } }
}

/** last が 0 の時は、表紙に続きを出さない。開くと画面が壊れる記録から、離れるため */
interface Notes { last: Slot | 0 | null; at: Partial<Record<Slot, number>> }
function notes(): Notes {
  try {
    const x = JSON.parse(localStorage.getItem(NOTE) ?? 'null') as Notes | null
    return { last: x?.last === 0 ? 0 : SLOTS.find((n) => n === x?.last) ?? null, at: Object.fromEntries(SLOTS.flatMap((n) => (Number.isFinite(x?.at?.[n]) ? [[n, x!.at[n]]] : []))) }
  } catch { return { last: null, at: {} } }
}
/** 覚え書きは、なくても遊べる */
const note = (x: Partial<Notes>): void => { try { localStorage.setItem(NOTE, JSON.stringify({ ...notes(), ...x })) } catch { /* 日付が出ないだけ */ } }
const holds = (n: Slot): boolean => { try { return localStorage.getItem(keyOf(n)) !== null } catch { return false } }

export interface Kept { slot: Slot; at: number | null; game: GameState | null; trouble: 'part' | 'all' | null }
/** 残っている記録。読めない物も、消さずに並べる */
export const listGames = (): Kept[] => { const { at } = notes(); return SLOTS.filter(holds).map((slot) => ({ slot, at: at[slot] ?? null, ...readGame(slot) })) }
/** 続きから遊ぶ記録。覚え書きがなければ、残っている初めの一つ */
export const lastSlot = (): Slot | null => { const { last } = notes(); return last === 0 ? null : last && holds(last) ? last : SLOTS.find(holds) ?? null }
export const leaveGame = (): void => note({ last: 0 })
export const freeSlot = (): Slot | null => SLOTS.find((n) => !holds(n)) ?? null

export function saveGame(s: GameState, n: Slot = 1): boolean {
  try { localStorage.setItem(keyOf(n), JSON.stringify(s)) } catch { return false }
  note({ last: n, at: { ...notes().at, [n]: Date.now() } })
  return true
}
/** 空いている場所へ写す。写した先を返す。残せなければ null */
export function copyGame(from: Slot): Slot | null {
  const to = freeSlot()
  try {
    const raw = localStorage.getItem(keyOf(from))
    if (!raw || !to) return null
    localStorage.setItem(keyOf(to), raw)
  } catch { return null }
  const { at } = notes()
  note({ at: { ...at, [to]: at[from] } })
  return to
}
export function clearGame(n: Slot = 1): void {
  try { localStorage.removeItem(keyOf(n)) } catch { /* 保存できない環境でも遊べる */ }
  const { at } = notes()
  note({ at: { ...at, [n]: undefined } })
}
