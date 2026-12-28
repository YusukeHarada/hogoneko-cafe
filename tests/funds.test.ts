import { describe, expect, it } from 'vitest'
import { CAT_IDS, COINS, LAST, LOAN } from '../src/loop/data.ts'
import { BUILD } from '../src/loop/staff.ts'
import * as E from '../src/loop/engine.ts'
import { AID, BACKERS, GRANT, LATE, LEND, SHARES, WARE, WARE_IDS } from '../src/loop/funds.ts'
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
    const best = { ...s, goods: { ...s.goods, fund: 3 }, site: { ...s.site, built: { ...s.site.built, clinic: BUILD.clinic.prices.length } } }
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
    for (const seed of [5, 6]) play(seed, BOTS['考えて使う'], 8, (() => { let was: E.Loop | undefined; return (s: E.Loop) => {
      if (was?.ware && s.season === was.season && s.book.ware !== was.book.ware) { const again = s.book.make !== was.book.make /* 見ていない間に売り切れて、次を作った */, n = was.ware.left - (s.ware?.left ?? 0) + (again && s.ware ? WARE[s.ware.k].stock : 0); if (s.ware?.k === was.ware.k || !s.ware) { expect((s.book.ware ?? 0) - (was.book.ware ?? 0)).toBe(n * WARE[was.ware.k].price); sold += n; if (!s.ware) out++ } }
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
    for (const k of used) if (!['made', 'loan', 'back', 'bank'].includes(k)) expect(all).toContain(k)
  })
  it('前の記録も、新しい記録も読める', () => {
    const { ware: _w, grant: _g, aid: _a, bank: _b, folk: _f, ...old } = rich(3)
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

describe('大きくするお金と、融資', () => {
  const s: E.Loop = { ...rich(5), bank: null, aid: [2, 3, 4, 5], coins: 30 }
  it('部屋や建物を増やすほど、毎朝の維持のお金が増える。はじめの十日は、待ってもらう', () => {
    const big: E.Loop = { ...s, goods: { ...s.goods, cell: 2, hall: 1 }, site: { ...s.site, built: { cells: 1, clinic: 1, staff: 2, branch: 1 }, plan: { garden: { n: 3, way: 0 }, annex: { n: 1, way: null }, desk: { n: 0, way: null } } } }
    expect([E.keepOf(s), E.keepOf(big)]).toEqual([0, 3 + 14 + 4])
    expect(E.keepOf({ ...big, season: 0, day: 5 })).toBe(0)
    expect(E.morning({ ...big, coins: 500 }, big.day + 1).today.keep).toBe(-21)
  })
  it('融資は一度に一つ。五日後に届き、季節が変わるたびに四回で返す', () => {
    const size = 1, { coins, per } = LEND.plans[size]
    expect(E.canLend(s, size)).toBe(true)
    let t = E.step(s, { type: 'lend', size })
    expect([t.coins, t.bank, E.canLend(t, 0)]).toEqual([30, { day: s.day + LEND.days, coins, per, left: LEND.times }, false])
    expect(E.morning(t, s.day + LEND.days - 1).today.bank).toBeUndefined()
    t = E.morning(t, s.day + LEND.days)
    expect([t.today.bank, t.bank?.coins]).toEqual([coins, 0])
    // この朝に先生が寄ると、医療費の支払いを待ってもらうことがある。ここでは、融資だけを見る
    t = { ...t, debt: 0 }
    // 返している間も、設備と建物は増やせる
    expect(E.canBuild({ ...t, coins: 1000, phase: 'day', scene: null }, 'cells')).toBe(true)
    for (let left = LEND.times - 1; left >= 0; left--) {
      const was: E.Loop = { ...t, phase: 'end', coins: 1000 }
      t = E.step(was, { type: 'season' })
      expect([t.book.dues, t.book.prep, t.bank?.left ?? 0, t.debt]).toEqual([-per, -E.nextPrep(was), left, 0])
    }
    expect(t.bank).toBeNull()
  })
  it('届く前に季節が変わっても、融資は消えない。返済が足りない分は、町の人から借りる', () => {
    const t = E.step({ ...E.step(s, { type: 'lend', size: 0 }), phase: 'end', coins: 0 }, { type: 'season' }), need = E.nextPrep(s) + LEND.plans[0].per
    expect([t.book.bank, t.bank?.coins, t.bank?.left]).toEqual([100, 0, 3])
    expect(need).toBeGreaterThan(100)
    expect(t.book.loan).toBe(need - 100 + LOAN.keep)
  })
  it('支え手が足りない時、ほかに借りがある時、返し終わる季節がない時は、頼めない', () => {
    const none: E.Loop = { ...s, aid: [], cats: {}, civic: { ...s.civic, chose: Object.fromEntries(Object.keys(s.civic.chose).map((a) => [a, []])) as unknown as E.Loop['civic']['chose'] } }
    for (const x of [none, { ...s, debt: 1 }, { ...s, season: LEND.from - 1 }, { ...s, season: LAST - LEND.times + 1 }, { ...s, scene: null, phase: 'end' as const }]) expect(E.canLend(x, 0)).toBe(false)
    expect(LEND.plans.every((p) => p.per * LEND.times > p.coins)).toBe(true)
  })
  it('融資を使っても行き詰まらず、最後の季節までに返し終わる', () => {
    for (let i = 1; i <= 3; i++) for (const b of ['考えて融資も使う', '適当に融資も使う'] as const) { const { s: x, rows } = play(i, BOTS[b], LAST + 1); expect([rows.length, x.bank]).toEqual([LAST + 1, null]); for (const r of rows) expect(r.debt).toBeLessThanOrEqual(LATE.max + 250) }
  }, 300_000)
})

describe('レビューで直したこと', () => {
  it('何もしないで過ごしても、借りるお金には上限がある。その先は、町の人が持ち寄る', () => {
    let s = E.step(E.newLoop(3), { type: 'begin', who: [] }), top = 0
    for (let i = 0; i < 20000 && !(s.phase === 'end' && s.season === LAST); i++) {
      s = s.phase === 'end' ? (s.season ? E.step(s, { type: 'season' }) : E.openCafe(s, [])) : s.scene ? E.step(s, { type: 'close' }) : s.phase === 'evening' ? (E.formalOf(s) ? E.step(s, { type: 'formal', yes: !E.unsettled(s.cats[E.formalOf(s)!]!) }) : E.step(s, { type: 'next' })) : E.step(s, { type: 'rest', all: true })
      top = Math.max(top, s.debt)
      if (s.debt > LOAN.max || s.coins < 0) throw new Error(`季節${s.season}で、借りが${s.debt}、手元が${s.coins}`)
    }
    expect([s.phase, s.season, validLoop(s)]).toEqual(['end', LAST, true])
    expect(top).toBeGreaterThan(LOAN.keep)
  })
  it('掲示の手紙は、慣れる日が二日ずれても、順番を飛ばさない', () => {
    const base = Object.keys(mornings).map((n) => rich(+n)).find((x) => E.readyCats(x).length)!, c = E.readyCats(base)[0]
    expect(c).toBeDefined()
    const late = (grew: number): E.Loop => ({ ...base, letters: [], later: [], cats: { ...base.cats, [c]: { ...base.cats[c]!, stage: 3, photo: false, wrote: undefined, grew } } })
    const got = (s: E.Loop) => E.morning(s, s.day + 1).letters.some((l) => l.cat === c)
    expect(got(late(base.day))).toBe(false)
    // 四日の間が過ぎていれば、ちょうどの日でも、過ぎた日でも届く
    expect([2, 3, 4, 5, 6].map((n) => got(late(base.day - n)))).toEqual([true, true, true, true, true])
    const t = E.morning(late(base.day - 5), base.day + 1)
    expect(t.cats[c]!.wrote).toBe(base.day + 1)
  })
  it('助成金は、町の人が出してくれた医療費を数えず、審査の途中で季節が終わっても届く', () => {
    const s: E.Loop = { ...rich(1), grant: null, book: { vet: -100 } }
    expect([E.grantOf(s), E.grantOf({ ...s, given: 40 }), E.grantOf({ ...s, given: 90 })]).toEqual([50, 30, 0])
    const last: E.Loop = { ...ends[5], phase: 'evening', coins: 10, book: {}, grant: { season: 5, day: ends[5].day + 3, coins: 40 } }, t = E.step(last, { type: 'next' })
    expect([t.phase, t.book.grant, t.grant?.coins]).toEqual(['end', 40, 0])
  })
  it('次の季節の見込みは、届く前の融資も数える', () => {
    const s: E.Loop = { ...ends[5], coins: 5, debt: 0, bank: { day: ends[5].day + 3, coins: 300, per: 84, left: 4 } }
    expect([E.readyCoins(s), E.shortOf(s), E.lentNow(s)]).toEqual([305, 0, 0])
    expect(E.lentNow({ ...s, coins: 0, bank: null, debt: LOAN.max })).toBe(0)
  })
})
