// 大きくすると、助けられる猫が増える
import { describe, expect, it } from 'vitest'
import { CATS, COINS, FAMILIES, FINALE, LAST, LOAN, WAY_IDS, type Cat } from '../src/loop/data.ts'
import * as E from '../src/loop/engine.ts'
import { farHomes, isExtra, NEAR, type ExtraCat } from '../src/loop/near.ts'
import { EXTRA_IDS, EXTRA_PER, POOL } from '../src/loop/pool.ts'
import { validLoop, withTeam } from '../src/loop/save.ts'
import { BOTS, play } from './econ.play.ts'

const mornings: Record<number, E.Loop> = {}
play(5, BOTS['考えて使わない'], 6, (s) => { if (s.phase === 'day' && !s.scene && !s.used && E.dayOf(s).n >= 6 && !E.waiting(s).length && E.spare(s).cell > 0) mornings[s.season] ??= s })
/** 個室と大部屋を、増やした施設 */
const wide = (s: E.Loop): E.Loop => ({ ...s, coins: 1000, debt: 0, goods: { ...s.goods, cell: 2, hall: 1 }, site: { ...s.site, built: { ...s.site.built, cells: 1 } } })
const start = wide(mornings[4])

describe('隣の町の猫', () => {
  it('七十二匹の文と名前がそろい、どの猫にも、合う手紙が一通だけある', () => {
    expect(EXTRA_IDS).toHaveLength((2 + 16) * EXTRA_PER)
    const known = new Set(Object.values(FAMILIES).map((f) => f.name)), first = { yes: 0, no: 0 }
    for (const c of EXTRA_IDS as ExtraCat[]) {
      const x = POOL[c], homes = farHomes(c)
      expect(JSON.stringify([x, homes])).not.toMatch(/undefined|null|\{mate\}|失敗|見捨て|殺|死/)
      expect(x.name).toBeTruthy(); expect(x.turns).toHaveLength(3); for (const t of x.turns) expect(WAY_IDS).toContain(t.way)
      expect(x.needs[0]).not.toBe(x.needs[1]); expect(new Set(x.known).size).toBe(2)
      expect(homes.filter((h) => h.ok)).toHaveLength(1); expect(homes[0].name).not.toBe(homes[1].name)
      for (const h of homes) { expect(known.has(h.name)).toBe(false); expect(h.facts).toHaveLength(2) }
      homes[0].ok ? first.yes++ : first.no++
    }
    // 合う手紙が、いつも同じ側にはない
    expect(Math.min(first.yes, first.no)).toBeGreaterThan(20)
  })
  it('部屋を増やすほど、迎えられる数が増える。春と、小さなままの施設では、増えない', () => {
    const small = mornings[4], max = (to: Partial<E.Loop['goods']>, cells = 0) => E.nearMax({ ...small, goods: { ...small.goods, ...to }, site: { ...small.site, built: { ...small.site.built, cells } } })
    expect([max({ cell: 0, hall: 0 }), max({ cell: 1, hall: 0 }), max({ cell: 1, hall: 1 }), max({ cell: 0, hall: 0 }, 1), max({ cell: 2, hall: 1 }, 1)]).toEqual([0, 1, 2, 2, NEAR.max])
    expect(E.nearMax({ ...start, season: 0 })).toBe(0)
    expect([E.nearNext(small), E.step(small, { type: 'take' })]).toEqual([null, small])
  })
  it('迎えて、慣れてもらい、手紙を選んで送り出す。町の家族からの手紙や、カフェとは、別に進む', () => {
    let s = E.step(start, { type: 'take' })
    const c = (s.scene as { cat: ExtraCat }).cat
    expect(isExtra(c)).toBe(true); expect(s.cats[c]).toMatchObject({ at: 'cell', stage: 0, vet: false }); expect(E.nearDone(s)).toBe(1)
    expect(E.seasonIn(s, c)).toBe(s.season)
    s = E.step(s, { type: 'close' })
    expect(E.step(s, { type: 'send', cat: c, pick: 0 })).toBe(s)
    s = { ...s, cats: { ...s.cats, [c]: { ...s.cats[c]!, at: 'hall', spot: 5, stage: 3, vet: true, grew: s.day } } }
    for (const list of [E.readyCats(s), E.cafeCats(s), E.postCats(s)]) expect(list).not.toContain(c)
    expect(E.finished({ ...s, cats: Object.fromEntries(Object.entries(s.cats).map(([k, l]) => [k, isExtra(k) ? l : { ...l, at: 'home', family: 'noda' }])) as E.Loop['cats'] })).toBe(false)
    for (const pick of [0, 1] as const) {
      const t = E.step(s, { type: 'send', cat: c, pick }), ok = farHomes(c)[pick].ok
      expect([t.cats[c], t.far.at(-1), t.coins - s.coins]).toEqual([undefined, { cat: c, pick, day: s.day, season: s.season }, COINS.adopt])
      expect(E.backers(t) - E.backers(s)).toBe(Number(ok))
      expect(validLoop(JSON.parse(JSON.stringify(t)))).toBe(true)
      const day = E.morning({ ...t, scene: null }, s.day + NEAR.news)
      expect(day.mail.some((m) => m.cat === c && m.text.includes(CATS[c].name) === POOL[c].after.includes(CATS[c].name))).toBe(true)
      expect(day.today.thanks).toBeGreaterThanOrEqual(E.thanksOf(t, ok))
    }
    // 選ばずにいても、仲間が決めてくれる
    const by = E.morning(s, s.day + NEAR.wait).far.at(-1)!
    expect([by.cat, by.by, farHomes(c)[by.pick].ok]).toEqual([c, true, true])
  })
  it('大きくして遊ぶと、助けられる猫が増える。季節ごとに違う猫が来て、行き詰まらない', () => {
    const { s } = play(2, BOTS['考えて使う'], LAST + 1), cats = s.far.map((x) => x.cat)
    expect(cats.length).toBeGreaterThan(40); expect(new Set(cats).size).toBe(cats.length)
    for (const x of s.far) expect(E.seasonIn(s, x.cat as Cat)).toBe(x.season)
    for (let n = 1; n <= LAST; n++) expect(s.far.filter((x) => x.season === n).length).toBeLessThanOrEqual(NEAR.max)
    expect(s.far.some((x) => x.season > FINALE)).toBe(true); expect(validLoop(s)).toBe(true)
  }, 300_000)
  it('前の版の記録には、だれも送り出していないところから続く', () => {
    const { far: _, ...old } = start
    expect(withTeam(old as E.Loop).far).toEqual([])
  })
})

describe('足りない朝と、借りたお金', () => {
  it('夏からは、足りない家賃と維持を、後で返す。猫のごはんは、町の人が出す', () => {
    const s = { ...start, coins: 0, letters: [], grant: null, bank: null, cats: Object.fromEntries(Object.entries(start.cats).filter(([, l]) => l!.at === 'home')) } as E.Loop, t = E.morning(s, s.day + 1)
    const due = COINS.rent + E.keepOf(s), gift = E.giftOf(s)
    expect(t.today.loan).toBe(Math.max(0, due - gift)); expect(t.debt).toBe(t.today.loan! + (t.today.back ?? 0))
    expect(E.morning({ ...s, debt: LOAN.max }, s.day + 1).today.loan).toBeUndefined()
  })
  it('町の人から借りると、お礼を足して返す', () => {
    const s: E.Loop = { ...start, phase: 'end', coins: 0, bank: null, debt: 0 }, t = E.step(s, { type: 'season' }), lend = E.lentNow(s)
    expect([t.book.loan, t.debt]).toEqual([lend, lend + E.giftFor(lend) + (t.today.back ?? 0)]); expect(E.giftFor(lend)).toBeGreaterThan(0)
  })
})
