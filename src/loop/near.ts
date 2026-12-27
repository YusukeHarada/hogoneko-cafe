// 隣の町の猫。部屋を増やすと、季節の六匹のほかに、選んで迎えられる。家族は、手紙を見比べて決める。言葉はすべて下書き
import { DAYS_OF, HOUSES } from './parts.ts'
import { NEW, type Need } from './more.ts'
import { EXTRA_PER, POOL, type PoolCat } from './pool.ts'

export type ExtraCat = `x${number}`
/** from は、迎えられるようになる季節（夏）。max は、一つの季節の、いちばん多い数。wait は、慣れてから、仲間が代わりに家族を決めるまでの日数。news は、送り出してから便りが届くまでの日数 */
export const NEAR = { from: 1, max: EXTRA_PER, wait: 6, news: 3 }
export const isExtra = (c: string): c is ExtraCat => c[0] === 'x' && c in POOL
/** 送り出した猫。pick は、二通のうちの、選んだ手紙。by は、仲間が代わりに決めた */
export interface Far { cat: ExtraCat; pick: 0 | 1; day: number; season: number; by?: boolean }
/** 隣の町から届く、一通の手紙。ok は、その猫の暮らしに要ることが、二つともそろっている */
export interface FarHome { name: string; facts: [string, string]; says: [string, string]; ok: boolean }

const NAMES = '阿部 荒木 安藤 石田 市川 井上 岩崎 江口 大塚 小野 片山 河野 木村 熊谷 小池 坂本 柴田 菅原 高橋 竹内 谷口 千葉 土屋 中村 成田 西田 根本 長谷川 樋口 広瀬 藤原 松本 三宅 宮崎 森田 安田 矢野 横山 渡辺'.split(' ')
const needs = (c: ExtraCat): [Need, Need] => NEW[c as PoolCat].needs as [Need, Need]
const say = (d: number, h: number, n: Need): string => (n === 'company' || n === 'play' || n === 'care' ? DAYS_OF[d][n] : HOUSES[h][n])
const ALL = DAYS_OF.flatMap((_, d) => HOUSES.flatMap((h, k) => (!h.with || h.with.includes(d) ? [[d, k] as const] : [])))
/** その猫に届く、二通の手紙。いつも同じで、一通は、暮らしがよく合う */
export function farHomes(c: ExtraCat): [FarHome, FarHome] {
  const n = Number(c.slice(1)), want = needs(c), miss = ([d, k]: readonly [number, number]) => want.filter((x) => say(d, k, x)[0] === '-').length
  const good = ALL.filter((x) => miss(x) === 0), near = ALL.filter((x) => miss(x) === 1), a = good[(n * 7) % good.length]
  // 見比べられるように、もう一通は、仕事も家も違う人から
  const other = near.filter(([d, k]) => d !== a[0] && k !== a[1]), b = other[(n * 11) % other.length]
  const home = ([d, k]: readonly [number, number], at: number, ok: boolean): FarHome => ({ name: `${NAMES[at % NAMES.length]}${DAYS_OF[d].who}`, facts: [DAYS_OF[d].fact, HOUSES[k].fact], says: want.map((x) => say(d, k, x).slice(1)) as [string, string], ok })
  const pair: [FarHome, FarHome] = [home(a, n * 2, true), home(b, n * 2 + 1, false)]
  return (Math.imul(n + 1, 40503) >>> 7) % 2 ? [pair[1], pair[0]] : pair
}
export const NEAR_TEXT = {
  tile: '隣の町の猫を、迎える', send: '隣の町の家族を、決める',
  why: '隣の町の団体は、今、部屋がいっぱい。迎えると、ここで慣れてもらい、隣の町の家族へつなぐ。検査もごはんも、いつもと同じだけかかる。',
  free: '迎えない時は、ほかの町の団体が、引き受けてくれる。',
  how: '隣の町の団体に、会いたいという手紙が、二通届いている。猫のことと見比べて、一通を選ぶ。',
  went: '{cat}は、隣の町の{family}の家へ行った。', fit: '暮らしが、よく合っていた。', gap: '足りない支度は、隣の町の団体が、一緒に整えてくれる。',
  by: '仲間が代わりに、{cat}の家族を決めた。隣の町の{family}の家へ行った。',
}
