import { CELLS, defaultDecor, FURNITURE_IDS } from '../data/furniture.ts'
import { kinOf } from './engine.ts'
import { eldersOf, LATER_STEPS, validLater, validScene, type Later } from './chapters.ts'
import { validLayout } from './arrange.ts'
import { newTown } from './town.ts'
import type { GameState, Scene } from './state.ts'

const KEY = 'hogineko-cafe:v3'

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
    const s = JSON.parse(raw) as GameState
    // 先に来た猫の一覧がない前の記録には、家にいる猫から作って足す
    if (s?.later && !s.later.elders) s.later.elders = eldersOf(s.places, s.rescue)
    // 町の相談を過ぎた前の記録では、相談はなかったことにする
    if (s?.later && s.later.town === undefined) s.later.town = s.scene?.type === 'later' && LATER_STEPS.indexOf(s.scene.step) < LATER_STEPS.indexOf('town') ? newTown(kinOf(s)) : null
    // 家族の手伝いがなかった頃の記録にも、頼める家族を足す
    if (s?.later?.town && !s.later.town.kin) s.later.town = { ...s.later.town, kin: kinOf(s), asked: {} }
    const ok = s && s.version === 3 && Number.isInteger(s.day)
      && (s.later == null || validLater(s.later))
      && (s.scene === null || isScene(s.scene, s.later))
      && [s.ledger, s.queue, s.clues, s.trials].every(Array.isArray)
      && s.queue.every((x) => isScene(x))
      && ['mugi', 'sumi', 'kohaku'].every((c) => PLACES.includes(s.places?.[c as 'mugi']))
      && ['miura', 'saeki', 'mizuno', 'noda', 'kataoka'].every((a) => ['asked', 'pairs'].every((k) => Array.isArray(s.interviews?.[a as 'miura']?.[k as 'asked'])))
    if (!ok || (s.scene?.type === 'arrange' && (!s.trials[s.scene.trial] || !validLayout(s.scene.layout) || ![0, 1, 2].includes(s.scene.part)))) return null
    return { ...s, trials: s.trials.map((t) => ({ ...t, layout: validLayout(t.layout) ? t.layout : null })), decor: decorOf(s), tabby: s.tabby ?? null, later: s.later ?? null }
  } catch {
    return null
  }
}

export function loadGame(): GameState | null {
  try { return parseSave(localStorage.getItem(KEY)) } catch { return null }
}
export function saveGame(s: GameState): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false }
}
export function clearGame(): void {
  try { localStorage.removeItem(KEY) } catch { /* 保存できない環境でも遊べる */ }
}
