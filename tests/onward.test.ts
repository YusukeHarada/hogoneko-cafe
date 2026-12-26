// 秋の後も、施設を続ける
import { describe, expect, it } from 'vitest'
import { newGame, step as stepGame } from '../src/game/engine.ts'
import { newLater } from '../src/game/chapters.ts'
import { parseSave } from '../src/game/save.ts'
import type { GameState } from '../src/game/state.ts'
import { CATS, FAMILIES, FAMILY_IDS, FINALE, HOME, LAST, WAY_IDS, type Cat } from '../src/loop/data.ts'
import { afterOf, canGoOn, castOf, catsAt, catsOf, coldNight, dayOf, dice, fromBefore, full, goes, isSecond, kindOf, mateOf, morning, newLoop, openCafe, partner, replyOf, seasonIn, step, talkOf, type Loop } from '../src/loop/engine.ts'
import { DAYS_OF, FROM, HOUSES, KNOW } from '../src/loop/parts.ts'
import { COATS, PER, POOL, POOL_FAMILIES, POOL_HOMES, POOL_IDS, setOf, YEARS, type PoolFamily } from '../src/loop/pool.ts'
import { validLoop, withTeam } from '../src/loop/save.ts'
import { day } from './shelter.ts'

const random = (seed: number) => { const roll = dice(seed, 8, 8); return (s: Loop) => day(s, roll, (o) => o[roll(o.length)]) }
/** 結びの季節まで終えた施設 */
const ended = (seed: number): Loop => { const go = random(seed); let s = newLoop(seed); while (!(s.phase === 'end' && s.season === FINALE)) s = s.phase === 'end' ? (s.season ? step(s, { type: 'season' }) : openCafe(s, [])) : go(s); return s }
const next = (s: Loop) => step(s, { type: 'season' })
/** それまでの季節に来た猫に、決まった家があることにして、季節だけを進める */
const blocks = Array.from({ length: 4 * YEARS }, (_, i) => POOL_IDS.slice(i * PER, i * PER + PER))

describe('組み立てた猫', () => {
  it('九十六匹の文と名前がそろい、同じ名前は一つもない', () => {
    expect(POOL_IDS).toHaveLength(96)
    expect(new Set(Object.values(CATS).map((c) => c.name)).size).toBe(Object.keys(CATS).length)
    for (const c of POOL_IDS) {
      const x = POOL[c]
      expect(JSON.stringify(x)).not.toMatch(/undefined|null|\{mate\}|失敗|見捨て|殺|死/)
      expect(x.turns).toHaveLength(3); for (const t of x.turns) expect(WAY_IDS).toContain(t.way)
      expect(x.needs[0]).not.toBe(x.needs[1]); expect(new Set(x.known).size).toBe(2)
      expect(x.acts.floor).toBeTruthy()
      if (!x.shy) expect(Object.keys(x.acts)).toHaveLength(3)
      if (!isSecond(c)) expect(x.call).toMatch(/^「.+」$/)
    }
  })
  it('年ごろと合わない組は作らない', () => {
    for (const c of POOL_IDS) {
      const x = POOL[c], from = FROM.find((f) => f.came === x.came)
      if (from) { expect(from.age).toBe(x.age); expect(from.kind ?? x.season).toBe(x.season); if (from.need) expect(x.needs[0]).toBe(from.need) }
      for (const [i, n] of x.needs.entries()) if (x.known[i] !== from?.care) expect(KNOW[n].find(([, t]) => t === x.known[i])![0]).toContain(x.age!)
      if (x.age === 'k') expect(x.needs.some((n) => n === 'alone' || n === 'quiet')).toBe(false)
      if (x.age === 's') { expect(x.needs).not.toContain('play'); expect(x.acts.tower).toBeUndefined() }
      if (x.shy) expect(x.needs).toContain('quiet')
      expect(x.needs.includes('quiet') && x.needs.includes('play')).toBe(false)
    }
  })
  it('同じ季節の六匹は、毛色も文も重ならず、大勢が苦手な猫は一匹まで', () => {
    for (const ids of blocks) {
      const cats = ids.map((c) => POOL[c])
      expect(new Set(cats.map((x) => x.look)).size).toBe(PER)
      for (const x of cats) expect(x.look! in COATS).toBe(true)
      const words = cats.flatMap((x) => [x.note, x.rest, x.fresh, x.night, x.after, ...x.known, ...Object.values(x.acts), ...Object.values(x.meets), ...x.turns.map((t) => t.clue), ...(x.call ? [x.call] : [])])
      expect(words.filter((w, i) => words.indexOf(w) !== i)).toEqual([])
      expect(cats.filter((x) => x.shy).length).toBeLessThanOrEqual(1)
      expect(cats.filter((x) => x.age === 'k').length).toBeLessThanOrEqual(3)
      expect(cats.filter((x) => x.age === 's').length).toBeLessThanOrEqual(2)
    }
  })
  it('春には、必ずきょうだいが来る', () => {
    for (const ids of blocks) { const twins = ids.filter(isSecond); expect(twins).toHaveLength(setOf(ids[0]).kind === 0 ? 1 : 0); for (const c of twins) expect(POOL[c].came).toContain(POOL[ids[0]].name) }
  })
})

describe('越してくる人', () => {
  const ids = Object.keys(POOL_FAMILIES) as PoolFamily[]
  it('季節ごとに三組。名前も、暮らしの組み合わせも、重ならない', () => {
    expect(ids).toHaveLength(3 * 4 * YEARS)
    for (let n = FINALE + 1; n <= LAST; n++) expect(ids.filter((f) => POOL_FAMILIES[f].season === n)).toHaveLength(3)
    expect(new Set(ids.map((f) => POOL_FAMILIES[f].facts.join())).size).toBe(ids.length)
    expect(new Set(FAMILY_IDS.map((f) => FAMILIES[f].name)).size).toBe(FAMILY_IDS.length)
    expect(new Set(FAMILY_IDS.flatMap((f) => FAMILIES[f].looks)).size).toBe(FAMILY_IDS.flatMap((f) => FAMILIES[f].looks).length)
    for (const f of ids) for (const text of Object.values(POOL_HOMES[f])) expect(text).toMatch(/^[+-]./)
  })
  it('合わない暮らしと家は、組にしない', () => { for (const f of ids) { const [a, b] = POOL_FAMILIES[f].facts, h = HOUSES.find((x) => x.fact === b)!; if (h.with) expect(h.with).toContain(DAYS_OF.findIndex((x) => x.fact === a)) } })
  it('どの猫にも、返事と、家族になった後の文がある', () => {
    const s = newLoop(1)
    for (const c of POOL_IDS) for (const f of ids) { const t = talkOf(s, f, c); expect(t.go ?? t.later).toBeTruthy(); expect(replyOf(s, { family: f, cat: c, day: 1 })).toBeTruthy(); if (t.go) expect(afterOf(s, f, c)).toContain(CATS[c].name) }
  })
})

describe('秋の後', () => {
  // 四年分は長いので、種を分けて並べる
  for (const seed of [1, 2, 3, 4]) it(`どう遊んでも、五度目の秋まで行き詰まらない（${seed}）`, () => {
    const go = random(seed), met = new Set<Cat>()
    let s = ended(seed * 31), overs = 0
    while (s.season < LAST || s.phase !== 'end') {
      if (s.phase === 'end') {
        const was = s
        s = next(s)
        expect([s.season, s.phase]).toEqual([was.season + 1, 'day'])
        for (const k of ['goods', 'site', 'team'] as const) expect(Object.keys(s[k])).toEqual(Object.keys(was[k]))
        expect(s.site.built).toEqual(was.site.built); expect(s.notes.length).toBeGreaterThanOrEqual(was.notes.length)
        for (const c of castOf(s)) { expect(met.has(c)).toBe(false); met.add(c); expect(seasonIn(s, c)).toBe(s.season) }
        // 話の進む家が、いつも二組以上ある
        for (const c of castOf(s)) expect(FAMILY_IDS.filter((f) => (FAMILIES[f].season ?? 0) <= s.season && !full(s, f) && goes(s, { family: f, cat: c })).length).toBeGreaterThanOrEqual(2)
      }
      if (s.over) overs++
      s = go(s)
      expect(s.coins).toBeGreaterThanOrEqual(0)
      for (const f of new Set(catsAt(s, 'home').map((c) => s.cats[c]!.family!))) expect(catsOf(s, f).length).toBeLessThanOrEqual(HOME)
      expect(s.day - s.starts[s.season]).toBeLessThan(75)
    }
    expect(met.size).toBe(96)
    expect(overs).toBeGreaterThan(0)
    expect(validLoop(JSON.parse(JSON.stringify(s)))).toBe(true)
    expect(JSON.stringify(s).length).toBeLessThan(250_000)
    for (const n of s.notes) expect(n.text).not.toMatch(/undefined|\{/)
    expect(canGoOn(s)).toBe(false)
    expect(next(s)).toBe(s)
  }, 60_000)
  it('遊ぶ人ごとに、来る順が変わる', () => { const cast = (seed: number) => castOf({ ...newLoop(seed), season: 3 }).join(); expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(cast)).size).toBeGreaterThan(1) })
  it('日付に、年が付く', () => {
    const s = next(ended(5))
    expect(dayOf(s)).toMatchObject({ season: '冬', year: 1, n: 1 })
    expect(dayOf({ ...s, season: 4, starts: [...s.starts, s.day + 20], day: s.day + 22 })).toMatchObject({ season: '春', year: 2, n: 3 })
  })
  it('猫が二匹になった家は、手紙をくれず、カフェで近況を話す', () => {
    const base = next(ended(6)), f = catsAt(base, 'home').map((c) => base.cats[c]!.family!)[0]
    const two = catsAt(base, 'home').slice(0, 2), s: Loop = { ...base, cats: { ...base.cats, ...Object.fromEntries(two.map((c) => [c, { ...base.cats[c]!, family: f }])) } }
    expect(full(s, f)).toBe(true)
    const twin = Object.keys(POOL).find((c) => mateOf({ ...s, cats: { ...s.cats, [c]: s.cats.goma } }, c as Cat)) as Cat | undefined
    if (twin) expect(partner(s, twin, f)).toBeNull()
    let came = 0
    for (let d = 1; d < 40; d++) { const m = morning(s, s.day + d); expect(m.letters.some((l) => l.family === f)).toBe(false); if (m.guests.includes(f)) came++ }
    expect(came).toBeGreaterThan(0)
  })
  it('冬に一度、寒い夜が来る。毛布を配ると早く慣れ、配らなくても悪いことは起きない', () => {
    const go = random(7)
    let s = next(ended(7))
    for (let i = 0; i < 20 && !coldNight(s); i++) { while (s.phase === 'day') s = step(s, { type: 'rest', all: true }); if (!coldNight(s)) s = go(s) }
    expect(kindOf(s.season)).toBe(3); expect(coldNight(s)).toBe(true)
    const rich = { ...s, coins: 20 }, yes = step(rich, { type: 'warm', yes: true }), no = step(rich, { type: 'warm', yes: false })
    expect(yes.coins).toBeLessThan(20); expect(no.coins).toBe(20)
    expect([coldNight(yes), coldNight(no)]).toEqual([false, false])
    const grew = (x: Loop) => catsAt(x, 'cell', 'hall').reduce((n, c) => n + x.cats[c]!.grew, 0)
    expect(grew(yes)).toBeLessThan(grew(s)); expect(no.cats).toEqual(s.cats)
    expect(step({ ...s, coins: 0 }, { type: 'warm', yes: true }).coins).toBe(0)
  })
  it('夏は一組多く来て、秋は毎年、しばらく預かる', () => {
    const s = ended(8), at = (season: number): Loop => ({ ...s, season, phase: 'day', starts: Array.from({ length: season + 1 }, (_, i) => (i ? s.day - season + i : 1)), overs: 0, over: null })
    expect(morning(at(5), s.day + 1).guests).toHaveLength(3)
    let o = at(6); for (let i = 0; i < 12 && !o.over; i++) o = morning(o, o.day + 1)
    expect(o.over).not.toBeNull()
  })
})

describe('記録から、続ける', () => {
  const done = (seed: number): GameState => { const g = newGame(); return { ...g, day: 30, epilogue: true, opened: true, queue: [], later: { ...newLater(g, []), shelter: ended(seed) }, scene: { type: 'album' } } }
  it('結びまで終えた記録から次の季節へ進み、やめて、また続けられる', () => {
    let g = parseSave(JSON.stringify(done(11)))!
    for (const season of [3, 4]) {
      g = stepGame(g, { type: 'next' })
      expect(g.scene).toEqual({ type: 'later', step: 'cafe', index: 0 }); expect(g.later!.shelter.season).toBe(season)
      g = parseSave(JSON.stringify(g))!
      expect(stepGame(g, { type: 'next' })).toBe(g)
      const go = random(season); let s = g.later!.shelter; while (s.phase !== 'end') s = go(s)
      g = stepGame({ ...g, later: { ...g.later!, shelter: s } }, { type: 'next' })
      expect(g.scene).toEqual({ type: 'album' })
    }
  })
  it('前の版の記録には、足りない項目を足して続ける', () => {
    const g = done(12), { chill: _, ...old } = g.later!.shelter, { town: __, ...goods } = old.goods
    const back = parseSave(JSON.stringify({ ...g, later: { ...g.later!, shelter: { ...old, goods } } }))!
    expect(back.later!.shelter).toMatchObject({ chill: -1, goods: { town: 0 } })
    expect(stepGame(back, { type: 'next' }).later!.shelter.season).toBe(3)
    expect(withTeam(g.later!.shelter)).toEqual(g.later!.shelter)
    expect(catsAt(back.later!.shelter, 'home').filter((c) => !fromBefore(back.later!.shelter, c)).length).toBeGreaterThan(12)
  })
})
