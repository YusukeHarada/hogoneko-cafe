import { describe, expect, it } from 'vitest'
import { APPLICANT_IDS, APPLICANTS, TOPIC_IDS } from '../src/data/applicants.ts'
import { CAT_IDS } from '../src/data/cats.ts'
import { OTHER, WISHES } from '../src/data/lives.ts'
import { MATCHES } from '../src/data/matches.ts'
import { meeting } from '../src/data/meeting.ts'
import { MOMENTS } from '../src/data/moments.ts'
import { SCHEDULE } from '../src/data/schedule.ts'
import type { ApplicantId, CatId } from '../src/data/types.ts'
import { dayOf, fixOf, settledBy } from '../src/game/arrange.ts'
import { conditionName, currentMoment, foundConcerns, newGame, offeredConditions, step, trialRemaining } from '../src/game/engine.ts'
import { FIXED, fateOf, matchOf, personOf, type Fate } from '../src/game/fate.ts'
import { newLater } from '../src/game/chapters.ts'
import { endingLines, letterFor, letterTargets } from '../src/game/letters.ts'
import { parseSave } from '../src/game/save.ts'
import type { Action, GameState } from '../src/game/state.ts'
import { CAT_IDS as ALL, CATS, FAMILIES, FAMILY_IDS, seasonOf } from '../src/loop/data.ts'
import { castFor, castOf, dice, goes, newLoop, seasonIn, sick } from '../src/loop/engine.ts'
import { validLoop } from '../src/loop/save.ts'

const SEEDS = Array.from({ length: 400 }, (_, i) => i * 7919 + 3)
const order = (f: Fate) => f.schedule.flatMap((d) => d.events.flatMap((e) => (e.type === 'interview' ? [e.applicant] : [])))

describe('始めるたびに変わる、第1章の状況', () => {
  it('番号がなければ、前と同じ。番号が同じなら、いつも同じ', () => {
    expect(fateOf({}).schedule).toBe(SCHEDULE)
    for (const a of APPLICANT_IDS) { expect(personOf(a, FIXED)).toEqual(APPLICANTS[a]); for (const c of CAT_IDS) expect(matchOf(a, c, FIXED)).toBe(MATCHES[a][c]) }
    expect(newGame()).not.toHaveProperty('seed')
    expect(newGame(5)).toEqual(newGame(5))
  })
  it('会う順も、会いたい猫も、暮らしも、猫の順も、いろいろになる', () => {
    const all = SEEDS.map((seed) => fateOf({ seed })), kinds = (f: (x: Fate) => unknown) => new Set(all.map((x) => JSON.stringify(f(x)))).size
    expect(kinds(order)).toBeGreaterThan(60)
    expect(kinds((x) => x.wish)).toBeGreaterThan(80)
    expect(kinds((x) => x.other)).toBe(20)
    expect(kinds((x) => x.schedule[0].events[1])).toBe(3)
    for (const a of APPLICANT_IDS) for (const c of CAT_IDS) expect(all.some((x) => x.wish[a] === c)).toBe(true)
  })
  it('出来事は一つも欠けず、どの猫にも会いたい人がいる', () => {
    const list = (x: typeof SCHEDULE) => x.flatMap((d) => d.events.map((e) => JSON.stringify(e))).sort()
    for (const seed of SEEDS) {
      const f = fateOf({ seed }), days = f.schedule.map((d) => d.day)
      expect(list(f.schedule)).toEqual(list(SCHEDULE))
      expect(days).toEqual([...new Set(days)].sort((a, b) => a - b))
      expect(new Set(Object.values(f.wish)).size).toBe(3)
      expect(order(f).slice(3).some((a) => a === 'noda' || a === 'kataoka')).toBe(true)
      expect(f.schedule[0].events[0].type).toBe('intro')
      expect(f.schedule.at(-1)).toEqual(SCHEDULE.at(-1))
    }
  })
  it('変わった暮らしでも、聞いた話と心配ごとが、そろっている', () => {
    const f: Fate = { ...FIXED, other: { miura: true, saeki: true, mizuno: true, noda: true, kataoka: true } }
    for (const a of APPLICANT_IDS) {
      const p = personOf(a, f), o = OTHER[a]
      for (const t of TOPIC_IDS) expect(p.answers[t]).toBeTruthy()
      // なくなる心配と、増える心配は、必ずその話題の答えが変わっている
      for (const t of [...o.drop, ...Object.values(o.add).flatMap((c) => (c ? [c.topic] : []))]) { expect(o.answers[t]).toBeTruthy(); expect(o.answers[t]).not.toBe(APPLICANTS[a].answers[t]) }
      for (const c of CAT_IDS) {
        const m = matchOf(a, c, f), topics = m.concerns.map((x) => x.topic)
        expect(new Set(topics).size).toBe(topics.length)
        expect(topics.length).toBeGreaterThan(0)
        // 約束してもらえるのは二つまでなので、整えられる心配は、二つを超えない
        expect(m.concerns.filter((x) => x.condition !== null).length).toBeLessThanOrEqual(2)
        for (const t of topics) expect(p.heard[t] ?? '聞').toBeTruthy()
        const add = o.add[c]
        if (add) { expect(p.heard[add.topic]).toBeTruthy(); expect(fixOf(a, c, add.topic, f)).toBeNull() }
        // 整えられない心配は、暮らしが変わっても、なくならない
        expect(m.concerns.some((x) => x.condition === null)).toBe(MATCHES[a][c].concerns.some((x) => x.condition === null))
        for (const day of dayOf(a, c, {}, f)) expect(day.text).toBeTruthy()
        for (const t of settledBy(a, c, { fence: 'door', den: 'window', bed: 'path' }, f)) expect(topics).toContain(t)
        const met = meeting(a, c, [], f)
        expect(met.text).not.toMatch(/undefined|\{/)
      }
    }
  })
  it('会いたい猫の話には、その猫の名前だけが出る', () => {
    const names: Record<CatId, string> = { mugi: 'むぎ', sumi: 'すみ', kohaku: 'こはく' }
    for (const a of APPLICANT_IDS) for (const c of CAT_IDS) {
      const p = personOf(a, { ...FIXED, wish: { ...FIXED.wish, [a]: c } })
      expect(!!WISHES[a][c]).toBe(APPLICANTS[a].wish !== c)
      expect(p.form.includes(names[c])).toBe(true)
      for (const x of CAT_IDS) if (x !== c) for (const t of [p.form, p.greeting, p.wishGone, p.lapse]) expect(t.replaceAll('すみません', '')).not.toContain(names[x])
    }
  })
})

/** 考えて選ぶ人。猫の癖を見て、話を聞き、心配が残らない家だけに託す。前もって知っていることは、使わない */
function thoughtful(seed: number): GameState {
  let s = newGame(seed)
  for (let i = 0; i < 600 && s.scene?.type !== 'ending'; i++) {
    const sc = s.scene
    let a: Action = { type: 'next' }
    if (!sc) a = { type: 'advanceDay' }
    else if (sc.type === 'cat' && sc.showing === 'cue') { const m = currentMoment(s, sc); if (m !== null) a = { type: 'care', act: MOMENTS[sc.cat][m].right } }
    else if (sc.type === 'interview') {
      const iv = s.interviews[sc.applicant], f = fateOf(s), here = CAT_IDS.filter((c) => s.places[c] === 'home')
      const good = here.find((c) => { const all = matchOf(sc.applicant, c, f).concerns, found = foundConcerns(s, sc.applicant, c); return found.length === all.length && all.every((x) => x.condition && !x.pairWith) && (c !== 'sumi' || s.sumiKnown) })
      const topics = [...new Set(here.flatMap((c) => matchOf(sc.applicant, c, f).concerns.map((x) => x.topic)))].filter((t) => !iv.asked.includes(t))
      a = good ? { type: 'propose', mode: 'trial', cat: good, conditions: offeredConditions(s, sc.applicant, good).map((x) => x.concern.topic) }
        : iv.asked.length < 3 && topics.length ? { type: 'ask', topic: topics[0] } : { type: 'decline', reason: 0 }
    } else if (sc.type === 'sendoff') a = { type: 'item', item: 'box' }
    else if (sc.type === 'arrange' && sc.step === 'place') {
      const t = s.trials[sc.trial], fix = matchOf(t.applicant, t.cats[0], fateOf(s)).concerns.map((c) => fixOf(t.applicant, t.cats[0], c.topic, fateOf(s))).find((x) => x && !(sc.layout[x.goods] && x.at.includes(sc.layout[x.goods]!)))
      if (fix) a = { type: 'put', goods: fix.goods, spot: fix.at[0] }
    } else if (sc.type === 'report' && sc.n === 1) a = { type: 'advice', kind: sc.notEating ? 'vet' : 'watch' }
    else if (sc.type === 'retest') a = { type: 'retest', yes: true }
    else if (sc.type === 'rescue') a = { type: 'rescue', choice: 'foster' }
    else if (sc.type === 'tabby') a = { type: 'tabby', index: 0 }
    const next = step(s, a)
    if (next === s) throw new Error(`${seed}: ${JSON.stringify(sc)} で ${JSON.stringify(a)} が効かない`)
    s = next
  }
  return s
}
describe('どの始まりでも、考えれば届く', () => {
  it('考えて選べば、一匹も戻らず、二匹以上に家族ができる', () => {
    const homes = SEEDS.slice(0, 200).map((seed) => {
      const s = thoughtful(seed)
      expect(s.scene?.type).toBe('ending')
      expect(s.trials.every((t) => t.status === 'formal' && trialRemaining(s, t).count === 0)).toBe(true)
      expect(parseSave(JSON.stringify(s))).toEqual(s)
      for (const c of letterTargets(s)) { const l = letterFor(s, c); expect(l.body + l.reflection + l.nest).not.toMatch(/undefined|\{/) }
      expect(endingLines(s).length).toBeGreaterThan(0)
      return CAT_IDS.filter((c) => s.places[c] === 'formal').length
    })
    expect(Math.min(...homes)).toBeGreaterThanOrEqual(2)
  })
  it('癖も話も気にせずに託すと、うまくいかない始まりがある', () => {
    // 会いたい猫を、そのまま託すだけでは足りない
    const left = SEEDS.map((seed) => { const f = fateOf({ seed }); return APPLICANT_IDS.filter((a: ApplicantId) => matchOf(a, f.wish[a], f).concerns.some((c) => c.condition === null)).length })
    expect(left.filter((n) => n > 0).length).toBeGreaterThan(SEEDS.length / 3)
  })
  it('条件の名前は、変わった暮らしでも出る', () => {
    const s = thoughtful(3)
    for (const t of s.trials) for (const c of t.conditions) expect(conditionName(s, t, c)).toBeTruthy()
  })
})

describe('施設に来る猫も、始めるたびに変わる', () => {
  it('春は四匹、夏と秋は六匹。同じ猫は二度来ず、きょうだいは一緒に来る', () => {
    const sets = new Set<string>()
    for (const seed of SEEDS) {
      const cast = castFor(seed), all = cast.flat()
      sets.add(JSON.stringify([...cast[0]].sort()))
      expect(cast.map((x) => x.length)).toEqual([4, 6, 6])
      expect(new Set(all).size).toBe(16)
      expect(cast.some((x) => x.includes('goma') && x.includes('arare'))).toBe(true)
      expect(cast[1]).toContain('konbu'); expect(cast[2]).toContain('warabi')
      expect(cast[0].filter(sick).length).toBeLessThanOrEqual(1)
      const s = newLoop(seed, { elders: ['mugi'], gone: [] }, cast)
      expect(validLoop(s)).toBe(true)
      expect(castOf(s)).toEqual(['mugi', ...cast[0]])
      cast.forEach((x, n) => { for (const c of x) { expect(seasonIn(s, c)).toBe(n); expect(FAMILY_IDS.filter((f) => (FAMILIES[f].season ?? 0) <= n && goes(s, { family: f, cat: c })).length).toBeGreaterThanOrEqual(2) } })
    }
    expect(sets.size).toBeGreaterThan(60)
  })
  it('前からの記録は、前と同じ猫が来る', () => {
    const s = newLater(newGame(), []).shelter
    expect(s.cast).toBeUndefined()
    for (const n of [1, 2]) expect(castOf({ ...s, season: n })).toEqual(ALL.filter((c) => seasonOf(c) === n && CATS[c] && !/^[kx]\d/.test(c)))
    expect(newLater({ ...newGame(1) }, []).shelter.cast).not.toEqual(newLater({ ...newGame(2) }, []).shelter.cast)
    expect(dice(1, 1, 1)(5)).toBe(dice(1, 1, 1)(5))
  })
})
