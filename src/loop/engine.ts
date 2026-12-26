import { FURNITURE_IDS, type FurnitureId } from '../data/furniture.ts'
import { TALKS } from '../data/chapters.ts'
import { ARRIVALS, BALLS, BOND, CAT_IDS, CATS, COINS, GIVES, GOODS, GUEST_IDS, GUESTS, MOODS, PAIRS, SIGNAL_IDS, SIZES, START_CATS, START_GOODS, TOOLS, TREAT, type Cat, type GuestId, type Mood, type Place, type Signal } from './data.ts'

export interface Seat { id: GuestId; cell: number }
export interface Today { guests: Seat[]; moods: Partial<Record<Cat, Mood>>; wish: string | null; arrived: Cat | null }
export type Step =
  | { kind: 'open'; chain: number; n: 0; guest: GuestId; cell: number; signal: Signal }
  | { kind: 'cat'; chain: number; n: number; cat: Cat; cell: number; from: number; heard: Signal; signal: Signal; text: string; ids: string[] }
  | { kind: 'smile'; chain: number; n: number; guest: GuestId; cell: number; from: number; heard: Signal; by: Cat | null }
export interface Result { steps: Step[]; best: number; smiles: number; fresh: string[]; photos: string[]; wish: boolean; earned: number; rests: Cat[]; fur: Tuft[]; swept: boolean }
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
  /** 集めた抜け毛。送り出した猫の分も、毛玉に残る */
  fur: Partial<Record<Cat, number>>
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

export const noticesOf = (s: Loop, c: Cat): Signal[] => (s.treated === c ? SIGNAL_IDS.filter((x) => x !== 'sound' || c !== 'shiratama') : CATS[c].notices)
export const moodOf = (s: Loop, c: Cat): Mood => s.today.moods[c] ?? 'plain'
export const givesAt = (s: Loop, c: Cat, cell: number | null): Signal => {
  const g = cell === null ? null : goodAt(s, cell)
  return MOODS[moodOf(s, c)].gives ?? (g ? GIVES[g] : CATS[c].gives)
}
/** ほかの猫が隣にいて、休んでいるか */
export const shy = (s: Loop, c: Cat): boolean => !!CATS[c].alone && s.cats[c] != null && out(s).some((o) => o !== c && far(s.cats[o]!, s.cats[c]!) <= 1)
/** 家族になった客は、どんな様子にも笑う */
const pleased = (s: Loop, g: GuestId, x: Signal) => GUESTS[g].likes === x || s.homes.some((h) => h.guest === g)

interface Node { cell: number; signal: Signal; reach: number; cat: Cat | null }
const heard = (s: Loop, from: Node) => ({
  cats: out(s).filter((c) => s.cats[c] !== from.cell && far(from.cell, s.cats[c]!) <= from.reach && noticesOf(s, c).includes(from.signal) && !shy(s, c)),
  guests: s.today.guests.filter((g) => g.cell !== from.cell && far(from.cell, g.cell) <= from.reach && pleased(s, g.id, from.signal)),
})
/** 今の置き方で伝わる道。朝に線で見せる */
export function links(s: Loop): { from: number; to: number; signal: Signal }[] {
  const nodes: Node[] = [...s.today.guests.map((g) => ({ cell: g.cell, signal: GUESTS[g.id].gives, reach: 1, cat: null })),
    ...out(s).filter((c) => !shy(s, c)).map((c) => ({ cell: s.cats[c]!, signal: givesAt(s, c, s.cats[c]!), reach: CATS[c].reach, cat: c }))]
  return nodes.flatMap((n) => { const h = heard(s, n); return [...h.cats.map((c) => s.cats[c]!), ...h.guests.map((g) => g.cell)].map((to) => ({ from: n.cell, to, signal: n.signal })) })
}

const placeId = (cat: Cat, place: Place) => `${cat}:${place}`
export interface Entry { id: string; cat: Cat; hint: string; text: string }
const about = (id: string, cat: Cat) => id.split(/[:>]/).includes(cat)
/** しぐさの図鑑 */
export const BOOK: Entry[] = CAT_IDS.flatMap((cat): Entry[] => [
  ...Object.entries(CATS[cat].acts).map(([p, text]) => ({ id: placeId(cat, p as Place), cat, hint: p === 'floor' ? '床の上で' : GOODS[p as FurnitureId].hint, text })),
  { id: `${cat}:rest`, cat, hint: '店に出て、休む日に', text: CATS[cat].rest },
  ...PAIRS.filter((p) => p.to === cat).map((p) => ({ id: `${p.from}>${p.to}`, cat, hint: `${CATS[p.from].name}から伝わって`, text: p.text })),
])
export const entry = (id: string): Entry => BOOK.find((b) => b.id === id)!

/** 店を開ける。客が来るたびにひとつずつ、つながりが始まる */
export function runDay(s: Loop): Result {
  const steps: Step[] = []
  const acted = new Set<Cat>()
  s.today.guests.forEach((g, chain) => {
    let n = 0
    const woke = new Set<Cat>(), smiled = new Set<GuestId>()
    const queue: Node[] = [{ cell: g.cell, signal: GUESTS[g.id].gives, reach: 1, cat: null }]
    steps.push({ kind: 'open', chain, n: 0, guest: g.id, cell: g.cell, signal: GUESTS[g.id].gives })
    for (let from = queue.shift(); from; from = queue.shift()) {
      const h = heard(s, from)
      for (const c of h.cats) {
        if (woke.has(c)) continue
        woke.add(c); acted.add(c)
        const cell = s.cats[c]!, place: Place = goodAt(s, cell) ?? 'floor', signal = givesAt(s, c, cell)
        const pair = PAIRS.find((p) => p.from === from.cat && p.to === c)
        const own = CATS[c].acts[place]
        const text = pair?.text ?? own ?? `${place === 'floor' ? '' : GOODS[place].hint}、${SIGNALS_DO[signal]}`
        steps.push({ kind: 'cat', chain, n: ++n, cat: c, cell, from: from.cell, heard: from.signal, signal, text, ids: [...(own ? [placeId(c, place)] : []), ...(pair ? [`${pair.from}>${pair.to}`] : [])] })
        queue.push({ cell, signal, reach: CATS[c].reach, cat: c })
      }
      for (const x of h.guests) {
        if (smiled.has(x.id)) continue
        smiled.add(x.id)
        steps.push({ kind: 'smile', chain, n: ++n, guest: x.id, cell: x.cell, from: from.cell, heard: from.signal, by: from.cat })
        queue.push({ cell: x.cell, signal: 'sound', reach: 1, cat: null })
      }
    }
  })
  const rests = out(s).filter((c) => !acted.has(c))
  // 家族になった客が来ると、まだ見ていない様子を一枚、写真で見せてくれる
  const photos = s.homes.filter((h) => s.today.guests.some((g) => g.id === h.guest)).flatMap((h) => BOOK.find((b) => about(b.id, h.cat) && !s.found.includes(b.id))?.id ?? [])
  const seen = [...new Set([...photos, ...steps.flatMap((x) => (x.kind === 'cat' ? x.ids : [])), ...rests.map((c) => `${c}:rest`)])]
  const fresh = seen.filter((id) => !s.found.includes(id))
  const wish = s.today.wish !== null && seen.includes(s.today.wish)
  const smiles = steps.reduce((a, x) => a + (x.kind === 'smile' ? x.n : 0), 0)
  // よく動いた猫ほど、毛が抜ける
  const fur = out(s).map((cat): Tuft => ({ cat, cell: s.cats[cat]!, n: TOOLS[s.tool].times * (6 + steps.reduce((a, x) => a + (x.kind === 'cat' && x.cat === cat ? x.n : 0), 0)) }))
  return { steps, fur, swept: false, best: Math.max(0, ...steps.map((x) => x.n)), smiles, fresh, wish, photos, rests, earned: smiles + fresh.length * COINS.found + (wish ? COINS.wish : 0) }
}
const SIGNALS_DO: Record<Signal, string> = { move: '急にそわそわし始めた。', sound: 'ひと声鳴いた。', warm: '丸くなった。', smell: '匂いを確かめた。' }

/** その日に来る客の顔ぶれ。前の晩の予告にも使う */
export function visitors(s: Loop, day: number): GuestId[] {
  if (day === 1) return ['guest1']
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
/** まだ見ていない、今の店で見られるしぐさ */
export const reachable = (s: Loop): string[] => BOOK.filter((b) => {
  if (s.found.includes(b.id) || s.cats[b.cat] === undefined || b.id.endsWith(':rest')) return false
  const [, place] = b.id.split(':')
  return place ? place === 'floor' || s.goods[place as FurnitureId] !== undefined : s.cats[b.id.split('>')[0] as Cat] !== undefined
}).map((b) => b.id)

function morning(s: Loop, day: number): Loop {
  const arrived = arrival(s, day)
  const cats = arrived ? { ...s.cats, [arrived]: null } : s.cats
  const base: Loop = { ...s, day, cats, arrivals: s.arrivals + (arrived ? 1 : 0), phase: 'morning', result: null, bought: null, treated: null }
  // 客は奥の列から座る。手前にいると、猫が隠れて見えない
  const free = shuffle(cellsOf(base).filter((c) => !goodAt(base, c)), dice(s.seed, day, 3)).sort((a, b) => Number(a > 5) - Number(b > 5))
  const guests = visitors(s, day).slice(0, free.length).map((id, i) => ({ id, cell: day === 1 ? 2 : free[i] }))
  const roll = dice(s.seed, day, 4)
  const moods = Object.fromEntries(catsOf(base).map((c) => { const r = roll(10); return [c, day === 1 || c === arrived || r < 5 ? 'plain' : (['sleepy', 'fidgety', 'chatty'] as const)[r % 3]] })) as Today['moods']
  const list = reachable(base)
  const wish = day === 1 ? null : list.length ? list[dice(s.seed, day, 5)(list.length)] : BOOK.filter((b) => base.cats[b.cat] !== undefined && b.id.includes(':') && !b.id.endsWith('rest'))[dice(s.seed, day, 5)(8)]?.id ?? null
  // 客の席と重なった猫は、奥へ下がる
  const taken = guests.map((g) => g.cell)
  return { ...base, cats: Object.fromEntries(Object.entries(cats).map(([c, at]) => [c, at !== null && at !== undefined && taken.includes(at) ? null : at])), today: { guests, moods, wish, arrived } }
}
export function newLoop(seed: number): Loop {
  const goods = { box: 1, cushion: 9, tower: 3 } satisfies Partial<Record<FurnitureId, number>>
  if (Object.keys(goods).length !== START_GOODS.length) throw new Error('goods')
  return morning({ v: 1, seed, day: 0, coins: COINS.start, cats: Object.fromEntries(START_CATS.map((c) => [c, null])), goods, size: 0, treats: 0, treated: null, found: [], bonds: {}, homes: [], answered: [], arrivals: 0,
    phase: 'morning', today: { guests: [], moods: {}, wish: null, arrived: null }, result: null, bought: null, fur: {}, tool: 0 }, 1)
}

export const furOf = (s: Loop): number => Object.values(s.fur).reduce((a, n) => a + n, 0)
/** 毛玉が、いくつめの大きさか */
export const ballOf = (fur: number): number => BALLS.filter((b) => b.at <= fur).length
function sweep(s: Loop): Loop {
  if (!s.result || s.result.swept) return s
  const fur = { ...s.fur }
  for (const t of s.result.fur) fur[t.cat] = (fur[t.cat] ?? 0) + t.n
  const next = { ...s, fur, result: { ...s.result, swept: true } }
  return { ...next, coins: s.coins + BALLS.slice(ballOf(furOf(s)), ballOf(furOf(next))).reduce((a, b) => a + b.gift, 0) }
}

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
      for (const k of new Set(result.steps.flatMap((x) => (x.kind === 'smile' && x.by && x.guest in TALKS ? [`${x.guest}:${x.by}`] : [])))) bonds[k] = Math.min(BOND, (bonds[k] ?? 0) + 1)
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
