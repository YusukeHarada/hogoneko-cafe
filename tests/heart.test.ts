import { describe, expect, it } from 'vitest'
import { CAT_IDS, FAMILY_IDS, TRIAL, WAY_IDS, type Cat, type FamilyId } from '../src/loop/data.ts'
import { formalOf, goes, morning, newLoop, readyCats, step, trialOf, unsettled, type Letter, type Life, type Loop } from '../src/loop/engine.ts'
import { feelOf, hateOf, likeOf, mannerOf, type Feel } from '../src/loop/heart.ts'
import { HOMES } from '../src/loop/more.ts'
import { validLoop } from '../src/loop/save.ts'

const life: Life = { at: 'hall', spot: 0, since: 1, came: 1, stage: 3, grew: 1, vet: true, tried: [], rest: 1 }
const base = (cat: Cat): Loop => ({ ...step(newLoop(3), { type: 'begin', who: ['ishii', 'hara'] }), cats: { [cat]: life }, letters: [], later: [], phase: 'day', used: 0, scene: null })
/** 暮らしが合うか、猫の気持ちがどうかで、組を探す */
const find = (fit: boolean, feel: Feel): [Cat, FamilyId] => { for (const c of ['mugi', 'kohaku', 'kiji', 'maru', 'azuki'] as Cat[]) for (const f of FAMILY_IDS) if (goes(base(c), { family: f, cat: c }) === fit && feelOf(c, f) === feel) return [c, f]; throw new Error('いない') }
const send = (cat: Cat, family: FamilyId, again?: true): Loop => { const letter: Letter = { family, cat, day: 1, ...(again ? { again } : {}) }; return step(step(step({ ...base(cat), letters: [letter] }, { type: 'meet', index: 0 }), { type: 'reply', yes: true }), { type: 'close' }) }
const last = (s: Loop, days = TRIAL): Loop => ({ ...s, day: s.day + days, phase: 'evening', scene: null })
const home = (s: Loop): Loop => ({ ...s, day: s.day + 1, phase: 'day', used: 0, scene: null })

describe('猫から見た、合う、合わない', () => {
  it('どの猫にも、好きな接し方と、別の苦手がある。合う家、合わない家が、どちらもある', () => {
    for (const c of CAT_IDS) {
      expect(likeOf(c)).not.toBe(hateOf(c))
      const all = FAMILY_IDS.map((f) => feelOf(c, f)), of = (x: Feel) => all.filter((y) => y === x).length / all.length
      expect(of('like')).toBeGreaterThan(.2); expect(of('no')).toBeGreaterThan(.15); expect(of('no')).toBeLessThan(.5)
    }
  })
  it('家の人の接し方は、聞いた暮らしと、食い違わない', () => {
    for (const f of FAMILY_IDS) { const w = mannerOf(f); expect(WAY_IDS).toContain(w); if (w === 'toy') expect(HOMES[f as keyof typeof HOMES].play[0]).toBe('+'); if (w === 'still') expect(HOMES[f as keyof typeof HOMES].quiet[0]).toBe('+') }
  })
  it('暮らしも気持ちも合う家では、最後の日が一日早く来る', () => {
    const [c, f] = find(true, 'like'), s = send(c, f)
    expect([unsettled(s.cats[c]!), trialOf(s.cats[c]!)]).toEqual([0, TRIAL - 1])
    const end = last(s, TRIAL - 1)
    expect(formalOf(end)).toBe(c)
    expect(step(end, { type: 'formal', yes: true }).cats[c]!.at).toBe('home')
    const more = step(end, { type: 'formal', yes: false })
    expect(formalOf(more)).toBeNull()
    expect(formalOf({ ...more, day: more.day + 1 })).toBe(c)
  })
  it('接し方だけが合わない家では、もう三日かかる。訪ねて好きな接し方を伝えると、その前に落ち着く', () => {
    const [c, f] = find(true, 'no'), s = send(c, f), end = last(s)
    expect(s.cats[c]).toMatchObject({ cool: true, fit: true, gap: undefined })
    expect(step(end, { type: 'formal', yes: true })).toBe(end)
    const more = step(end, { type: 'formal', yes: false })
    expect([more.cats[c]!.at, more.cats[c]!.since, unsettled(more.cats[c]!)]).toEqual(['trial', end.day, 0])
    const open = step(home(s), { type: 'visit', cat: c })
    expect(step(open, { type: 'teach', way: mannerOf(f) })).toBe(open)
    const good = step(open, { type: 'teach', way: likeOf(c) }), not = step(open, { type: 'teach', way: WAY_IDS.find((w) => w !== likeOf(c) && w !== mannerOf(f))! })
    expect([unsettled(good.cats[c]!), unsettled(not.cats[c]!)]).toEqual([0, 1])
    for (const t of [good, not]) { expect(validLoop(JSON.parse(JSON.stringify(t)))).toBe(true); const u = step(t, { type: 'close' }); expect(step(u, { type: 'visit', cat: c })).toBe(u) }
  })
  it('暮らしも接し方も合わないままだと、猫は施設に帰る。どちらかを整えれば、続けられる', () => {
    const [c, f] = find(false, 'no'), s = send(c, f), end = last(s)
    expect(unsettled(s.cats[c]!)).toBe(2)
    for (const back of [false, true]) {
      const t = step(end, { type: 'formal', yes: false, back })
      expect(t.cats[c]).toMatchObject({ at: 'hall', family: undefined, gap: undefined, cool: undefined })
      expect(readyCats(t)).toContain(c)
      // 家の人とも、支度をして、また会える
      expect(t.later).toMatchObject([{ family: f, cat: c, again: true }])
      expect(unsettled(send(c, f, true).cats[c]!)).toBe(0)
    }
    const t = step(step(home(s), { type: 'visit', cat: c }), { type: 'teach', way: likeOf(c) })
    expect(unsettled(t.cats[c]!)).toBe(0)
  })
  it('合わない所は、始まった次の日の知らせに出る。まだ残っていれば、その次の日にも', () => {
    const [c, f] = find(false, 'no'), s = send(c, f), one = morning(s, s.day + 1), two = morning(one, s.day + 2), of = (t: Loop) => t.mail.filter((m) => m.cat === c).map((m) => m.text)
    expect(of(one)).toHaveLength(1); expect(of(two)).toHaveLength(1); expect(of(one)).not.toEqual(of(two))
  })
})
