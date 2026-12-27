import { describe, expect, it } from 'vitest'
import { AIMS, CHEER, NIGHTS } from '../src/loop/aims.ts'
import { FINALE, LAST } from '../src/loop/data.ts'
import * as E from '../src/loop/engine.ts'
import { validLoop, withTeam } from '../src/loop/save.ts'
import { BOTS, play } from './econ.play.ts'

/** 考えて遊んだ施設の、それぞれの季節の、初めの朝 */
const mornings: E.Loop[] = []
play(3, BOTS['考えて使う'], LAST + 1, (s) => { if (s.phase === 'day' && s.used === 0 && !s.scene && s.day === s.starts[s.season]) mornings[s.season] ??= s })
const at = (season: number) => mornings[season]
const evening = (s: E.Loop): E.Loop => ({ ...s, phase: 'evening', used: 2, scene: null })

describe('季節ごとの目当て', () => {
  it('結びの後から、どの季節にも三つある。前の季節には、出ない', () => {
    for (let n = 0; n <= FINALE; n++) { expect(E.aimsOf(n)).toEqual([]); expect(E.canAim(at(n))).toBe(false) }
    for (let n = FINALE + 1; n <= LAST; n++) { expect(E.aimsOf(n)).toHaveLength(3); expect(E.canAim(at(n))).toBe(true); expect(E.aimsOf(n).some((x) => !E.aimShut(at(n), x.k))).toBe(true) }
    for (const x of AIMS.flat()) expect(x.to[0]).toBeLessThan(x.to[1])
  })
  it('季節に一つだけ選べて、選んだ時から数える。別の季節の目当ては、選べない', () => {
    const s = { ...at(3), tally: { care: 5, photo: 2 } }, t = E.step(s, { type: 'aim', k: 'care' })
    expect(E.aimNow(t)).toMatchObject({ k: 'care', n: 0, won: 0 })
    expect(E.step(t, { type: 'aim', k: 'fit' })).toBe(t)
    expect(E.step(s, { type: 'aim', k: 'tea' })).toBe(s)
    expect(E.aimNow({ ...t, tally: { care: 9, photo: 2 } })?.n).toBe(4)
  })
  it('届いた次の朝に、旗とお祝いが一度だけ届き、支え手が増える。もう一歩先で、もう一度', () => {
    const { to } = AIMS[3].find((x) => x.k === 'care')!, s = evening(E.step(at(3), { type: 'aim', k: 'care' })), plain = E.step(s, { type: 'next' })
    const one = E.step({ ...s, tally: { ...s.tally, care: s.aim!.base + to[0] } }, { type: 'next' })
    expect(one.coins - plain.coins).toBe(CHEER.coins[0]); expect(E.backers(one) - E.backers(plain)).toBe(CHEER.backers)
    expect(one.wins).toEqual([{ season: 3, k: 'care', n: 1 }]); expect(E.aimNow(one)?.fresh).toBe(true)
    const again = E.step(evening(one), { type: 'next' })
    expect(again.wins).toEqual(one.wins); expect(E.aimNow(again)?.fresh).toBe(false)
    const both = E.step({ ...evening(one), tally: { ...one.tally, care: s.aim!.base + to[1] } }, { type: 'next' })
    expect(both.wins).toEqual([{ season: 3, k: 'care', n: 2 }]); expect(validLoop(both)).toBe(true)
  })
  it('考えて遊ぶと、旗が集まる。適当だと、あまり集まらない', () => {
    const flags = (k: string) => [1, 2, 3].reduce((n, i) => n + new Set(play(i, BOTS[k], LAST + 1).s.wins.map((w) => `${E.kindOf(w.season)}${w.k}`)).size, 0) / 3
    const good = flags('目当てを追う'), loose = flags('目当てだけ選ぶ')
    expect(good).toBeGreaterThan(7); expect(loose).toBeLessThan(good - 2)
  }, 300_000)
  it('前の版の記録も、そのまま続く', () => {
    const { tally: _, aim: __, wins: ___, ...old } = at(6), s = withTeam(old as E.Loop)
    expect(validLoop(s)).toBe(true); expect(s.wins).toEqual([]); expect(E.canAim(s)).toBe(true)
  })
})

describe('季節に一度の夜', () => {
  it.each([[4, '春'], [5, '夏'], [6, '秋']])('%i番目の季節（%s）に来る。頼むと助けになり、頼まなくても何も変わらない', (season) => {
    const kind = E.kindOf(season), base = at(season), c = E.catsAt(base, 'home')[0], life = base.cats[c]!, f = life.family!
    const cat = { ...life, vet: true, stage: 3, photo: false, rest: -1, ...(kind === 2 ? { at: 'trial' as const, since: base.day + 1, gap: 'quiet' as const, told: undefined } : { at: 'hall' as const, family: undefined }) }
    const s: E.Loop = evening({ ...base, day: base.day + 2, coins: 30, letters: [], cats: { ...base.cats, [c]: cat } })
    expect(f).toBeTruthy(); expect(E.nightOf(s)).toBe(NIGHTS[kind])
    const yes = E.step(s, { type: 'warm', yes: true }), no = E.step(s, { type: 'warm', yes: false })
    expect(yes.coins).toBe(30 - NIGHTS[kind].coins); expect(no.coins).toBe(30); expect(no.cats).toEqual(s.cats)
    expect([E.nightOf(yes), E.nightOf(no)]).toEqual([null, null])
    expect(yes.cats[c]).toMatchObject([{ photo: true }, { rest: 9 }, { gap: undefined }][kind])
    expect(E.step({ ...s, coins: 0 }, { type: 'warm', yes: true }).coins).toBe(0)
  })
})
