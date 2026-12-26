import { FURNITURE_IDS } from '../data/furniture.ts'
import { CATS, GUESTS, SIZES, TOOLS } from './data.ts'
import { seat, type Loop } from './engine.ts'

/** 本編の記録とは別の場所に置く */
const KEY = 'hogineko-loop:v1'
export function parseLoop(raw: string | null): Loop | null {
  try {
    const s = JSON.parse(raw ?? 'null') as Loop | null
    const cell = (x: unknown) => x === null || (Number.isInteger(x) && SIZES[s!.size].cells.includes(x as number))
    const ok = s && s.v === 1 && [s.seed, s.day, s.coins, s.treats, s.arrivals].every(Number.isInteger) && !!SIZES[s.size]
      && Object.entries(s.cats).every(([c, x]) => c in CATS && cell(x)) && Object.entries(s.goods).every(([f, x]) => (FURNITURE_IDS as string[]).includes(f) && cell(x))
      && [s.found, s.homes, s.answered, s.today.guests].every(Array.isArray) && s.today.guests.every((g) => g.id in GUESTS && cell(g.cell))
      && ['morning', 'evening'].includes(s.phase) && (s.phase === 'morning' || Array.isArray(s.result?.steps)) && typeof s.bonds === 'object'
    if (!ok) return null
    // 掃除が入る前の記録も、続きから遊べる
    if (!Number.isInteger(s.clean)) s.clean = (s.day - 1) * 15
    s.tool ??= 0
    delete (s as { fur?: unknown }).fur
    if (s.result && !Number.isInteger(s.result.shine)) Object.assign(s.result, { fur: [], swept: true, shine: 0 })
    if (!TOOLS[s.tool]) return null
    // 望みの決まりが入る前の記録は、その日の朝からやり直す
    if (s.today.guests.some((g) => !g.wish) || (s.result && !Array.isArray(s.result.smiles))) return seat({ ...s, today: { guests: [], moods: {}, arrived: null } })
    return s
  } catch { return null }
}
export const loadLoop = (): Loop | null => { try { return parseLoop(localStorage.getItem(KEY)) } catch { return null } }
export const saveLoop = (s: Loop): boolean => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false } }
