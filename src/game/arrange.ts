import { CARRY, FIXES, GOODS_IDS, MEAL, NOON, ROOMS_OF, SLEEP, SPOT_IDS, type Fix, type GoodsId, type Layout, type Part, type SpotId } from '../data/rooms.ts'
import type { ApplicantId, CatId, TopicId } from '../data/types.ts'

/** 物の置き方で整う心配ごとか */
export const fixOf = (a: ApplicantId, cat: CatId, topic: TopicId): Fix | null => FIXES[a]?.[cat]?.[topic] ?? null
export const isFixed = (f: Fix, l: Layout): boolean => l[f.goods] !== undefined && f.at.includes(l[f.goods]!)
/** その置き方で整った話題 */
export const settledBy = (a: ApplicantId, cat: CatId, l: Layout): TopicId[] =>
  Object.entries(FIXES[a]?.[cat] ?? {}).filter(([, f]) => isFixed(f, l)).map(([t]) => t as TopicId)

export const goodsAt = (l: Layout, spot: SpotId): GoodsId | null => GOODS_IDS.find((g) => l[g] === spot) ?? null
/** 荷物を置く。先に物があれば場所を入れ替え、行き場がなければ片づける。置けなければ null */
export function place(l: Layout, goods: GoodsId, spot: SpotId | null): Layout | null {
  if (!GOODS_IDS.includes(goods) || (spot !== null && !SPOT_IDS.includes(spot)) || (l[goods] ?? null) === spot) return null
  const next: Layout = { ...l }
  const from = next[goods]
  delete next[goods]
  if (spot === null) return next
  const other = goodsAt(next, spot)
  if (other) { if (from) next[other] = from; else delete next[other] }
  next[goods] = spot
  return Object.keys(next).length > CARRY ? null : next
}

export interface Nest { goods: GoodsId; spot: SpotId }
/** 夜に落ち着く所。気に入る物がなければ null */
export function nestOf(a: ApplicantId, cat: CatId, l: Layout): Nest | null {
  const { likes, avoid } = SLEEP[cat]
  const bad = (s: SpotId) => (avoid === 'noise' ? !ROOMS_OF[a].calm.includes(s) : avoid === 'lonely' ? s === 'corner' || s === 'door' : s === 'door')
  const goods = likes.find((g) => l[g] !== undefined && !bad(l[g]!))
  return goods ? { goods, spot: l[goods]! } : null
}

export interface Moment { part: Part; text: string; spot: SpotId | null; goods: GoodsId | null; calm: boolean }
/** 朝、昼、夜の様子。同じ置き方なら、いつも同じ */
export function dayOf(a: ApplicantId, cat: CatId, l: Layout): Moment[] {
  const fixes = Object.values(FIXES[a]?.[cat] ?? {})
  const seen = (part: Part): Moment | null => {
    const f = fixes.find((x) => x.part === part)
    if (!f) return null
    const ok = isFixed(f, l)
    return { part, text: ok ? f.ok : f.no, spot: ok ? l[f.goods]! : f.where, goods: ok ? f.goods : null, calm: ok }
  }
  const dish = l.bowl ?? 'rug'
  const quiet = ROOMS_OF[a].calm.includes(dish)
  const nest = nestOf(a, cat, l)
  return [
    { part: 'morning', text: quiet ? MEAL[cat].calm : MEAL[cat].busy, spot: dish, goods: l.bowl ? 'bowl' : null, calm: quiet || cat !== 'sumi' },
    seen('noon') ?? { part: 'noon', text: NOON[a][cat] ?? '', spot: null, goods: null, calm: true },
    seen('night') ?? { part: 'night', text: nest ? SLEEP[cat].lines[nest.goods]!.replace('{where}', ROOMS_OF[a].spots[nest.spot].name) : SLEEP[cat].none, spot: nest?.spot ?? null, goods: nest?.goods ?? null, calm: nest !== null },
  ]
}
export const validLayout = (l: unknown): l is Layout => !!l && typeof l === 'object'
  && Object.entries(l).every(([g, s]) => GOODS_IDS.includes(g as GoodsId) && SPOT_IDS.includes(s as SpotId))
  && Object.keys(l).length <= CARRY && new Set(Object.values(l)).size === Object.keys(l).length
