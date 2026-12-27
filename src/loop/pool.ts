// 秋の後に来る九十六匹と、町に越してくる四十八組を、部品から組み立てる。いつも同じ結果になる。
// 部品の数や順番を変えると、組み合わせが変わり、続きから遊ぶ人の猫も変わる。言葉の直しだけなら、変わらない
import type { Move, Place, Shape, State } from './data.ts'
import type { Need, NewLife } from './more.ts'
import { ACTS, DAYS_OF, EVENING, EXTRA_NAMES, FLOOR, FROM, HOUSES, KNOW, LIVELY, LIVES, MEET, NAMES, NOD, NOTE, PASS, REST, SURNAMES, TURN, TWINS, type Age } from './parts.ts'

/** k は季節の六匹、x は隣の町の猫 */
export type PoolCat = `k${number}` | `x${number}`
export type PoolFamily = `f${number}`
/** 新しく描いた八つの毛色。fur は抜け毛、eye は暗がりの目の色 */
export const COATS = {
  sabi: { fur: '#54433b', eye: '#d8b44a' }, hachiware: { fur: '#3a383f', eye: '#a9bf4e' }, chashiro: { fur: '#e6a25a', eye: '#a9a245' }, haiiro: { fur: '#9aa1a9', eye: '#d9b84e' },
  usumike: { fur: '#e9d9c4', eye: '#8db48a' }, kogecha: { fur: '#6b4c38', eye: '#c9b04a' }, cream: { fur: '#f0d8b0', eye: '#7fa9c0' }, kijishiro: { fur: '#a08a6c', eye: '#b5b94a' },
}
export type Coat = keyof typeof COATS
/** 一つの季節に六匹、一年に四つの季節、四年 */
export const PER = 6
export const YEARS = 4
const NEEDS: Need[] = ['quiet', 'company', 'play', 'care', 'alone', 'door']

/** 決まった順の数。毎回同じ */
const seq = (seed: number) => { let a = seed; return (n: number) => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) % n } }
const roll = seq(20261226)
const used = new Map<unknown, number>()
/** まだ使っていない部品から選ぶ。同じ季節の六匹では、重ならない */
function pick<T>(list: readonly T[], taken: Set<unknown>, ok: (x: T) => boolean = () => true): T {
  const all = list.filter((x) => ok(x) && !taken.has(x)), few = Math.min(...all.map((x) => used.get(x) ?? 0)), least = all.filter((x) => (used.get(x) ?? 0) === few), x = least[roll(least.length)]
  used.set(x, few + 1); taken.add(x)
  return x
}
/** 一緒には要らない二つ */
const AWAY: [Need, Need][] = [['quiet', 'play']]
const FIT: Record<Age, Need[]> = { k: ['company', 'play', 'care', 'door'], a: NEEDS, s: ['quiet', 'company', 'care', 'alone', 'door'] }
/** 要ることの組を、かたよらずに使う */
const pairs = new Map<string, number>()
const second = (age: Age, one: Need, not: Need[] = []): Need => {
  const key = (n: Need) => [one, n].sort().join(), all = FIT[age].filter((n) => n !== one && !not.includes(n) && !AWAY.some(([a, b]) => (a === one && b === n) || (a === n && b === one)))
  const few = Math.min(...all.map((n) => pairs.get(key(n)) ?? 0)), least = all.filter((n) => (pairs.get(key(n)) ?? 0) === few), n = least[roll(least.length)]
  pairs.set(key(n), few + 1)
  return n
}
/** 組ごとの、もう使った部品 */
const takens: Set<unknown>[] = []
const names = [...NAMES], coats = Object.keys(COATS) as Coat[]
export const POOL = {} as Record<PoolCat, NewLife>
export const POOL_IDS: PoolCat[] = []
/** 春に、二匹で来る子猫 */
export const TWIN = {} as Record<string, string>
/** その季節の番号と、何組目か。どの年に来るかは、遊ぶ人ごとに変わる */
export const setOf = (c: PoolCat): { kind: number; set: number } => { const n = Number(c.slice(1)); return { kind: Math.floor(n / (PER * YEARS)), set: Math.floor(n / PER) % YEARS } }

for (let kind = 0; kind < 4; kind++) for (let set = 0; set < YEARS; set++) {
  const taken = new Set<unknown>()
  takens.push(taken)
  const ids = Array.from({ length: PER }, (_, i): PoolCat => `k${(kind * YEARS + set) * PER + i}`)
  let shy = false
  ids.forEach((id, i) => {
    const twin = kind === 0 && i < 2 ? TWINS[set] : null, [name] = names.splice(roll(names.length), 1)
    // 二匹の子猫のほかに、子猫は一匹まで。年を取った猫は二匹まで
    const ages = () => ids.slice(0, i).filter((x) => POOL[x].age === 'k').length, old = () => ids.slice(0, i).filter((x) => POOL[x].age === 's').length
    const from = twin ? null : pick(FROM, taken, (f) => (f.kind === undefined || f.kind === kind) && (f.age !== 'k' || ages() < (kind === 0 ? 3 : 2)) && (f.age !== 's' || old() < 2))
    const age: Age = from?.age ?? 'k', one: Need = twin ? 'company' : from!.need ?? FIT[age][roll(FIT[age].length)]
    const needs: [Need, Need] = [one, second(age, one, twin ? (i ? ['play'] : ['care', 'door']) : [])]
    const has = (n: Need) => needs.includes(n)
    const usual: State = has('play') || age === 'k' ? 'play' : has('company') ? 'pet' : age === 's' ? 'sleep' : has('quiet') ? 'calm' : (['pet', 'calm', 'sleep'] as const)[roll(3)]
    // 大勢の人が苦手な猫は、一つの季節に一匹まで
    const quiet = !shy && has('quiet') && usual !== 'play' && age === 'a'
    shy ||= quiet
    const lively = usual === 'play' || (usual === 'pet' && age === 'a'), nook = (['box', 'cushion', 'plant', 'books', ...(age === 's' ? [] : ['tower'])] as Place[])
    const places = quiet ? [] : [nook.splice(roll(nook.length), 1)[0], nook[roll(nook.length)]]
    const coat = pick(coats, taken), mate = twin ? (i ? POOL[ids[0]].name : null) : null
    const meets = Object.fromEntries((Object.keys(MEET) as State[]).map((k) => [k, pick(MEET[k], taken)])) as Record<State, string>
    const poses: Record<string, [Shape, Move]> = {
      ...(usual === 'play' ? { [`${id}:floor`]: ['jump', 'dash'] } : usual === 'pet' ? { [`${id}:floor`]: ['rub', 'nuzzle'] } : usual === 'sleep' ? { [`${id}:floor`]: ['asleep', 'still'] } : {}),
      ...(lively ? { [`${id}:fresh`]: ['jump', 'dash'] } : {}),
    }
    POOL[id] = {
      name, season: kind, usual, note: pick(NOTE[usual], taken), ...(quiet ? { shy: true } : {}), age, look: coat,
      acts: { floor: pick(FLOOR[usual], taken), ...Object.fromEntries(places.map((p) => [p, pick(ACTS[p]!, taken)])) },
      rest: pick(REST, taken), fresh: pick(lively ? LIVELY.a : LIVELY.q, taken), night: pick(EVENING, taken), meets,
      call: twin ? (i ? '' : twin.call) : from!.call, came: twin ? (i ? twin.mate.replace('{mate}', mate!) : twin.came) : from!.came,
      turns: [pick(TURN[0], taken), pick(TURN[1], taken), pick(TURN[2], taken)],
      known: needs.map((n) => n === 'care' && from?.care ? from.care : pick(KNOW[n], taken, ([fit]) => fit.includes(age))[1]) as [string, string], needs,
      nod: `${name}は、${pick(NOD, taken)}`, after: pick(LIVES[needs[0]], taken), ...COATS[coat], poses,
    }
    POOL_IDS.push(id)
  })
  if (kind === 0) { TWIN[ids[0]] = ids[1]; TWIN[ids[1]] = ids[0] }
}

/** 隣の町の猫。一つの季節に四匹。はじめの二組は、結びの前の夏と秋。その先は、季節の六匹の組と同じ順。上の九十六匹が変わらないように、後から、別の数の並びで組み立てる */
export const EXTRA_PER = 4
export const EXTRA_IDS: PoolCat[] = []
/** 上の八色の残りと、前からいる四匹に似た毛色 */
const LIKE: Record<string, { fur: string; eye: string }> = { goma: { fur: '#8a9099', eye: '#d9b84e' }, kinako: { fur: '#ecd0a2', eye: '#8fae66' }, monaka: { fur: '#b98a5e', eye: '#d6b04c' }, kurumi: { fur: '#8a7d7c', eye: '#c9b75a' } }
const more = seq(20261227), extraNames = [...EXTRA_NAMES]
/** まだ使っていない部品から。残っていなければ、使った物からも */
const choose = <T,>(list: readonly T[], taken: Set<unknown>, ok: (x: T) => boolean = () => true): T => { const fit = list.filter(ok), left = fit.filter((x) => !taken.has(x)), all = left.length ? left : fit, x = all[more(all.length)]; taken.add(x); return x }
for (let block = 0; block < 2 + 4 * YEARS; block++) {
  const kind = block < 2 ? block + 1 : Math.floor((block - 2) / YEARS), taken = block < 2 ? new Set<unknown>() : takens[block - 2]
  for (let i = 0; i < EXTRA_PER; i++) {
    const id: PoolCat = `x${block * EXTRA_PER + i}`, name = extraNames[block * EXTRA_PER + i], from = choose(FROM, taken, (f) => f.kind === undefined || f.kind === kind), { age } = from
    const one: Need = from.need ?? FIT[age][more(FIT[age].length)], rest = FIT[age].filter((n) => n !== one && !AWAY.some(([a, b]) => (a === one && b === n) || (a === n && b === one))), needs: [Need, Need] = [one, rest[more(rest.length)]]
    const usual: State = needs.includes('play') || age === 'k' ? 'play' : needs.includes('company') ? 'pet' : age === 's' ? 'sleep' : needs.includes('quiet') ? 'calm' : (['pet', 'calm', 'sleep'] as const)[more(3)]
    const own = coats.filter((c) => !taken.has(c)), look = own.length ? choose(own, taken) : choose(Object.keys(LIKE), taken), lively = usual === 'play'
    POOL[id] = {
      name, season: kind, usual, note: choose(NOTE[usual], taken), age, look, acts: { floor: choose(FLOOR[usual], taken) },
      rest: choose(REST, taken), fresh: choose(lively ? LIVELY.a : LIVELY.q, taken), night: choose(EVENING, taken), meets: Object.fromEntries((Object.keys(MEET) as State[]).map((k) => [k, choose(MEET[k], taken)])) as Record<State, string>,
      call: from.call, came: from.came, turns: [choose(TURN[0], taken), choose(TURN[1], taken), choose(TURN[2], taken)],
      known: needs.map((n) => n === 'care' && from.care ? from.care : choose(KNOW[n], taken, ([fit]) => fit.includes(age))[1]) as [string, string], needs,
      nod: `${name}は、${choose(NOD, taken)}`, after: choose(LIVES[needs[0]], taken), ...(COATS[look as Coat] ?? LIKE[look]),
      poses: usual === 'play' ? { [`${id}:floor`]: ['jump', 'dash'] } : usual === 'pet' ? { [`${id}:floor`]: ['rub', 'nuzzle'] } : usual === 'sleep' ? { [`${id}:floor`]: ['asleep', 'still'] } : {},
    }
    EXTRA_IDS.push(id)
  }
}

export interface PoolHome { name: string; season: number; looks: string[]; facts: [string, string]; idle: string }
/** 冬から、季節ごとに三組ずつ越してくる */
export const POOL_FAMILIES = {} as Record<PoolFamily, PoolHome>
export const POOL_HOMES = {} as Record<PoolFamily, Record<Need, string>>
const turn = seq(48), met = new Set<string>(), seen = [new Map<number, number>(), new Map<number, number>()]
SURNAMES.forEach((surname, n) => {
  // 使った回数の少ない、暮らしと家の組から
  const fits = DAYS_OF.flatMap((_, d) => HOUSES.flatMap((h, k) => ((!h.with || h.with.includes(d)) && !met.has(`${d}-${k}`) ? [[d, k]] : [])))
  // 一匹だけで、戸締まりも済んだ家が、どの季節にも二つはある
  // 二つ目の家は、一つ目の家の暮らしで足りない所を、補える人
  const lack = n % 3 === 1 ? (['company', 'play', 'care'] as const).filter((x) => POOL_HOMES[`f${n - 1}`][x][0] === '-') : []
  const safe = fits.filter(([d, k]) => HOUSES[k].alone[0] === '+' && HOUSES[k].door[0] === '+' && lack.every((x) => DAYS_OF[d][x][0] === '+')), all = n % 3 < 2 && safe.length ? safe : fits, load = ([d, k]: number[]) => (seen[0].get(d) ?? 0) * 3 + (seen[1].get(k) ?? 0) * 3
  const few = Math.min(...all.map(load)), least = all.filter((x) => load(x) === few), [d, k] = least[turn(least.length)]
  met.add(`${d}-${k}`); seen[0].set(d, (seen[0].get(d) ?? 0) + 1); seen[1].set(k, (seen[1].get(k) ?? 0) + 1)
  const id: PoolFamily = `f${n}`, { who, fact, company, play, care } = DAYS_OF[d], { fact: house, quiet, alone, door } = HOUSES[k]
  POOL_FAMILIES[id] = { name: `${surname}${who}`, season: 3 + Math.floor(n / 3), looks: who === 'さん' ? [`s-f${n}`] : [`s-f${n}`, `s-f${n}b`], facts: [fact, house], idle: PASS[n % PASS.length] }
  POOL_HOMES[id] = { quiet, company, play, care, alone, door }
})
