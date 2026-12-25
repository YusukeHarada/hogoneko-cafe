import type { GameState, Scene } from './state.ts'

const KEY = 'hogineko-cafe:v3'

const SCENES: Record<Scene['type'], true> = {
  intro: true, cat: true, interview: true, sendoff: true, report: true, formal: true, return: true, deadline: true,
  retest: true, neighbor: true, surgery: true, rescue: true, payment: true, self: true, notice: true,
  letters: true, ending: true, album: true,
}
const PLACES = ['home', 'trial', 'formal', 'foster', 'self']
const isScene = (x: Scene | null | undefined): boolean => !!x && Object.hasOwn(SCENES, x.type)

/** 壊れたデータは null にして、最初から始められるようにする */
export function parseSave(raw: string | null): GameState | null {
  if (!raw) return null
  try {
    const s = JSON.parse(raw) as GameState
    const ok = s && s.version === 3 && Number.isInteger(s.day)
      && (s.scene === null || isScene(s.scene))
      && [s.ledger, s.queue, s.clues, s.trials].every(Array.isArray)
      && s.queue.every(isScene)
      && ['mugi', 'sumi', 'kohaku'].every((c) => PLACES.includes(s.places?.[c as 'mugi']))
      && ['miura', 'saeki', 'mizuno', 'noda', 'kataoka'].every((a) => ['asked', 'pairs'].every((k) => Array.isArray(s.interviews?.[a as 'miura']?.[k as 'asked'])))
    return ok ? s : null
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
