import { CELLS, defaultDecor, FURNITURE_IDS } from '../data/furniture.ts'
import { kinOf } from './engine.ts'
import { fundOf, newLater, validLater, validScene, type Later } from './chapters.ts'
import { validLayout } from './arrange.ts'
import { withTeam } from '../loop/save.ts'
import type { GameState, Scene } from './state.ts'

export const KEY = 'hogineko-cafe:v3'
/** 読めなかった記録の控え */
const KEPT = `${KEY}:kept`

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
    const ok = s && s.version === 3 && Number.isInteger(s.day)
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
export function readGame(): { game: GameState | null; trouble: 'part' | 'all' | null } {
  try {
    const raw = localStorage.getItem(KEY), game = parseSave(raw)
    if (game || !raw) return { game, trouble: null }
    keepAside()
    const part = salvage(raw)
    return { game: part, trouble: part ? 'part' : 'all' }
  } catch { return { game: null, trouble: null } }
}
export const loadGame = (): GameState | null => readGame().game
/** 今の記録の控えを、別の場所に残す */
export function keepAside(): void {
  try { const raw = localStorage.getItem(KEY); if (raw) localStorage.setItem(KEPT, raw) } catch { /* 控えがなくても遊べる */ }
}
export function saveGame(s: GameState): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false }
}
export function clearGame(): void {
  try { localStorage.removeItem(KEY) } catch { /* 保存できない環境でも遊べる */ }
}
