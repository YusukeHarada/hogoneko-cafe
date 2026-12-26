import { FURNITURE_IDS, type FurnitureId } from '../data/furniture.ts'
import { TALKS } from '../data/chapters.ts'
import { ARRIVALS, BOND, CAT_IDS, CATS, CLEAN, COINS, GOODS, INTAKE, FAVOR, FRESH, GUEST_IDS, GUESTS, MEETS, NEWS, NIGHT, PAIRS, SIZES, SPECIAL, START_CATS, START_GOODS, STATE_IDS, STATES, TOOLS, TRIAL, type Cat, type GuestId, type Place, type State } from './data.ts'

/** 客の望み。様子・たくさんの猫・会いたい猫。any は、猫がいればうれしい */
export type Wish = { k: 'state'; state: State } | { k: 'many' } | { k: 'cat'; cat: Cat } | { k: 'any' }
export interface Plan { id: GuestId; wish: Wish }
export interface Seat extends Plan { cell: number }
export interface Today { guests: Seat[]; moods: Partial<Record<Cat, State>>; arrived: Cat | null }
export type Step =
  | { kind: 'open' | 'smile' | 'idle'; guest: GuestId }
  | { kind: 'come'; cat: Cat; guest: GuestId; text: string; ids: string[] }
  | { kind: 'cat'; cat: Cat; text: string; ids: string[] }
export interface Result { steps: Step[]; smiles: GuestId[]; fresh: string[]; photos: string[]; earned: number; fur: Tuft[]; swept: boolean; shine: number }
/** 猫がいた所に落ちた、抜け毛 */
export interface Tuft { cat: Cat; cell: number; n: number }
export type Offer = FurnitureId | 'room' | 'tool'
/** 申し出。formal は、トライアルが終わる日の返事 */
export interface Ask { guest: GuestId; cat: Cat; go: boolean; formal: boolean }
export interface Trial { cat: Cat; guest: GuestId; day: number }
export interface Loop {
  v: 1
  seed: number
  day: number
  coins: number
  /** 店の猫。カフェに出ていれば true、保護施設で休んでいれば false */
  cats: Partial<Record<Cat, boolean>>
  /** 続けて休んだ日数。0 なら昨日カフェに出たので、今日は休む。2 で元気いっぱい */
  rest: Partial<Record<Cat, number>>
  /** 今夜、そばにいた猫 */
  night: Cat | null
  trials: Trial[]
  /** トライアルに出た分、早く来る新しい猫の日 */
  early: number | null
  /** 明日来る客 */
  plan: Plan[]
  /** 持っている物。しまってあれば null */
  goods: Partial<Record<FurnitureId, number | null>>
  size: number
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
  | { type: 'show'; cat: Cat }
  | { type: 'put'; what: FurnitureId; cell: number | null }
  | { type: 'night'; cat: Cat }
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
export const goodAt = (s: Loop, cell: number): FurnitureId | null => goodsOf(s).find((f) => s.goods[f] === cell) ?? null
export const guestAt = (s: Loop, cell: number): Seat | null => s.today.guests.find((g) => g.cell === cell) ?? null
/** カフェの床は 5×4 マス。1マスは約1.5m。左の手前は、入口の前室 */
export const COLS = 5
export const FLOOR = Array.from({ length: COLS * 4 }, (_, i) => i).filter((i) => i !== 15)
export const outOf = (s: Loop): Cat[] => catsOf(s).filter((c) => s.cats[c])
const laid = (s: Loop) => goodsOf(s).filter((f) => s.goods[f] !== null)
export const outCount = (s: Loop) => outOf(s).length
export const laidCount = (s: Loop) => laid(s).length
/** まわりのマスとの距離。斜めも隣 */
export const far = (a: number, b: number): number => Math.max(Math.abs((a % COLS) - (b % COLS)), Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS)))

/** 昨日カフェに出たので、今日は休む猫 */
export const tired = (s: Loop, c: Cat): boolean => (s.rest[c] ?? 1) === 0
/** 二日続けて休んだ、元気いっぱいの猫。二人まで相手ができる */
export const lively = (s: Loop, c: Cat): boolean => (s.rest[c] ?? 1) >= 2
/** 猫の様子。昨日出た猫はねむい。そうでなければ、今日の気分か、いつもの様子 */
export const stateOf = (s: Loop, c: Cat): State => (tired(s, c) ? 'sleep' : s.today.moods[c] ?? CATS[c].usual)
/** 好きな家具のおかげで、もう一つ合う様子。はじめの二日は、印を一つだけにしておく */
export const extraOf = (s: Loop, c: Cat): State | null => { const { good, state } = FAVOR[c]; return s.day > 2 && !tired(s, c) && s.goods[good] != null && state !== stateOf(s, c) ? state : null }
/** 施設で寝ている猫。寝顔が、ガラス越しに見える */
export const dozing = (s: Loop, c: Cat): boolean => s.cats[c] === false && stateOf(s, c) === 'sleep'
/** 猫が多くて、休んでいるか */
export const shy = (s: Loop, c: Cat): boolean => !!CATS[c].alone && !!s.cats[c] && outCount(s) > 2
const fits = (s: Loop, c: Cat, w: Wish) => (!s.cats[c] ? w.k === 'state' && w.state === 'sleep' && dozing(s, c) : w.k !== 'many' && (w.k === 'any' || (w.k === 'state' ? stateOf(s, c) === w.state || extraOf(s, c) === w.state : c === w.cat)))
/** どの客の相手を、どの猫がするか。元気な猫は二人、ほかは一人。できるだけ多くの人が喜ぶように決まる */
export function pairs(s: Loop): Partial<Record<GuestId, Cat>> {
  // 施設の寝顔を先に使い、カフェの猫は、ほかの人のために空けておく
  const slots = [...catsOf(s).filter((c) => dozing(s, c)), ...outOf(s).filter((c) => !shy(s, c)).flatMap((c) => (lively(s, c) ? [c, c] : [c]))]
  const by = new Map<number, Seat>()
  const find = (g: Seat, tried: Set<number>): boolean => slots.some((c, i) => {
    if (tried.has(i) || !fits(s, c, g.wish)) return false
    tried.add(i)
    const now = by.get(i)
    if (now && !find(now, tried)) return false
    by.set(i, g)
    return true
  })
  for (const g of s.today.guests) find(g, new Set())
  return Object.fromEntries([...by].map(([i, g]) => [g.id, slots[i]]))
}
export const MANY = 3
export const happy = (s: Loop, g: Seat): boolean => (g.wish.k === 'many' ? outCount(s) >= MANY : !!pairs(s)[g.id])

/** 猫が自分で選んだ居場所。turn が進むと、別の好きな所へ移る */
export function spots(s: Loop, turn: Partial<Record<Cat, number>> = {}): Partial<Record<Cat, number>> {
  const at: Partial<Record<Cat, number>> = {}
  const used = new Set(s.today.guests.map((g) => g.cell))
  const close = (x: number) => s.today.guests.some((g) => far(g.cell, x) <= 1)
  for (const c of outOf(s)) {
    const roll = dice(s.seed, s.day, 40 + CAT_IDS.indexOf(c)), n = turn[c] ?? 0
    const favor = shuffle(['floor', ...laid(s)].filter((p) => p in CATS[c].acts) as Place[], roll)
    // 客のすぐ前と隣は空けておく。人の姿も、寄ってきた猫も見えるように
    const floor = shuffle(FLOOR.filter((x) => !goodAt(s, x)), roll).sort((a, b) => Number(!!close(a)) - Number(!!close(b)))
    const go = (p: Place) => (p === 'floor' ? floor.map((_, i) => floor[(i + n) % floor.length]) : [s.goods[p]!])
    const all = [...favor.map((_, i) => favor[(i + n) % favor.length]).flatMap(go), ...floor, ...laid(s).map((f) => s.goods[f]!)]
    const cell = all.find((x) => !used.has(x))
    if (cell === undefined) continue
    used.add(cell)
    at[c] = cell
  }
  return at
}

const placeId = (cat: Cat, place: Place) => `${cat}:${place}`
export interface Entry { id: string; cat: Cat; hint: string; text: string }
export const about = (id: string, cat: Cat) => id.split(/[:>@]/).includes(cat)
/** しぐさの図鑑 */
export const BOOK: Entry[] = CAT_IDS.flatMap((cat): Entry[] => [
  ...Object.entries(CATS[cat].acts).map(([p, text]) => ({ id: placeId(cat, p as Place), cat, hint: p === 'floor' ? '床の上で' : GOODS[p as FurnitureId].hint, text })),
  ...STATE_IDS.map((x) => ({ id: `${cat}@${x}`, cat, hint: `「${STATES[x].cat}」日、客と`, text: MEETS[cat][x] })),
  { id: `${cat}:fresh`, cat, hint: '元気いっぱいの日に', text: FRESH[cat] },
  { id: `${cat}:night`, cat, hint: '夜、そばにいると', text: NIGHT[cat] },
  { id: `${cat}:rest`, cat, hint: '施設で休んだ日に', text: CATS[cat].rest },
  ...PAIRS.filter((p) => p.to === cat).map((p) => ({ id: `${p.from}>${p.to}`, cat, hint: `${CATS[p.from].name}と一緒に出た日に`, text: p.text })),
])
export const entry = (id: string): Entry => BOOK.find((b) => b.id === id)!

/** 店を開ける。客が順に来て、合う猫が自分から寄っていく */
export function runDay(s: Loop): Result {
  const steps: Step[] = [], smiles: GuestId[] = []
  const at = spots(s), who = pairs(s), roll = dice(s.seed, s.day, 60)
  const isNew = (id: string) => !s.found.includes(id)
  // それぞれの居場所でのしぐさ。まだ見ていないものから、四つまで
  const acts = shuffle(outOf(s), roll).flatMap((cat): Step[] => {
    if (at[cat] === undefined) return []
    const place: Place = goodAt(s, at[cat]) ?? 'floor', text = CATS[cat].acts[place]
    return text ? [{ kind: 'cat', cat, text, ids: [placeId(cat, place)] }] : []
  }).sort((a, b) => Number(b.kind === 'cat' && isNew(b.ids[0])) - Number(a.kind === 'cat' && isNew(a.ids[0]))).slice(0, 4)
  // 元気いっぱいの猫は、まず一度、特別なしぐさを見せる
  const lead = outOf(s).filter((c) => lively(s, c)).sort((a, b) => Number(isNew(`${b}:fresh`)) - Number(isNew(`${a}:fresh`))).slice(0, 1).map((cat): Step => ({ kind: 'cat', cat, text: FRESH[cat], ids: [`${cat}:fresh`] }))
  acts.unshift(...lead)
  for (const g of s.today.guests) {
    const cat = who[g.id], glad = happy(s, g)
    steps.push({ kind: 'open', guest: g.id }, ...acts.splice(0, 1))
    if (cat && !s.cats[cat]) steps.push({ kind: 'come', cat, guest: g.id, text: `ガラスの向こうに、${CATS[cat].name}の寝顔。${CATS[cat].rest}`, ids: [`${cat}:rest`] })
    else if (cat) steps.push({ kind: 'come', cat, guest: g.id, text: `${CATS[cat].name}が来た。${MEETS[cat][stateOf(s, cat)]}`, ids: [`${cat}@${stateOf(s, cat)}`] })
    if (glad) smiles.push(g.id)
    steps.push({ kind: glad ? 'smile' : 'idle', guest: g.id })
  }
  steps.push(...acts)
  // 一緒に出た猫どうしのしぐさは、一日にひとつ
  const both = shuffle(PAIRS.filter((p) => s.cats[p.from] && s.cats[p.to]), roll)[0]
  if (both) steps.push({ kind: 'cat', cat: both.to, text: both.text, ids: [`${both.from}>${both.to}`] })
  // 施設で休んだ猫の様子も、一日にひとつ
  const rest = shuffle(catsOf(s).filter((c) => !s.cats[c] && isNew(`${c}:rest`)), roll).slice(0, 1).map((c) => `${c}:rest`)
  // 家族になった客が来ると、まだ見ていない様子を一枚、写真で見せてくれる
  const photos = s.homes.filter((h) => s.today.guests.some((g) => g.id === h.guest)).flatMap((h) => BOOK.find((b) => about(b.id, h.cat) && isNew(b.id))?.id ?? [])
  const fresh = [...new Set([...photos, ...steps.flatMap((x) => ('ids' in x ? x.ids : [])), ...rest])].filter(isNew)
  // よく動いた猫のまわりほど、少し多く毛が落ちる
  const fur = outOf(s).flatMap((cat): Tuft[] => (at[cat] === undefined ? [] : [{ cat, cell: at[cat], n: 3 + Math.min(3, steps.filter((x) => 'cat' in x && x.cat === cat).length) }]))
  const all = smiles.length === s.today.guests.length ? COINS.all : 0
  return { steps, smiles, fur, swept: false, shine: 0, fresh, photos, earned: smiles.length * COINS.smile + all + fresh.length * COINS.found }
}

/** もう、家族になった猫か、トライアル中の猫がいる人 */
const settled = (s: Loop, g: GuestId) => s.homes.some((h) => h.guest === g) || s.trials.some((t) => t.guest === g)
/** その日に来る客の顔ぶれ */
function visitors(s: Loop, day: number): GuestId[] {
  if (day === 1) return ['mori']
  if (day === 2) return ['guest2', 'ogawa']
  const count = SIZES[s.size].guests
  // 縁のある客は、来やすい
  const roll = dice(s.seed, day, 1)
  const list = shuffle(GUEST_IDS, roll)
  const regular = list.filter((g) => Object.keys(s.bonds).some((k) => k.startsWith(`${g}:`) && s.bonds[k] < BOND) && !settled(s, g)).slice(0, 1)
  return [...regular, ...list.filter((g) => !regular.includes(g))].slice(0, count)
}
/** 次に仲間に入る猫と、その日 */
export function coming(s: Loop): { cat: Cat; day: number } | null {
  const due = ARRIVALS[s.arrivals]
  const known = (c: Cat) => s.cats[c] !== undefined || s.homes.some((h) => h.cat === c) || s.trials.some((t) => t.cat === c)
  const cat = shuffle(CAT_IDS.filter((c) => !START_CATS.includes(c)), dice(s.seed, 0, 2)).find((c) => !known(c))
  return due === undefined || !cat ? null : { cat, day: Math.min(due, s.early ?? due) }
}
/** その日に仲間に入る猫 */
export const arrival = (s: Loop, day: number): Cat | null => { const c = coming(s); return c && day >= c.day ? c.cat : null }
/** 個室で過ごしている、新しい猫。検査が済んで慣れたら、仲間に入る */
export const intake = (s: Loop): { cat: Cat; day: number } | null => { const c = coming(s); return c && c.day - s.day <= INTAKE ? c : null }
/** その日の望み */
function wishOf(s: Loop, id: GuestId, day: number, i: number): Wish {
  const roll = dice(s.seed, day, 20 + i), cats = catsOf(s), one = cats[roll(cats.length)]
  // 変わった望みは、二組目から
  if (day >= SPECIAL && i > 0 && roll(10) < 3) return cats.length > MANY && SIZES[s.size].cats >= MANY && roll(2) ? { k: 'many' } : { k: 'cat', cat: one }
  // いつもの望みに合う猫がまだいない時は、今いる猫に合わせる
  const likes = GUESTS[id].likes
  return { k: 'state', state: day <= 2 || (roll(10) < 8 && (likes === 'sleep' || cats.some((c) => CATS[c].usual === likes))) ? likes : CATS[one].usual }
}
const planOf = (s: Loop, day: number): Plan[] => visitors(s, day).map((id, i) => ({ id, wish: wishOf(s, id, day, i) }))
/** その日の朝。猫はみな、保護施設にいる */
export function morning(s: Loop, day: number): Loop {
  const arrived = arrival(s, day)
  const went = outOf(s)
  const cats = Object.fromEntries([...catsOf(s), ...(arrived ? [arrived] : [])].map((c) => [c, false])) as Loop['cats']
  // 置ける数を超えた家具は、しまっておく
  const goods = Object.fromEntries(goodsOf(s).map((f) => [f, FLOOR.includes(s.goods[f]!) && laid(s).indexOf(f) < SIZES[s.size].goods ? s.goods[f] : null])) as Loop['goods']
  const rest = Object.fromEntries((Object.keys(cats) as Cat[]).map((c) => [c, c === arrived || s.day === 0 ? 1 : went.includes(c) ? 0 : s.night === c ? 2 : Math.min(2, (s.rest[c] ?? 1) + 1)])) as Loop['rest']
  const base: Loop = { ...s, day, cats, goods, rest, night: null, early: arrived ? null : s.early, arrivals: s.arrivals + (arrived ? 1 : 0), phase: 'morning', result: null, bought: null }
  const roll = dice(s.seed, day, 4)
  const moods = Object.fromEntries(catsOf(base).flatMap((c) => { const r = roll(10), m = STATE_IDS[roll(4)]; return day <= 2 || c === arrived || r < 8 ? [] : [[c, m]] })) as Today['moods']
  // 昨日の予告の通りに来る。店を広げた分は、後から足す
  const more = planOf(base, day), told = s.plan.length ? s.plan : more
  const come = [...told, ...more.filter((p) => !told.some((q) => q.id === p.id))].slice(0, Math.max(told.length, more.length))
    .map((p): Plan => (p.wish.k === 'cat' && cats[p.wish.cat] === undefined ? { id: p.id, wish: { k: 'any' } } : p))
  // 客は、互いに離れて、前に家具がなく、すぐ後ろの家具も隠さない席に座る。人も、寄ってきた猫も見えるように
  let free = shuffle(FLOOR.filter((c) => !goodAt(base, c)), dice(s.seed, day, 3))
  const guests: Seat[] = []
  const ease = (c: number) => Math.min(3, ...guests.map((g) => far(g.cell, c))) * 3 + (goodAt(base, c + COLS) ? 0 : 4) + (c % COLS && goodAt(base, c - COLS - 1) ? 0 : 2)
  for (const p of come) {
    const cell = day === 1 ? 12 : [...free].sort((a, b) => ease(b) - ease(a))[0]
    if (cell === undefined) break
    free = free.filter((c) => c !== cell)
    guests.push({ ...p, cell })
  }
  const next: Loop = { ...base, today: { guests, moods, arrived } }
  // 出せる猫がいれば、だれか一人は必ず喜ばせられる
  const ready = catsOf(base).find((c) => !tired(base, c) && c !== arrived), one = guests.find((g) => g.wish.k === 'state')?.wish
  const can = (g: Seat) => (g.wish.k === 'many' ? catsOf(next).filter((c) => !tired(next, c)).length >= MANY && SIZES[s.size].cats >= MANY : catsOf(next).some((c) => fits(next, c, g.wish) || (!tired(next, c) && fits({ ...next, cats: { ...next.cats, [c]: true } }, c, g.wish))))
  if (ready && one?.k === 'state' && !guests.some(can)) moods[ready] = one.state
  return { ...next, plan: planOf(base, day + 1) }
}
export function newLoop(seed: number): Loop {
  const goods = { box: 1, cushion: 14, tower: 4 } satisfies Partial<Record<FurnitureId, number>>
  if (Object.keys(goods).length !== START_GOODS.length) throw new Error('goods')
  return morning({ v: 1, seed, day: 0, coins: COINS.start, cats: Object.fromEntries(START_CATS.map((c) => [c, false])), rest: {}, night: null, trials: [], early: null, plan: [], goods, size: 0, found: [], bonds: {}, homes: [], answered: [], arrivals: 0,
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
export const closeOf = (s: Loop): { guest: GuestId; cat: Cat }[] => Object.entries(s.bonds).filter(([k, n]) => n === BOND - 1 && !s.answered.includes(k)).map(([k]) => { const [guest, cat] = k.split(':'); return { guest: guest as GuestId, cat: cat as Cat } }).filter((x) => s.cats[x.cat] !== undefined && !settled(s, x.guest))
/** 縁が深まった客の申し出。一晩にひとつ */
export function askOf(s: Loop): Ask | null {
  if (s.phase !== 'evening') return null
  const done = s.trials.find((t) => s.day - t.day >= TRIAL)
  if (done) return { guest: done.guest, cat: done.cat, go: true, formal: true }
  for (const [k, n] of Object.entries(s.bonds)) {
    if (n < BOND || s.answered.includes(k)) continue
    const [guest, cat] = k.split(':') as [GuestId, Cat]
    if (s.cats[cat] === undefined || settled(s, guest) || !(guest in TALKS)) continue
    const go = !!talkOf(guest, cat).go
    // 店が寂しくならないうちは、送り出せる
    if (!go || catsOf(s).length > 3) return { guest, cat, go, formal: false }
  }
  return null
}
/** トライアル中の家から届いた知らせ */
export const newsOf = (s: Loop): { guest: GuestId; cat: Cat; text: string } | null => { const t = s.phase === 'evening' ? s.trials.find((x) => s.day - x.day === 1) : undefined; return t ? { guest: t.guest, cat: t.cat, text: NEWS[dice(s.seed, t.day, 8)(NEWS.length)] } : null }
/** 今夜、そばにいられる猫。今日カフェに出ずに、施設で休んだ猫 */
export const nightCats = (s: Loop): Cat[] => (s.phase === 'evening' ? catsOf(s).filter((c) => !s.cats[c]) : [])
export const talkOf = (guest: GuestId, cat: Cat) => TALKS[guest as keyof typeof TALKS][cat]

export const priceOf = (s: Loop, o: Offer): number => (o === 'tool' ? TOOLS[s.tool + (s.bought === 'tool' ? 0 : 1)].price : o === 'room' ? SIZES[s.size + 1].price : GOODS[o].price)
/** 今夜、店に並ぶ品。四つまで */
export function offers(s: Loop): Offer[] {
  const left = shuffle(FURNITURE_IDS.filter((f) => s.goods[f] === undefined || s.bought === f), dice(s.seed, s.day, 6))
  const room = s.size + 1 < SIZES.length || s.bought === 'room'
  const tool = s.tool + 1 < TOOLS.length || s.bought === 'tool'
  return [...(tool ? ['tool' as const] : []), ...left.slice(0, 4 - Number(room) - Number(tool)), ...(room ? ['room' as const] : [])]
}
export const canBuy = (s: Loop, o: Offer): boolean => s.phase === 'evening' && s.bought === null && offers(s).includes(o) && s.coins >= priceOf(s, o)

/** 家具を置けるなら、置いた後の様子。置けなければ null */
export function put(s: Loop, what: FurnitureId, cell: number | null): Loop | null {
  const now = s.goods[what]
  if (s.phase !== 'morning' || now === undefined || now === cell || (cell !== null && (!FLOOR.includes(cell) || guestAt(s, cell)))) return null
  // 先に家具があれば、入れ替わる
  const there = cell === null ? null : goodAt(s, cell)
  const next: Loop = { ...s, goods: { ...s.goods, ...(there ? { [there]: now } : {}), [what]: cell } }
  return laidCount(next) <= Math.max(SIZES[s.size].goods, laidCount(s)) ? next : null
}
/** カフェと保護施設の間を移る。カフェがいっぱいか、休む日なら null */
export const show = (s: Loop, cat: Cat): Loop | null => (s.phase !== 'morning' || s.cats[cat] === undefined || tired(s, cat) || (!s.cats[cat] && outCount(s) >= SIZES[s.size].cats) ? null : { ...s, cats: { ...s.cats, [cat]: !s.cats[cat] } })

export function step(s: Loop, a: Action): Loop {
  switch (a.type) {
    case 'show': return show(s, a.cat) ?? s
    case 'put': return put(s, a.what, a.cell) ?? s
    case 'night': {
      if (s.night !== null || !nightCats(s).includes(a.cat)) return s
      const id = `${a.cat}:night`, first = !s.found.includes(id)
      return { ...s, night: a.cat, found: first ? [...s.found, id] : s.found, coins: s.coins + (first ? COINS.found : 0) }
    }
    case 'open': {
      if (s.phase !== 'morning') return s
      const result = runDay(s)
      const bonds = { ...s.bonds }
      for (const [guest, cat] of Object.entries(pairs(s))) if (guest in TALKS && s.cats[cat]) bonds[`${guest}:${cat}`] = Math.min(BOND, (bonds[`${guest}:${cat}`] ?? 0) + 1)
      return { ...s, phase: 'evening', result, bonds, coins: s.coins + result.earned, found: [...s.found, ...result.fresh] }
    }
    case 'sweep': return sweep(s)
    case 'answer': {
      const ask = askOf(s)
      if (!ask) return s
      if (ask.formal) {
        const rest = s.trials.filter((t) => t.cat !== ask.cat)
        return a.yes ? { ...s, trials: rest, homes: [...s.homes, { cat: ask.cat, guest: ask.guest, day: s.day }] } : { ...s, trials: [...rest, { cat: ask.cat, guest: ask.guest, day: s.day }] }
      }
      const answered = [...s.answered, `${ask.guest}:${ask.cat}`]
      if (!ask.go) return { ...s, answered }
      // 待ってもらうと、また一緒に過ごした後で聞かれる
      if (!a.yes) return { ...s, bonds: { ...s.bonds, [`${ask.guest}:${ask.cat}`]: BOND - 2 } }
      const { [ask.cat]: _, ...cats } = s.cats
      return { ...s, answered, cats, trials: [...s.trials, { cat: ask.cat, guest: ask.guest, day: s.day }], early: Math.min(s.early ?? Infinity, s.day + INTAKE + 1) }
    }
    case 'buy': {
      if (!canBuy(s, a.offer)) return s
      const paid = { ...s, coins: s.coins - priceOf(s, a.offer), bought: a.offer }
      return a.offer === 'tool' ? { ...paid, tool: s.tool + 1 } : a.offer === 'room' ? { ...paid, size: s.size + 1 } : { ...paid, goods: { ...s.goods, [a.offer]: null } }
    }
    case 'next': return s.phase === 'evening' && !askOf(s) ? morning(sweep(s), s.day + 1) : s
  }
}
