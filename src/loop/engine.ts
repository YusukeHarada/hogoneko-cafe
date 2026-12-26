import { FURNITURE_IDS, type FurnitureId } from '../data/furniture.ts'
import { TALKS } from '../data/chapters.ts'
import { ARRIVALS, BOND, CAT_IDS, CATS, CLEAN, COINS, GOODS, GUEST_IDS, GUESTS, PAIRS, SIZES, SPECIAL, START_CATS, START_GOODS, STATE_IDS, STATES, TOOLS, TREAT, TURNS, type Cat, type GuestId, type Place, type State } from './data.ts'

/** 客の望み。様子・いる場所・二匹・会いたい猫。any は、猫がいればうれしい */
export type Wish = { k: 'state'; state: State } | { k: 'place'; good: FurnitureId } | { k: 'two' } | { k: 'cat'; cat: Cat } | { k: 'any' }
export interface Seat { id: GuestId; cell: number; wish: Wish }
export interface Today { guests: Seat[]; moods: Partial<Record<Cat, State>>; arrived: Cat | null }
export type Step =
  | { kind: 'open' | 'smile' | 'idle'; guest: GuestId; cell: number }
  | { kind: 'cat'; cat: Cat; cell: number; text: string; ids: string[] }
export interface Result { steps: Step[]; smiles: GuestId[]; fresh: string[]; photos: string[]; earned: number; rests: Cat[]; fur: Tuft[]; swept: boolean; shine: number }
/** 猫がいた所に落ちた、抜け毛 */
export interface Tuft { cat: Cat; cell: number; n: number }
export type Offer = FurnitureId | 'room' | 'treat' | 'tool'
export interface Ask { guest: GuestId; cat: Cat; go: boolean }
export interface Loop {
  v: 1
  seed: number
  day: number
  coins: number
  /** 店の猫。値は出ているマス。奥で休んでいれば null */
  cats: Partial<Record<Cat, number | null>>
  /** 持っている物。しまってあれば null */
  goods: Partial<Record<FurnitureId, number | null>>
  size: number
  treats: number
  treated: Cat | null
  found: string[]
  bonds: Record<string, number>
  homes: { cat: Cat; guest: GuestId; day: number }[]
  /** 返事をした申し出 */
  answered: string[]
  arrivals: number
  phase: 'morning' | 'evening'
  today: Today
  result: Result | null
  bought: Offer | null
  /** 掃除を重ねて上がる、きれいな店としての評判 */
  clean: number
  tool: number
}
export type Action =
  | { type: 'put'; what: Cat | FurnitureId; cell: number | null }
  | { type: 'treat'; cat: Cat }
  | { type: 'open' }
  | { type: 'sweep' }
  | { type: 'answer'; yes: boolean }
  | { type: 'buy'; offer: Offer }
  | { type: 'next' }

/** 日替わりだけに使う数列。置いた後の結果には使わない */
export function dice(seed: number, day: number, salt: number): (n: number) => number {
  let a = (Math.imul(seed ^ 0x9e3779b9, 2654435761) ^ Math.imul(day + 1, 40503) ^ Math.imul(salt + 1, 7919)) >>> 0
  return (n) => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % n }
}
const shuffle = <T,>(list: T[], roll: (n: number) => number): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = roll(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }

export const isCat = (x: string): x is Cat => x in CATS
export const catsOf = (s: Loop): Cat[] => CAT_IDS.filter((c) => s.cats[c] !== undefined)
export const goodsOf = (s: Loop): FurnitureId[] => FURNITURE_IDS.filter((f) => s.goods[f] !== undefined)
export const catAt = (s: Loop, cell: number): Cat | null => catsOf(s).find((c) => s.cats[c] === cell) ?? null
export const goodAt = (s: Loop, cell: number): FurnitureId | null => goodsOf(s).find((f) => s.goods[f] === cell) ?? null
export const guestAt = (s: Loop, cell: number): Seat | null => s.today.guests.find((g) => g.cell === cell) ?? null
export const cellsOf = (s: Loop): number[] => SIZES[s.size].cells
const out = (s: Loop) => catsOf(s).filter((c) => s.cats[c] !== null)
const laid = (s: Loop) => goodsOf(s).filter((f) => s.goods[f] !== null)
export const outCount = (s: Loop) => out(s).length
export const laidCount = (s: Loop) => laid(s).length
/** まわりのマスとの距離。斜めも隣 */
export const far = (a: number, b: number): number => Math.max(Math.abs((a % 6) - (b % 6)), Math.abs(Math.floor(a / 6) - Math.floor(b / 6)))

/** 猫の様子。いる場所の家具、今日の気分、いつもの順に決まる */
export const stateOf = (s: Loop, c: Cat): State => {
  const at = s.cats[c], g = at == null ? null : goodAt(s, at)
  return g ? TURNS[g] : s.today.moods[c] ?? CATS[c].usual
}
/** ほかの猫が隣にいて、休んでいるか */
export const shy = (s: Loop, c: Cat): boolean => !!CATS[c].alone && s.cats[c] != null && out(s).some((o) => o !== c && far(s.cats[o]!, s.cats[c]!) <= 1)
/** 客の隣で、起きている猫 */
export const near = (s: Loop, cell: number): Cat[] => out(s).filter((c) => far(s.cats[c]!, cell) <= 1 && !shy(s, c))
/** その客の望みに合う、隣の猫。空なら、まだ合っていない */
export function suits(s: Loop, g: Seat): Cat[] {
  const by = near(s, g.cell), w = g.wish
  if (w.k === 'two') return by.length > 1 ? by : []
  return by.filter((c) => s.treated === c || w.k === 'any' || (w.k === 'state' ? stateOf(s, c) === w.state : w.k === 'cat' ? c === w.cat : goodAt(s, s.cats[c]!) === w.good))
}
export const happy = (s: Loop, g: Seat): boolean => suits(s, g).length > 0

const placeId = (cat: Cat, place: Place) => `${cat}:${place}`
export interface Entry { id: string; cat: Cat; hint: string; text: string }
const about = (id: string, cat: Cat) => id.split(/[:>]/).includes(cat)
/** しぐさの図鑑 */
export const BOOK: Entry[] = CAT_IDS.flatMap((cat): Entry[] => [
  ...Object.entries(CATS[cat].acts).map(([p, text]) => ({ id: placeId(cat, p as Place), cat, hint: p === 'floor' ? '床の上で' : GOODS[p as FurnitureId].hint, text })),
  { id: `${cat}:rest`, cat, hint: '店に出て、休む日に', text: CATS[cat].rest },
  ...PAIRS.filter((p) => p.to === cat).map((p) => ({ id: `${p.from}>${p.to}`, cat, hint: `${CATS[p.from].name}の隣で`, text: p.text })),
])
export const entry = (id: string): Entry => BOOK.find((b) => b.id === id)!

/** 店を開ける。客が順に来て、隣の猫がしぐさを見せる */
export function runDay(s: Loop): Result {
  const steps: Step[] = [], smiles: GuestId[] = []
  const acted = new Set<Cat>()
  for (const g of s.today.guests) {
    steps.push({ kind: 'open', guest: g.id, cell: g.cell })
    const fit = suits(s, g)
    // 望みに合う猫が先。ほかの猫は、まだ動いていなければ
    for (const c of [...fit, ...near(s, g.cell).filter((c) => !fit.includes(c) && !acted.has(c))].slice(0, 3)) {
      const cell = s.cats[c]!, place: Place = goodAt(s, cell) ?? 'floor', own = CATS[c].acts[place]
      if (acted.has(c) && fit[0] !== c) continue
      acted.add(c)
      steps.push({ kind: 'cat', cat: c, cell, text: own ?? `${place === 'floor' ? '' : GOODS[place].hint + '、'}${STATES[stateOf(s, c)].does}`, ids: own ? [placeId(c, place)] : [] })
    }
    if (fit.length) smiles.push(g.id)
    steps.push({ kind: fit.length ? 'smile' : 'idle', guest: g.id, cell: g.cell })
  }
  for (const p of PAIRS) {
    const a = s.cats[p.from], b = s.cats[p.to]
    if (a == null || b == null || far(a, b) > 1) continue
    acted.add(p.from).add(p.to)
    steps.push({ kind: 'cat', cat: p.to, cell: b, text: p.text, ids: [`${p.from}>${p.to}`] })
  }
  const rests = out(s).filter((c) => !acted.has(c))
  // 家族になった客が来ると、まだ見ていない様子を一枚、写真で見せてくれる
  const photos = s.homes.filter((h) => s.today.guests.some((g) => g.id === h.guest)).flatMap((h) => BOOK.find((b) => about(b.id, h.cat) && !s.found.includes(b.id))?.id ?? [])
  const seen = [...new Set([...photos, ...steps.flatMap((x) => (x.kind === 'cat' ? x.ids : [])), ...rests.map((c) => `${c}:rest`)])]
  const fresh = seen.filter((id) => !s.found.includes(id))
  // よく動いた猫のまわりほど、少し多く毛が落ちる
  const fur = out(s).map((cat): Tuft => ({ cat, cell: s.cats[cat]!, n: 3 + Math.min(3, steps.filter((x) => x.kind === 'cat' && x.cat === cat).length) }))
  const all = smiles.length === s.today.guests.length ? COINS.all : 0
  return { steps, smiles, fur, swept: false, shine: 0, fresh, photos, rests, earned: smiles.length * COINS.smile + all + fresh.length * COINS.found }
}

/** その日に来る客の顔ぶれ。前の晩の予告にも使う */
export function visitors(s: Loop, day: number): GuestId[] {
  if (day === 1) return ['mori']
  const count = Math.min(SIZES[s.size].guests, day === 2 ? 2 : 4)
  // 縁のある客は、来やすい
  const roll = dice(s.seed, day, 1)
  const list = shuffle(GUEST_IDS, roll)
  const regular = list.filter((g) => Object.keys(s.bonds).some((k) => k.startsWith(`${g}:`) && s.bonds[k] < BOND) && !s.homes.some((h) => h.guest === g)).slice(0, 1)
  return [...regular, ...list.filter((g) => !regular.includes(g))].slice(0, count)
}
/** その日に来る新しい猫 */
export function arrival(s: Loop, day: number): Cat | null {
  const due = ARRIVALS[s.arrivals]
  // 送り出した次の朝は、早めに来る
  if (due === undefined || (day < due && !s.homes.some((h) => h.day === day - 1))) return null
  const pool = shuffle(CAT_IDS.filter((c) => !START_CATS.includes(c)), dice(s.seed, 0, 2))
  return pool[s.arrivals] ?? null
}
/** その日の望み。必ず、今の店でかなえられるものにする */
function wishOf(s: Loop, id: GuestId, day: number, i: number): Wish {
  if (s.homes.some((h) => h.guest === id)) return { k: 'any' }
  const roll = dice(s.seed, day, 20 + i)
  if (day >= SPECIAL && roll(10) < 4) {
    const kind = roll(3)
    if (kind === 0) return { k: 'two' }
    if (kind === 1) return { k: 'place', good: START_GOODS[roll(START_GOODS.length)] }
    const cats = catsOf(s)
    return { k: 'cat', cat: cats[roll(cats.length)] }
  }
  const state = day === 1 || roll(10) < 6 ? GUESTS[id].likes : STATE_IDS[roll(4)]
  const able = catsOf(s).some((c) => (s.today.moods[c] ?? CATS[c].usual) === state) || goodsOf(s).some((f) => TURNS[f] === state)
  return { k: 'state', state: able ? state : 'calm' }
}
/** 今日の気分と、客の席と望み */
export function seat(s: Loop): Loop {
  const { day } = s
  const roll = dice(s.seed, day, 4)
  const moods = Object.fromEntries(catsOf(s).flatMap((c) => { const r = roll(10), m = STATE_IDS[roll(4)]; return day === 1 || c === s.today.arrived || r < 6 ? [] : [[c, m]] })) as Today['moods']
  const base = { ...s, today: { ...s.today, moods, guests: [] } }
  // 客は奥の列から、間をあけて座る。詰めて座ると、吹き出しと猫が隠れる
  let free = shuffle(cellsOf(s).filter((c) => !goodAt(s, c)), dice(s.seed, day, 3)).sort((a, b) => Number(a > 5) - Number(b > 5))
  const guests: Seat[] = []
  for (const id of visitors(s, day)) {
    const cell = day === 1 ? 2 : free.find((c) => guests.every((g) => far(g.cell, c) > 1)) ?? free.find((c) => guests.every((g) => g.cell % 6 !== c % 6)) ?? free[0]
    if (cell === undefined) break
    free = free.filter((c) => c !== cell)
    guests.push({ id, cell, wish: wishOf(base, id, day, guests.length) })
  }
  // 客の席と重なった猫は、奥へ下がる
  const cats = Object.fromEntries(Object.entries(s.cats).map(([c, at]) => [c, guests.some((g) => g.cell === at) ? null : at]))
  return { ...base, cats, phase: 'morning', result: null, bought: null, treated: null, today: { ...base.today, guests } }
}
function morning(s: Loop, day: number): Loop {
  const arrived = arrival(s, day)
  return seat({ ...s, day, cats: arrived ? { ...s.cats, [arrived]: null } : s.cats, arrivals: s.arrivals + (arrived ? 1 : 0), today: { guests: [], moods: {}, arrived } })
}
export function newLoop(seed: number): Loop {
  const goods = { box: 1, cushion: 9, tower: 3 } satisfies Partial<Record<FurnitureId, number>>
  if (Object.keys(goods).length !== START_GOODS.length) throw new Error('goods')
  return morning({ v: 1, seed, day: 0, coins: COINS.start, cats: Object.fromEntries(START_CATS.map((c) => [c, null])), goods, size: 0, treats: 0, treated: null, found: [], bonds: {}, homes: [], answered: [], arrivals: 0,
    phase: 'morning', today: { guests: [], moods: {}, arrived: null }, result: null, bought: null, clean: 0, tool: 0 }, 1)
}

/** 今日の掃除で上がる評判 */
export const shineOf = (s: Loop): number => TOOLS[s.tool].shine + (s.result?.fur ?? []).reduce((a, t) => a + t.n, 0)
/** 評判が、いくつめの段か */
export const rankOf = (clean: number): number => CLEAN.filter((b) => b.at <= clean).length
function sweep(s: Loop): Loop {
  if (!s.result || s.result.swept) return s
  const clean = s.clean + shineOf(s)
  return { ...s, clean, result: { ...s.result, swept: true, shine: shineOf(s) }, coins: s.coins + CLEAN.slice(rankOf(s.clean), rankOf(clean)).reduce((a, b) => a + b.gift, 0) }
}

/** もう少しで縁が深まる、客と猫 */
export const closeOf = (s: Loop): { guest: GuestId; cat: Cat }[] => Object.entries(s.bonds).filter(([k, n]) => n === BOND - 1 && !s.answered.includes(k)).map(([k]) => { const [guest, cat] = k.split(':'); return { guest: guest as GuestId, cat: cat as Cat } }).filter((x) => s.cats[x.cat] !== undefined && !s.homes.some((h) => h.guest === x.guest))
/** 縁が深まった客の申し出。一晩にひとつ */
export function askOf(s: Loop): Ask | null {
  if (s.phase !== 'evening') return null
  for (const [k, n] of Object.entries(s.bonds)) {
    if (n < BOND || s.answered.includes(k)) continue
    const [guest, cat] = k.split(':') as [GuestId, Cat]
    if (s.cats[cat] === undefined || s.homes.some((h) => h.guest === guest) || !(guest in TALKS)) continue
    const go = !!talkOf(guest, cat).go
    // 店が寂しくならないうちは、送り出せる
    if (!go || catsOf(s).length > 3) return { guest, cat, go }
  }
  return null
}
export const talkOf = (guest: GuestId, cat: Cat) => TALKS[guest as keyof typeof TALKS][cat]

export const priceOf = (s: Loop, o: Offer): number => (o === 'treat' ? TREAT.price : o === 'tool' ? TOOLS[s.tool + (s.bought === 'tool' ? 0 : 1)].price : o === 'room' ? SIZES[s.size + 1].price : GOODS[o].price)
/** 今夜、店に並ぶ品。四つまで */
export function offers(s: Loop): Offer[] {
  const left = shuffle(FURNITURE_IDS.filter((f) => s.goods[f] === undefined || s.bought === f), dice(s.seed, s.day, 6))
  const room = s.size + 1 < SIZES.length || s.bought === 'room'
  const tool = s.tool + 1 < TOOLS.length || s.bought === 'tool'
  return [...(tool ? ['tool' as const] : []), ...left.slice(0, 3 - Number(room) - Number(tool)), ...(room ? ['room' as const] : []), 'treat' as const]
}
export const canBuy = (s: Loop, o: Offer): boolean => s.phase === 'evening' && s.bought === null && offers(s).includes(o) && s.coins >= priceOf(s, o)

/** 置けるなら、置いた後の様子。置けなければ null */
export function put(s: Loop, what: Cat | FurnitureId, cell: number | null): Loop | null {
  if (s.phase !== 'morning') return null
  if (cell !== null && (!cellsOf(s).includes(cell) || guestAt(s, cell))) return null
  const key = isCat(what) ? 'cats' : 'goods'
  const now = (s[key] as Record<string, number | null>)[what]
  if (now === undefined || now === cell) return null
  // 先に同じ種類のものがいれば、入れ替わる
  const there = cell === null ? null : isCat(what) ? catAt(s, cell) : goodAt(s, cell)
  const next = { ...s, [key]: { ...s[key], ...(there ? { [there]: now } : {}), [what]: cell } } as Loop
  return outCount(next) <= SIZES[s.size].cats && laidCount(next) <= SIZES[s.size].goods ? next : null
}

export function step(s: Loop, a: Action): Loop {
  switch (a.type) {
    case 'put': return put(s, a.what, a.cell) ?? s
    case 'treat': return s.phase === 'morning' && s.cats[a.cat] !== undefined && s.treated === null && s.treats > 0 ? { ...s, treats: s.treats - 1, treated: a.cat } : s
    case 'open': {
      if (s.phase !== 'morning' || outCount(s) === 0) return s
      const result = runDay(s)
      const bonds = { ...s.bonds }
      for (const k of s.today.guests.flatMap((g) => (g.id in TALKS ? suits(s, g).map((c) => `${g.id}:${c}`) : []))) bonds[k] = Math.min(BOND, (bonds[k] ?? 0) + 1)
      return { ...s, phase: 'evening', result, bonds, coins: s.coins + result.earned, found: [...s.found, ...result.fresh] }
    }
    case 'sweep': return sweep(s)
    case 'answer': {
      const ask = askOf(s)
      if (!ask) return s
      const answered = [...s.answered, `${ask.guest}:${ask.cat}`]
      if (!ask.go) return { ...s, answered }
      // 待ってもらうと、また一緒に過ごした後で聞かれる
      if (!a.yes) return { ...s, bonds: { ...s.bonds, [`${ask.guest}:${ask.cat}`]: BOND - 2 } }
      const { [ask.cat]: _, ...cats } = s.cats
      return { ...s, answered, cats, homes: [...s.homes, { cat: ask.cat, guest: ask.guest, day: s.day }] }
    }
    case 'buy': {
      if (!canBuy(s, a.offer)) return s
      const paid = { ...s, coins: s.coins - priceOf(s, a.offer), bought: a.offer }
      return a.offer === 'treat' ? { ...paid, treats: s.treats + 1 } : a.offer === 'tool' ? { ...paid, tool: s.tool + 1 } : a.offer === 'room' ? { ...paid, size: s.size + 1 } : { ...paid, goods: { ...s.goods, [a.offer]: null } }
    }
    case 'next': return s.phase === 'evening' && !askOf(s) ? morning(sweep(s), s.day + 1) : s
  }
}
