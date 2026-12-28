import { describe, expect, it } from 'vitest'
import { COINS, LOAN, SHOP, SHOP_IDS, TURNS, WAY_IDS } from '../src/loop/data.ts'
import { BUILD } from '../src/loop/staff.ts'
import { HANDY } from '../src/loop/funds.ts'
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
    // 次の朝に、手元にある分だけ返してある
    expect(poor.debt).toBe(cost + LOAN.keep + E.giftFor(cost + LOAN.keep) + (poor.today.back ?? 0))
    expect(poor.coins).toBeGreaterThanOrEqual(0)
  })
  it('借りている間に増やせるのは、町の人が手伝ってくれる一つだけ。返すと、また増やせる', () => {
    const s = { ...summer(0), coins: 300 }, one = E.step(s, { type: 'buy', what: 'cell' }), site = E.step(s, { type: 'build', what: 'cells' })
    // 借りがあっても、一つは三割引きで頼める
    expect([one.goods.cell, 300 - one.coins, one.debt]).toEqual([1, Math.round(SHOP.cell.prices[0] * (1 - HANDY.off)), s.debt])
    expect([site.site.now?.what, 300 - site.coins]).toEqual(['cells', Math.round(BUILD.cells.prices[0] * (1 - HANDY.off))])
    // 設備と建物を合わせて、季節に一つ
    for (const x of [one, site]) { expect(E.handy(x)).toBe(false); for (const g of SHOP_IDS) if (g !== 'town') expect(E.step(x, { type: 'buy', what: g })).toBe(x); expect(E.canBuild(x, 'cells')).toBe(false) }
    // 返すと、もとの値段で増やせる
    const t = E.step(one, { type: 'repay' })
    expect([t.debt, t.coins]).toEqual([0, one.coins - s.debt])
    expect([E.canBuy(t, 'cell'), E.priceOf(t, 'cell'), E.canBuild(t, 'cells')]).toEqual([true, SHOP.cell.prices[1], true])
    // 次の季節には、また手伝ってもらえる
    expect(E.handy(E.step({ ...one, phase: 'end' }, { type: 'season' }))).toBe(true)
    // お給料の分は、手元に残る
    const few = E.step({ ...s, coins: LOAN.keep + 4 }, { type: 'repay' })
    expect([few.debt, few.coins]).toEqual([s.debt - 4, LOAN.keep])
  })
  it('春と、町の猫の手術には、手伝いの割引きがない', () => {
    const spring = E.newLoop(1), fall = { ...summer(500), season: 3 }
    expect([E.handy(spring), E.priceOf(spring, 'cell')]).toEqual([false, SHOP.cell.prices[0]])
    const t = E.step(fall, { type: 'buy', what: 'town' })
    expect([E.priceOf(fall, 'town'), t.goods.town, E.handy(t)]).toEqual([SHOP.town.prices[0], 1, true])
  })
  it('お金を使う遊び方なら、夏からのどの季節にも、施設が一つは大きくなる', () => {
    for (const bot of ['考えて使う', '適当に使う'] as const) for (let i = 1; i <= 4; i++) { const { rows } = play(i, BOTS[bot], 5); rows.slice(1).forEach((r, j) => expect(r.site).toBeGreaterThan(rows[j].site)) }
  })
  it('手伝いのことが書いていない前の記録も、壊れた記録も、見分けられる', () => {
    const s = summer(0)
    expect([validLoop(s), validLoop({ ...s, hand: 1 }), validLoop({ ...s, hand: 'x' as unknown as number })]).toEqual([true, true, false])
  })
  it('お金がなくても、毎朝が来て、猫は困らず、お金は 0 より下がらない', () => {
    let s: E.Loop = { ...summer(0), coins: 0, debt: 500 }
    for (let i = 0; i < 20; i++) { s = E.morning({ ...s, coins: 0 }, s.day + 1); expect(s.coins).toBeGreaterThanOrEqual(0) }
  })
  it('どの設備にも、段階の数だけ効き目の言葉があり、買うと施設のLvが上がる', () => {
    for (const g of SHOP_IDS) if (g !== 'town') { const all = SHOP[g].prices.concat(0).map((_, n) => E.effectOf(summer(0), g, n)); expect(all.every(Boolean)).toBe(true); expect(new Set(all).size).toBe(all.length) }
    let s: E.Loop = { ...summer(500), coins: 9999, debt: 0 }
    const was = { food: E.foodOf(s), fee: E.fee(s), gift: E.giftOf(s), tea: E.teaOf(s, 100, true) }
    for (const g of SHOP_IDS) while (g !== 'town' && E.canBuy(s, g)) { const lv = E.siteLevel(s); s = E.step(s, { type: 'buy', what: g }); expect(E.siteLevel(s)).toBe(lv + 1) }
    expect(E.foodOf(s)).toBeLessThan(was.food)
    expect(E.fee(s)).toBeLessThan(was.fee)
    // 寄付は、設備ではなく、支え手の人数で増える
    expect(E.giftOf(s)).toBe(was.gift)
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
  it('お金がなくても検査は止まらず、足りない分は、町の人が持ち寄る', () => {
    const s0 = E.step(E.newLoop(5), { type: 'begin', who: [] }), cat = E.stayCats(s0)[0], s: E.Loop = { ...s0, coins: 3, cats: { ...s0.cats, [cat]: { ...s0.cats[cat]!, at: 'cell', vet: false } } }
    const t = E.step(s, { type: 'vet' })
    expect([t.scene?.k, t.cats[cat]!.vet, t.coins]).toEqual(['vet', true, 0])
    expect(t.today).toMatchObject({ vet: -E.fee(s), help: E.fee(s) - 3 })
  })
  it('開店のお祝いで、買ってある寝床が元に戻らない', () => {
    for (const [den, to] of [[0, 1], [1, 2], [2, 2]]) expect(E.openCafe({ ...end(100), goods: { ...end(100).goods, den } }, ['many']).goods.den).toBe(to)
  })
  it('腕前が上がっても、一歩近づいたことが、画面に出る', () => {
    const s0 = E.step(E.newLoop(5), { type: 'begin', who: [] }), s = { ...s0, me: { ...s0.me, care: 70 } }, cat = E.stayCats(s).find((c) => s.cats[c]!.stage < 3)!
    const t = E.step(E.step(s, { type: 'stay', cat }), { type: 'way', way: TURNS[cat][s.cats[cat]!.stage].way })
    expect(t.scene).toMatchObject({ k: 'stay', near: true })
    expect(t.cats[cat]!.step).toBe(t.day)
  })
  it('支度に足りる時は借りず、借りた分は帳面に出る', () => {
    const cost = E.nextPrep(end(0))
    expect(summer(cost).debt).toBe(0)
    expect(summer(cost - 1).book.loan).toBe(1 + LOAN.keep)
  })
  it('前の版で終えた季節のお礼と、次の支度のお金が、一度だけ入る', () => {
    const { me: _, debt: __, today: ___, book: ____, ...old } = end(10), s = withTeam(old as unknown as E.Loop)
    expect(s.coins).toBe(10 + E.lentPay(end(10)) + E.nextPrep(end(10)))
    expect(withTeam(s).coins).toBe(s.coins)
    expect(validLoop({ ...s, me: { ...s.me, care: -1 } })).toBe(false)
    expect(validLoop({ ...s, goods: { ...s.goods, seat: 99 } })).toBe(false)
  })
  it('お金を使って考えて遊ぶと、施設も手元のお金も、適当に遊ぶ時より育つ', () => {
    const sum = (name: string) => { const all = Array.from({ length: 24 }, (_, i) => play(i + 1, BOTS[name], 5).rows[4]); return { days: all.reduce((a, r) => a + r.days, 0), site: all.reduce((a, r) => a + r.site, 0), worth: all.reduce((a, r) => a + r.coins + r.site * 40, 0) } }
    const think = sum('考えて使う'), rough = sum('適当に使う'), idle = sum('適当で使わない')
    expect(think.days).toBeLessThan(rough.days)
    expect(think.worth).toBeGreaterThan(rough.worth)
    expect(rough.site).toBeGreaterThan(idle.site)
    expect(rough.days).toBeLessThan(idle.days)
  }, 300_000)
})
