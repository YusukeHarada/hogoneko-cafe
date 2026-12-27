import { describe, expect, it } from 'vitest'
import { BACK, TURNS } from '../src/loop/data.ts'
import * as E from '../src/loop/engine.ts'
import { PLAN, PLAN_COST, PLAN_DAYS, PLAN_FROM, PLAN_IDS, PLAN_NEWSDAY, type Plan } from '../src/loop/plans.ts'
import { validLoop, withTeam } from '../src/loop/save.ts'
import { BOTS, play } from './econ.play.ts'

/** 三年目の春の、ある朝 */
const spring = ((): E.Loop => { let hit: E.Loop | undefined; play(3, BOTS['考えて使わない'], PLAN_FROM + 1, (s) => { if (!hit && s.season === PLAN_FROM && E.dayOf(s).n === 6) hit = s }); return { ...hit!, coins: 5000, debt: 0 } })()
const having = (s: E.Loop, p: Plan, n: number, way: 0 | 1 | null = null): E.Loop => ({ ...s, site: { ...s.site, plan: { ...s.site.plan, [p]: { n, way } } } })
const order = (s: E.Loop, p: Plan, way?: 0 | 1): E.Loop => E.step(s, { type: 'plan', what: p, way })
const built = (s: E.Loop): E.Loop => E.morning(s, s.site.now!.until)

describe('三年目からの、大きな計画', () => {
  it('三年目の春から、一度に一つ、形を選んで三段階まで育つ', () => {
    expect(order({ ...spring, season: PLAN_FROM - 1 }, 'garden').site.now).toBeNull()
    expect(order({ ...spring, coins: PLAN_COST[0] - 1 }, 'garden').site.now).toBeNull()
    expect(order({ ...spring, debt: 1 }, 'garden').site.now).toBeNull()
    for (const p of PLAN_IDS) for (const way of [0, 1] as const) {
      let s = order(spring, p)
      expect([s.coins, s.site.now]).toEqual([5000 - PLAN_COST[0], { what: p, until: s.day + PLAN_DAYS }])
      expect([order(s, p), PLAN_IDS.some((x) => E.canPlan(s, x)), E.sites(s)]).toEqual([s, false, []])
      s = built(s)
      expect([s.site.plan[p], s.site.fresh, E.madeOf(s, p).done]).toEqual([{ n: 1, way: null }, p, PLAN[p].done])
      expect(order(s, p)).toBe(s)
      s = built(order(s, p, way))
      expect([s.site.plan[p], E.madeOf(s, p).done, E.planOf(s, p, way), E.planOf(s, p, way ? 0 : 1)]).toEqual([{ n: 2, way }, PLAN[p].ways[way].done[0], 1, 0])
      // 選んだ形は、後から変わらない
      s = built(order(s, p, way ? 0 : 1))
      expect([s.site.plan[p], E.madeOf(s, p).done, E.planPrice(s, p)]).toEqual([{ n: 3, way }, PLAN[p].ways[way].done[1], null])
      expect([validLoop(s), E.siteLevel(s) - E.siteLevel(spring)]).toEqual([true, 3])
    }
  })
  it('前の記録にも、計画の場所を足して続ける。おかしな記録は読まない', () => {
    const { plan: _, ...site } = spring.site
    expect(withTeam({ ...spring, site } as unknown as E.Loop).site.plan).toEqual(E.noSite().plan)
    for (const bad of [{ n: 4, way: 0 }, { n: 2, way: null }, { n: 1, way: 2 }]) expect(validLoop({ ...spring, site: { ...spring.site, plan: { ...spring.site.plan, desk: bad as never } } })).toBe(false)
  })
  const cat = E.catsAt(spring, 'home')[0], put = (s: E.Loop, to: Partial<E.Life>): E.Loop => ({ ...s, cats: { ...s.cats, [cat]: { ...s.cats[cat]!, family: undefined, since: s.day, came: s.day, grew: s.day, tried: [], calm: 0, ...to } } })
  it('庭：カフェの次の朝に疲れが取れ、渡り板は写真を、隠れ場所は落ち着きを増やす', () => {
    const next = (s: E.Loop) => E.morning(s, s.day + 1), out = put(spring, { at: 'hall', stage: 3, rest: -1, vet: true })
    expect([next(out), next(having(out, 'garden', 1))].map((s) => E.tired(s, cat))).toEqual([true, false])
    const shy = put(spring, { at: 'hall', stage: 1 })
    expect([0, 2, 3].map((n) => next(having(shy, 'garden', n, n ? 1 : null)).cats[cat]!.calm)).toEqual([0, 25, 50])
    const alone = { ...put(spring, { at: 'hall', stage: 3, rest: 1, vet: true, photo: false }), letters: [], later: [] }, letters = (s: E.Loop) => E.morning(s, s.day + 1).letters.filter((l) => l.cat === cat).length
    expect(letters(having(alone, 'garden', 3, 0))).toBeGreaterThanOrEqual(letters(alone))
  })
  it('離れ：迎えた日と夜に落ち着き、見守りの窓は、もう一匹も近づける', () => {
    const cell = put(spring, { at: 'cell', stage: 0 }), night = (n: number) => E.morning(having(cell, 'annex', n, 0), cell.day + 1).cats[cat]!
    const pct = (l: E.Life) => (l.calm ?? 0) + (cell.day - l.grew) * 100
    expect(E.catsAt(cell, 'cell').filter((c) => cell.cats[c]!.stage === 0)).toContain(cat)
    expect([2, 3].map((n) => pct(night(n)))).toEqual([50, 100])
    const wait = { ...put(spring, { at: 'wait', stage: 0 }) }, fetched = (s: E.Loop) => E.step({ ...s, scene: null, used: 0, phase: 'day' }, { type: 'fetch', cat }).cats[cat]!
    expect(pct(fetched(having(wait, 'annex', 1))) - pct(fetched(wait))).toBe(50)
    const [a, b] = E.catsAt(spring, 'home').slice(0, 2), two: E.Loop = { ...spring, cats: { ...Object.fromEntries(Object.entries(spring.cats).map(([c, l]) => [c, l!.at === 'cell' || l!.at === 'hall' ? { ...l!, stage: 3 } : l])) as E.Loop['cats'], [a]: { ...put(spring, {}).cats[a]!, at: 'cell', stage: 0, spot: 0, calm: 0, tried: [] }, [b]: { ...spring.cats[b]!, family: undefined, at: 'cell', stage: 0, spot: 1, grew: spring.day, calm: 0, tried: [] } } }
    const near = (n: number) => E.step(E.step({ ...having(two, 'annex', n, 1), scene: null, used: 0 }, { type: 'stay', cat: a }), { type: 'way', way: TURNS[a][0].way }).cats[b]!
    expect([2, 3].map((n) => pct(near(n)))).toEqual([50, 100])
  })
  it('相談室：一日のはじめの面会は、時間がたたない。支度の手伝いで、早く戻る', () => {
    const ready = put(spring, { at: 'hall', stage: 3, rest: 1, vet: true }), family = E.catsAt(spring, 'home').map((c) => spring.cats[c]!.family!)[0]
    const met = (s: E.Loop) => E.step(E.step(E.step(s, { type: 'meet', index: 0 }), { type: 'reply', yes: false }), { type: 'close' })
    const s: E.Loop = { ...ready, used: 0, scene: null, letters: [{ family, cat, day: ready.day, again: true }, { family, cat, day: ready.day - 1, again: true }] }
    expect(met(s).used).toBe(1)
    const one = met(having(s, 'desk', 1))
    expect([one.used, one.letters.length > 0, met(one).used]).toEqual([0, true, 1])
    const back = (n: number) => { const later = [{ family, cat, day: ready.day + BACK, again: true as const }], full: E.Loop = having({ ...ready, letters: [], later }, 'desk', n, n ? 1 : null); return Array.from({ length: BACK }, (_, i) => i + 1).find((d) => E.morning(full, ready.day + d).later.length === 0)! }
    expect(back(2)).toBeLessThanOrEqual(3)
    expect(back(3)).toBe(2)
  })
  it('仕上がった計画からは、季節ごとに知らせが届く', () => {
    const p = 'desk', s = having({ ...spring, civic: { ...spring.civic, echo: null } }, p, 3, 0)
    expect(E.morning(s, s.starts[s.season] + PLAN_NEWSDAY[p] - 1).civic.news).toBe(PLAN[p].news[s.season % PLAN[p].news.length])
  })
})
