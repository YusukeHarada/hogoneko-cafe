import { describe, expect, it } from 'vitest'
import { COINS, LOAN, SHOP, SHOP_IDS, TURNS, WAY_IDS } from '../src/loop/data.ts'
import * as E from '../src/loop/engine.ts'
import { validLoop, withTeam } from '../src/loop/save.ts'
import { BOTS, play } from './econ.play.ts'

const end = (coins: number): E.Loop => ({ ...E.newLoop(5), phase: 'end', coins, debt: 0 })
const summer = (coins: number) => E.openCafe(end(coins), [])

describe('お金と、施設と、腕前', () => {
  it('季節の支度にお金がいる。足りない分は借りて、必ず進める', () => {
    const cost = E.nextPrep(end(0)), rich = summer(cost + 100), poor = summer(0)
    expect(cost).toBeGreaterThan(0)
    expect([rich.season, rich.debt]).toEqual([1, 0])
    expect(poor.season).toBe(1)
    // 次の朝に、少し返してある
    expect(poor.debt).toBe(cost + LOAN.keep - LOAN.back)
    expect(poor.coins).toBeGreaterThan(0)
  })
  it('借りている間は、設備も建物も増やせない。返すと、増やせる', () => {
    const s = { ...summer(0), coins: 300 }
    expect(E.canBuy(s, 'cell')).toBe(false)
    expect(E.canBuild(s, 'cells')).toBe(false)
    const t = E.step(s, { type: 'repay' })
    expect([t.debt, t.coins]).toEqual([0, 300 - s.debt])
    expect(E.canBuy(t, 'cell')).toBe(true)
    expect(E.canBuild(t, 'cells')).toBe(true)
  })
  it('お金がなくても、毎朝が来て、猫は困らず、お金は 0 より下がらない', () => {
    let s: E.Loop = { ...summer(0), coins: 0, debt: 500 }
    for (let i = 0; i < 20; i++) { s = E.morning({ ...s, coins: 0 }, s.day + 1); expect(s.coins).toBeGreaterThanOrEqual(0) }
  })
  it('どの設備にも、段階の数だけ効き目の言葉があり、買うと施設のLvが上がる', () => {
    for (const g of SHOP_IDS) if (g !== 'town') expect(SHOP[g].effect).toHaveLength(SHOP[g].prices.length + 1)
    let s: E.Loop = { ...summer(500), coins: 9999, debt: 0 }
    const was = { food: E.foodOf(s), fee: E.fee(s), gift: E.giftOf(s), tea: E.teaOf(s, 100, true) }
    for (const g of SHOP_IDS) while (g !== 'town' && E.canBuy(s, g)) { const lv = E.siteLevel(s); s = E.step(s, { type: 'buy', what: g }); expect(E.siteLevel(s)).toBe(lv + 1) }
    expect(E.foodOf(s)).toBeLessThan(was.food)
    expect(E.fee(s)).toBeLessThan(was.fee)
    expect(E.giftOf(s)).toBeGreaterThan(was.gift)
    expect(E.teaOf(s, 100, true)).toBeGreaterThan(was.tea)
    // 帳面と、財布が合う
    expect(Object.values(s.today).reduce((a, b) => a + b, 0)).toBe(s.coins - 9999 + (Object.values(summer(500).today).reduce((a, b) => a + b, 0)))
  })
  it('一度で合う過ごし方を選ぶと、自分の腕前が早く上がる', () => {
    const s0 = E.newLoop(5), s = E.step(s0, { type: 'begin', who: [] }), cat = E.stayCats(s).find((c) => s.cats[c]!.stage < 3)!, right = TURNS[cat][s.cats[cat]!.stage].way, wrong = WAY_IDS.find((w) => w !== right)!
    const once = E.step(E.step(s, { type: 'stay', cat }), { type: 'way', way: right })
    expect(once.me.care).toBe(2)
    const miss = E.step(E.step(s, { type: 'stay', cat }), { type: 'way', way: wrong })
    expect(miss.me.care).toBe(0)
  })
  it('カフェでは、暮らしの合う猫に会えた組ほど、お茶代が増える', () => {
    const s = summer(100)
    expect(E.teaOf(s, 100, true)).toBeGreaterThan(E.teaOf(s, 100, false))
    expect(E.teaOf(s, 150, true)).toBeGreaterThan(E.teaOf(s, 40, true))
    expect(COINS.suit).toBeGreaterThan(COINS.guest)
  })
  it('前の記録にも、足りない項目を足して続ける', () => {
    const { me: _, debt: __, today: ___, book: ____, ...old } = summer(100), { stock: _____, seat: ______, ...goods } = old.goods, s = withTeam({ ...old, goods } as unknown as E.Loop)
    expect(validLoop(s)).toBe(true)
    expect([s.debt, s.goods.stock, s.me.care]).toEqual([0, 0, 0])
  })
  it('お金を使って考えて遊ぶと、施設も手元のお金も、適当に遊ぶ時より育つ', () => {
    const sum = (name: string) => { const all = Array.from({ length: 24 }, (_, i) => play(i + 1, BOTS[name], 5).rows[4]); return { days: all.reduce((a, r) => a + r.days, 0), site: all.reduce((a, r) => a + r.site, 0), worth: all.reduce((a, r) => a + r.coins + r.site * 40, 0) } }
    const think = sum('考えて使う'), rough = sum('適当に使う'), idle = sum('適当で使わない')
    expect(think.days).toBeLessThan(rough.days)
    expect(think.worth).toBeGreaterThan(rough.worth)
    expect(rough.site).toBeGreaterThan(idle.site)
    expect(rough.days).toBeLessThan(idle.days)
  })
})
