import { CAT_IDS, FAMILIES, SHOP_IDS } from './data.ts'
import type { Letter, Loop } from './engine.ts'

/** 決まりが変わったので、前の試作（v1）とは別の場所に置く。前の記録は消さない */
const KEY = 'hogineko-loop:v2'
const PLACES = ['wait', 'foster', 'cell', 'hall', 'trial', 'home', 'back'], PHASES = ['day', 'evening', 'end'], KINDS = ['stay', 'fetch', 'vet', 'meet', 'cafe', 'fair']
export function parseLoop(raw: string | null): Loop | null {
  try {
    const s = JSON.parse(raw ?? 'null') as Loop | null
    const int = (...x: unknown[]) => x.every(Number.isInteger)
    const letter = (l: Letter) => l.family in FAMILIES && CAT_IDS.includes(l.cat) && int(l.day)
    const ok = s && s.v === 2 && int(s.seed, s.day, s.coins, s.used, s.calls, s.called, s.fairs) && PHASES.includes(s.phase) && (s.scene === null || KINDS.includes(s.scene.k))
      && Object.entries(s.cats).every(([c, l]) => (CAT_IDS as string[]).includes(c) && PLACES.includes(l.at) && int(l.since, l.came, l.stage, l.grew, l.rest, l.spot) && l.stage >= 0 && l.stage <= 3 && Array.isArray(l.tried) && (!['trial', 'home'].includes(l.at) || l.family! in FAMILIES))
      && !!s.cats.mugi && !!s.cats.sumi && [s.letters, s.later].every((x) => x.every(letter)) && s.guests.every((f) => f in FAMILIES)
      && SHOP_IDS.every((g) => int(s.goods[g])) && Array.isArray(s.notes) && Array.isArray(s.mail)
    return ok ? s : null
  } catch { return null }
}
export const loadLoop = (): Loop | null => { try { return parseLoop(localStorage.getItem(KEY)) } catch { return null } }
export const saveLoop = (s: Loop): boolean => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false } }
