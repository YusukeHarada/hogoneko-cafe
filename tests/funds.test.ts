import { describe, expect, it } from 'vitest'
import { CAT_IDS, COINS } from '../src/loop/data.ts'
import * as E from '../src/loop/engine.ts'
import { AID, BACKERS, GRANT, LATE, SHARES, WARE, WARE_IDS } from '../src/loop/funds.ts'
import { validLoop, withTeam } from '../src/loop/save.ts'
import { BOTS, play } from './econ.play.ts'

/** 自動プレイの、ある季節の朝と、季節の終わり */
const mornings: Record<number, E.Loop> = {}, ends: Record<number, E.Loop> = {}
play(3, BOTS['考えて使わない'], 6, (s) => { if (s.phase === 'end') ends[s.season] = s; else if (!s.scene && !s.used && E.dayOf(s).n >= 6) mornings[s.season] ??= s })
const rich = (n: number): E.Loop => ({ ...mornings[n], coins: 1000, debt: 0 })
const make = (s: E.Loop, what: (typeof WARE_IDS)[number]) => E.step(s, { type: 'ware', what })

describe('お金の集め方', () => {
  it('医療費は、猫ごとに違い、設備で軽くなる', () => {
    const s = rich(1), well = CAT_IDS.find((c) => !E.sick(c))!, ill = CAT_IDS.find((c) => E.sick(c))!
    expect(E.billOf(s, well)).toBe(COINS.vet)
    expect(E.billOf(s, ill)).toBe(COINS.vet + COINS.treat)
    expect(E.billOf({ ...s, goods: { ...s.goods, fund: 3 } }, ill)).toBeLessThan(E.billOf(s, ill))
    // いちばん軽くしても、ただにはならない
    const best = { ...s, goods: { ...s.goods, fund: 3 }, site: { ...s.site, built: { ...s.site.built, clinic: 3 } } }
    expect(Math.min(E.fee(best), E.treatOf(best))).toBeGreaterThan(0)
  })
  it('グッズは一度に一種類。来た組が買い、残りは次の季節へ続く', () => {
    const s = rich(1), t = make(s, 'card')
    expect([t.coins, t.ware]).toEqual([1000 - WARE.card.cost, { k: 'card', left: WARE.card.stock }])
    expect(make(t, 'towel')).toBe(t)
    expect(make({ ...s, coins: WARE.card.cost - 1 }, 'card').ware).toBeNull()
    // カレンダーは、秋と冬だけ
    expect(make(s, 'calendar')).toBe(s)
    expect(make(rich(2), 'calendar').ware?.k).toBe('calendar')
    // 売り切れば、必ず作るお金より多く戻る
    for (const w of WARE_IDS) expect(WARE[w].stock * WARE[w].price).toBeGreaterThan(WARE[w].cost)
  })
  it('グッズの売り上げは、売れた数と合い、売り切れると次を作れる', () => {
    let sold = 0, out = 0
    play(5, BOTS['考えて使う'], 8, (() => { let was: E.Loop | undefined; return (s: E.Loop) => {
      if (was?.ware && s.season === was.season && s.book.ware !== was.book.ware) { const n = was.ware.left - (s.ware?.left ?? 0); if (s.ware?.k === was.ware.k || !s.ware) { expect((s.book.ware ?? 0) - (was.book.ware ?? 0)).toBe(n * WARE[was.ware.k].price); sold += n; if (!s.ware) out++ } }
      was = s
    } })())
    expect(sold).toBeGreaterThan(20)
    expect(out).toBeGreaterThan(0)
  })
  it('助成金は、払った医療費の半分までで、書類を書いた後から届く。一つの季節に一度', () => {
    const s: E.Loop = { ...rich(1), grant: null, book: { ...rich(1).book, vet: -80 } }
    expect(E.grantOf(s)).toBe(40)
    expect(E.grantOf({ ...s, book: { vet: -500 } })).toBe(GRANT.max)
    expect([E.grantOf({ ...s, book: { vet: -10 } }), E.grantOf({ ...s, season: 0 })]).toEqual([0, 0])
    const t = E.step(s, { type: 'grant' })
    expect(t.grant).toEqual({ season: 1, day: s.day + GRANT.days, coins: 40 })
    expect([t.coins, E.grantOf(t), t.used > s.used || t.phase !== s.phase]).toEqual([s.coins, 0, true])
    const got = E.morning(t, s.day + GRANT.days)
    expect([got.today.grant, got.grant?.coins, E.grantOf(got)]).toEqual([40, 0, 0])
  })
  it('支え手が増えると、毎朝の寄付が増える。猫の家族は、一年たつと数えない', () => {
    const s = rich(5)
    expect(E.giftOf(s)).toBe(COINS.gift + Math.floor(E.backers(s) / BACKERS.per))
    expect(E.backers({ ...s, aid: [5] })).toBe(E.backers(s) + BACKERS.aid)
    expect(E.backers({ ...s, aid: [0] })).toBe(E.backers(s))
  })
  it('隣の町の治療は、二年目から、一つの季節に一度。借りている間は送れない', () => {
    const s = { ...rich(5), aid: [] as number[] }
    const t = E.step(s, { type: 'aid' })
    expect([t.coins, t.aid, E.aidCost(t)]).toEqual([1000 - AID.price, [5], AID.price + AID.more])
    for (const x of [t, { ...s, debt: 1 }, { ...s, season: 3 }]) expect(E.step(x, { type: 'aid' })).toBe(x)
  })
  it('内訳には、出入りの全部が、一度ずつ入る', () => {
    const all = [...SHARES.in, ...SHARES.out].flatMap((x) => x.of)
    expect(new Set(all).size).toBe(all.length)
    expect(Object.keys(ends)).toHaveLength(6)
    const used = Object.values(ends).flatMap((s) => Object.keys(s.book))
    for (const k of used) if (!['made', 'loan', 'back'].includes(k)) expect(all).toContain(k)
  })
  it('前の記録も、新しい記録も読める', () => {
    const { ware: _w, grant: _g, aid: _a, folk: _f, ...old } = rich(3)
    expect(validLoop(withTeam(old as E.Loop))).toBe(true)
    const s = { ...make(rich(3), 'towel'), aid: [4] }
    expect(JSON.stringify(withTeam(JSON.parse(JSON.stringify(s))))).toBe(JSON.stringify(s))
    expect(validLoop({ ...s, ware: { k: 'x', left: 1 } } as unknown as E.Loop)).toBe(false)
  })
})

describe('医療費が足りない時', () => {
  const s: E.Loop = { ...Object.values(mornings)[1], coins: 0, debt: 0, today: {} }, cat = CAT_IDS.find((c) => s.cats[c]?.at === 'home')!
  const ask = (x: E.Loop): E.Loop => E.step({ ...x, cats: { ...x.cats, [cat]: { ...x.cats[cat]!, at: 'cell', vet: false, family: undefined } } }, { type: 'vet' })
  it('夏からは、病院が決まった額まで待ってくれて、その先は町の人が持ち寄る。治療は、必ず受けられる', () => {
    const t = ask(s), cost = -t.today.vet!
    expect([t.cats[cat]!.vet, t.coins, t.debt]).toEqual([true, 0, cost])
    const u = ask({ ...s, debt: LATE.max - 5 })
    expect([u.cats[cat]!.vet, u.coins, u.debt, u.today.help]).toEqual([true, 0, LATE.max, cost - 5])
    const first = ask({ ...s, season: 0 })
    expect([first.debt, first.today.help]).toEqual([0, cost])
  })
  it('適当に遊んでも、借りたお金は増え続けない', () => {
    for (let i = 1; i <= 4; i++) for (const b of ['適当に使う', '適当で使わない'] as const) for (const r of play(i, BOTS[b], 9).rows) expect(r.debt).toBeLessThanOrEqual(LATE.max + 140)
  })
})
