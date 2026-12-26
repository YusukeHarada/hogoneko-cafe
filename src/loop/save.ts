import { FURNITURE_IDS } from '../data/furniture.ts'
import { CAT_IDS, CATS, GUESTS, SIZES, START_CATS, TOOLS } from './data.ts'
import { COLS, FLOOR, morning, type Loop } from './engine.ts'

/** 本編の記録とは別の場所に置く */
const KEY = 'hogineko-loop:v1'
export function parseLoop(raw: string | null): Loop | null {
  try {
    const s = JSON.parse(raw ?? 'null') as Loop | null
    const cell = (x: unknown) => x === null || (Number.isInteger(x) && (x as number) >= 0 && (x as number) < COLS * 4)
    const ok = s && s.v === 1 && [s.seed, s.day, s.coins, s.arrivals].every(Number.isInteger) && !!SIZES[s.size]
      && Object.entries(s.cats).every(([c, x]) => c in CATS && (typeof x === 'boolean' || x === null || Number.isInteger(x))) && Object.entries(s.goods).every(([f, x]) => (FURNITURE_IDS as string[]).includes(f) && cell(x))
      && [s.found, s.homes, s.answered, s.today.guests].every(Array.isArray) && s.today.guests.every((g) => g.id in GUESTS && cell(g.cell))
      && ['morning', 'evening'].includes(s.phase) && (s.phase === 'morning' || Array.isArray(s.result?.steps)) && typeof s.bonds === 'object'
    if (!ok) return null
    // 掃除が入る前の記録も、続きから遊べる
    if (!Number.isInteger(s.clean)) s.clean = (s.day - 1) * 15
    s.tool ??= 0
    delete (s as { fur?: unknown }).fur
    if (s.result && !Number.isInteger(s.result.shine)) Object.assign(s.result, { fur: [], swept: true, shine: 0 })
    if (!TOOLS[s.tool]) return null
    // 休む日の決まりが入る前の記録は、その日の朝からやり直す
    if (!s.rest || !Array.isArray(s.trials)) {
      const { treats = 0, treated: _t, last = [], ...old } = s as Loop & { treats?: number; treated?: unknown; last?: string[] }
      const gone = s.homes.map((h) => h.cat)
      const mine = CAT_IDS.filter((c) => s.cats[c] !== undefined || (START_CATS.includes(c) && !gone.includes(c)))
      // 持っていたおやつは、買った時の枚数に戻す
      return morning({ ...old, coins: s.coins + treats * 8, cats: Object.fromEntries(mine.map((c) => [c, last.includes(c)])), rest: {}, night: null, trials: [], early: null, plan: [], phase: 'morning',
        arrivals: [...mine, ...gone].filter((c) => !START_CATS.includes(c)).length }, s.day)
    }
    // 前室ができた所にあった家具は、しまう
    for (const f of Object.keys(s.goods) as (keyof typeof s.goods)[]) if (s.goods[f] != null && !FLOOR.includes(s.goods[f]!)) s.goods[f] = null
    return s
  } catch { return null }
}
export const loadLoop = (): Loop | null => { try { return parseLoop(localStorage.getItem(KEY)) } catch { return null } }
export const saveLoop = (s: Loop): boolean => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false } }
