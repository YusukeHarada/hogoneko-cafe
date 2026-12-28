import { describe, expect, it } from 'vitest'
import { FAMILY_IDS } from '../src/loop/data.ts'
import { askedOf, asksLeft, asksOf, goes, morning, newLoop, step, type Letter, type Loop } from '../src/loop/engine.ts'
import { validLoop } from '../src/loop/save.ts'

/** 大部屋に、むぎと小豆がいて、検査も済んでいる */
const base = (): Loop => {
  const s = step(newLoop(3), { type: 'begin', who: ['ishii', 'hara'] }), life = { at: 'hall' as const, spot: 0, since: 1, came: 1, stage: 3, grew: 1, vet: true, tried: [], rest: 1 }
  return { ...s, cats: { mugi: life, azuki: { ...life, spot: 1 } }, letters: [], later: [], phase: 'day', used: 0, scene: null }
}
const letter = (family: Letter['family'], cat: Letter['cat'] = 'mugi', again?: boolean): Letter => ({ family, cat, day: 1, ...(again ? { again } : {}) })
const fits = FAMILY_IDS.filter((f) => goes(base(), letter(f))), nots = FAMILY_IDS.filter((f) => !goes(base(), letter(f)))
const meet = (...letters: Letter[]) => step({ ...base(), letters }, { type: 'meet', index: 0 })
const sceneOf = (s: Loop) => { if (s.scene?.k !== 'meet') throw new Error('面会ではない'); return s.scene }

describe('二組を見比べる面会', () => {
  it('同じ猫への手紙が二通あると、一緒に会う。ほかの猫への手紙とは、混ざらない', () => {
    expect(sceneOf(meet(letter(fits[0]), letter(nots[0]))).rival?.letter.family).toBe(nots[0])
    expect(sceneOf(meet(letter(fits[0]), letter(nots[0], 'azuki'))).rival).toBeUndefined()
  })
  it('一つの質問に、二組とも答える。聞ける数は、一組の時と同じ', () => {
    let s = step(meet(letter(fits[0]), letter(nots[0])), { type: 'ask', need: 'company' })
    expect([asksLeft(s), sceneOf(s).asked, sceneOf(s).rival?.asked]).toEqual([asksOf(s) - 1, ['company'], ['company']])
    expect(step(s, { type: 'ask', need: 'company' })).toBe(s)
    s = step(s, { type: 'ask', need: 'quiet' })
    if (asksOf(s) === 2) expect(step(s, { type: 'ask', need: 'care' })).toBe(s)
    // 二組とも支度をして来た時だけ、聞かなくていい
    const one = meet(letter(fits[0]), letter(nots[0], 'mugi', true)), both = meet(letter(fits[0], 'mugi', true), letter(nots[0], 'mugi', true))
    expect(step(one, { type: 'ask', need: 'quiet' })).not.toBe(one)
    expect(step(both, { type: 'ask', need: 'quiet' })).toBe(both)
  })
  it('前の版で、別々に聞いた途中の記録は、聞いたことを合わせて続ける', () => {
    const s = meet(letter(fits[0]), letter(nots[0])), sc = sceneOf(s), old: Loop = { ...s, scene: { ...sc, asked: ['company'], rival: { ...sc.rival!, asked: ['quiet'] } } }
    expect([askedOf(sceneOf(old)), asksLeft(old)]).toEqual([['company', 'quiet'], asksOf(old) - 2])
  })
  it('選んだ組の家へ行く。合う方だと、支度がいらない', () => {
    const s = meet(letter(nots[0]), letter(fits[0]))
    const good = step(s, { type: 'reply', yes: true, to: 1 }), near = step(s, { type: 'reply', yes: true, to: 0 })
    expect(good.cats.mugi).toMatchObject({ at: 'trial', family: fits[0], fit: true, gap: undefined })
    expect(near.cats.mugi).toMatchObject({ at: 'trial', family: nots[0], fit: false })
    expect(near.cats.mugi!.gap).toBeTruthy()
    expect(good.letters).toEqual([])
    expect(good.me.meet - s.me.meet).toBeGreaterThan(near.me.meet - s.me.meet)
  })
  it('選ばなかった人は、暮らしの合う猫がいれば、後でその猫に会いに来る。いなければ、また手紙を書ける', () => {
    const to = fits.find((f) => f !== fits[0] && goes(base(), letter(f, 'azuki')))!, no = [...fits, ...nots].find((f) => f !== fits[0] && !goes(base(), letter(f, 'azuki')))!
    let s = step(meet(letter(fits[0]), letter(to)), { type: 'reply', yes: true })
    expect(sceneOf(s).passed).toEqual({ family: to, cat: 'azuki' })
    expect(validLoop(s)).toBe(true)
    s = step(s, { type: 'close' })
    s = morning({ ...s, scene: null }, 3)
    expect(s.letters.some((l) => l.family === to && l.cat === 'azuki' && !l.again)).toBe(true)
    const t = step(meet(letter(fits[0]), letter(no)), { type: 'reply', yes: true })
    expect(sceneOf(t).passed).toEqual({ family: no })
    expect(t.later).toEqual([])
  })
  it('二組とも待ってもらうと、合わない組だけが支度に帰り、合う組は待ってくれる', () => {
    const s = step(meet(letter(nots[0]), letter(fits[0])), { type: 'reply', yes: false })
    expect(s.cats.mugi!.at).toBe('hall')
    expect(s.letters.map((l) => l.family)).toEqual([fits[0]])
    expect(s.later).toMatchObject([{ family: nots[0], again: true }])
    expect(step(s, { type: 'close' }).scene).toBeNull()
  })
  it('三通ある時は、待ってもらった組より先に、残りの人と会える', () => {
    const s = step(step(meet(letter(fits[0]), letter(fits[1]), letter(fits[2])), { type: 'reply', yes: false }), { type: 'close' })
    expect(s.letters.map((l) => l.family)).toEqual([fits[2], fits[0], fits[1]])
  })
})
