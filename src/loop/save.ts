import { CAT_IDS, FAMILIES, SEASONS, SHOP_IDS } from './data.ts'
import type { Letter, Loop } from './engine.ts'

/** 決まりが変わったので、前の試作（v1）とは別の場所に置く。前の記録は消さない */
const KEY = 'hogineko-loop:v2'
const PLACES = ['wait', 'foster', 'cell', 'hall', 'trial', 'home', 'back'], PHASES = ['day', 'evening', 'end'], KINDS = ['stay', 'fetch', 'vet', 'meet', 'cafe', 'fair']
export function parseLoop(raw: string | null): Loop | null {
  try {
    const was = JSON.parse(raw ?? 'null') as Loop | null
    // 季節ができる前の記録は、春の続きから
    const s = was && was.goods ? { ...was, season: was.season ?? 0, starts: was.starts ?? [1], over: was.over ?? null, overs: was.overs ?? 0, goods: { ...was.goods, board: was.goods.board ?? 0, fund: was.goods.fund ?? 0 } } : null
    const int = (...x: unknown[]) => x.every(Number.isInteger)
    const letter = (l: Letter) => l.family in FAMILIES && CAT_IDS.includes(l.cat) && int(l.day)
    const ok = s && s.v === 2 && int(s.seed, s.day, s.coins, s.used, s.calls, s.called, s.fairs, s.season, s.overs) && s.season >= 0 && s.season < SEASONS.length && s.starts.length === s.season + 1 && int(...s.starts) && (s.over === null || (CAT_IDS.includes(s.over.cat) && !!s.cats[s.over.cat]?.family && int(s.over.until))) && PHASES.includes(s.phase) && (s.scene === null || KINDS.includes(s.scene.k))
      && Object.entries(s.cats).every(([c, l]) => (CAT_IDS as string[]).includes(c) && PLACES.includes(l.at) && int(l.since, l.came, l.stage, l.grew, l.rest, l.spot) && l.stage >= 0 && l.stage <= 3 && Array.isArray(l.tried) && (!['trial', 'home'].includes(l.at) || l.family! in FAMILIES))
      && !!s.cats.mugi && !!s.cats.sumi && [s.letters, s.later].every((x) => x.every(letter)) && s.guests.every((f) => f in FAMILIES)
      && SHOP_IDS.every((g) => int(s.goods[g])) && Array.isArray(s.notes) && Array.isArray(s.mail)
    return ok ? s : null
  } catch { return null }
}
export const loadLoop = (): Loop | null => { try { return parseLoop(localStorage.getItem(KEY)) } catch { return null } }
export const saveLoop = (s: Loop): boolean => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false } }
