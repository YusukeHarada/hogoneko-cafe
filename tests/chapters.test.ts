import { describe, expect, it } from 'vitest'
import { CASE_IDS, type CaseId } from '../src/data/town.ts'
import { KIN, type KinHow } from '../src/data/kin.ts'
import { APPLICANT_IDS } from '../src/data/applicants.ts'
import { askKin, deepCount, kinFor, learned, movesOf, moveTown, newTown, type Town } from '../src/game/town.ts'
import { fundOf, fundShort, newLater, originOf, ready, springLines, stepLater, traces, validLater, type Later, type LaterStep } from '../src/game/chapters.ts'
import { kinOf, newGame, step } from '../src/game/engine.ts'
import { parseSave, salvage } from '../src/game/save.ts'
import type { GameState, Trial } from '../src/game/state.ts'
import { castOf, type Loop } from '../src/loop/engine.ts'

const later = (s: GameState = newGame()): Later => newLater(s, [])
const at = (s: LaterStep, index = 0) => ({ type: 'later' as const, step: s, index })
/** 季節の終わりまで進んだ施設 */
const over = (l: Later): Later => ({ ...l, shelter: { ...l.shelter, phase: 'end', cats: Object.fromEntries(castOf(l.shelter).map((c, i) => [c, { ...l.shelter.cats.mugi!, at: 'home', family: (['noda', 'mizuno', 'saeki', 'miura', 'ogawa', 'hayashi', 'yamaguchi'] as const)[i] }])) } as Loop })
const sent = (cat: 'mugi' | 'sumi' | 'kohaku', applicant: Trial['applicant'], status: Trial['status']): Trial => ({ id: 0, mode: 'trial', applicant, cats: [cat], conditions: [], addedLater: null, item: 'box', startDay: 3, revealed: [], status, layout: null })

describe('第2章 町の相談', () => {
  const all = () => newTown(APPLICANT_IDS)
  /** 話を聞き、頼める家族がいれば頼んで、力を合わせる */
  const deep = (t: Town | null, id: CaseId): Town | null => {
    let n = t && moveTown(t, id, 'look')
    const k = n && kinFor(n, id).find((x) => x.how === 'deep')
    if (n && k) n = askKin(n, id, k.who)
    return n && moveTown(n, id, 'deep')
  }
  const orders = CASE_IDS.flatMap((a) => CASE_IDS.flatMap((b) => CASE_IDS.flatMap((c) => CASE_IDS.map((d) => [a, b, c, d])))).filter((o) => new Set(o).size === 4)
  it('四件すべてに力を合わせられる順番は、いくつもあるが、どの順でもよいわけではない', () => {
    const ok = orders.filter((o) => o.reduce<Town | null>(deep, all()))
    expect(ok.length).toBe(12)
  })
  it('家族に頼まなければ、力を合わせられるのは三件まで', () => {
    const best = (t: Town): number => Math.max(deepCount(t), ...CASE_IDS.flatMap((id) => movesOf(t, id).flatMap((m) => { const n = m === 'rush' ? null : moveTown(t, id, m); return n ? [best(n)] : [] })))
    expect(best(newTown())).toBe(3)
  })
  it('家族は、二つの違う相談を助けられる。頼めるのは一度だけで、ひとつの相談に一家族', () => {
    for (const a of APPLICANT_IDS) expect(KIN[a].deep.case).not.toBe(KIN[a].light.case)
    for (const h of ['deep', 'light'] as KinHow[]) expect(new Set(APPLICANT_IDS.map((a) => KIN[a][h].case)).size).toBe(4)
    expect(kinFor(all(), 'park').map((k) => k.who)).toEqual(['noda'])
    let t = moveTown(all(), 'park', 'look')!
    expect(kinFor(t, 'park').map((k) => k.who)).toEqual(['miura', 'noda', 'kataoka'])
    t = askKin(t, 'park', 'miura')!
    expect([t.days, askKin(t, 'park', 'kataoka'), askKin(t, 'lost', 'miura')]).toEqual([9, null, null])
    const u = askKin(all(), 'lost', 'mizuno')!
    expect([u.days, u.cases.lost.done, learned(u), kinFor(u, 'lost')]).toEqual([10, 'light', ['lost'], []])
    expect(validLater({ ...later(), town: u })).toBe(true)
  })
  it('家族は、猫を迎えたかどうかに関係なく手を貸してくれる', () => {
    const g = newGame()
    const s = { ...g, interviews: { ...g.interviews, miura: { ...g.interviews.miura, status: 'done' as const }, noda: { ...g.interviews.noda, status: 'held' as const } } }
    expect(kinOf(s)).toEqual(['miura', 'noda'])
  })
  it('気持ちだけで動くと、一日を使って決まりを知り、調べ直せる', () => {
    const t = moveTown(newTown(), 'many', 'rush')!
    expect([t.days, t.cases.many.done, learned(t), movesOf(t, 'many')]).toEqual([9, null, ['many'], ['look']])
    expect(moveTown(t, 'many', 'deep')).toBeNull()
  })
})

describe('第1章から、保護施設へ', () => {
  const s: GameState = { ...newGame(), rescue: 'accept', places: { mugi: 'formal', sumi: 'home', kohaku: 'self' }, trials: [sent('mugi', 'miura', 'formal')] }
  it('家に残った猫は施設へ、送り出した猫は写真に。引き取った猫は入らない', () => {
    expect(originOf(s)).toMatchObject({ elders: ['sumi', 'kiji'], gone: [{ cat: 'mugi', family: 'miura', lent: false }] })
    const l = later(s)
    expect(l.shelter.cats.sumi).toMatchObject({ at: 'hall', vet: true })
    expect(l.shelter.cats.mugi).toMatchObject({ at: 'home', family: 'miura' })
    expect(l.shelter.cats.kohaku).toBeUndefined()
    expect(castOf(l.shelter)).toHaveLength(7)
    expect(springLines(l).join('')).toMatch(/すみとキジトラも.*むぎの写真/)
    expect(springLines(later({ ...s, rescue: 'wait', places: { mugi: 'formal', sumi: 'self', kohaku: 'self' } }))).toHaveLength(1)
  })
  it('預かりの約束で暮らす猫は、そのまま続く。戻った猫は、施設にいる', () => {
    const l = later({ ...s, places: { mugi: 'home', sumi: 'foster', kohaku: 'self' }, trials: [sent('mugi', 'miura', 'returned'), sent('sumi', 'saeki', 'foster')] })
    expect(l.shelter.cats.mugi!.at).toBe('hall')
    expect(l.shelter.cats.sumi).toMatchObject({ at: 'home', family: 'saeki', lent: true })
  })
  it('同じ記録からは、同じ施設が始まる', () => { expect(later(s)).toEqual(later(s)) })
})

describe('章の進み方', () => {
  it('春の猫の行き先が決まるまでは進まず、町の相談と登録を通って、夏に店が開く', () => {
    let l = later()
    expect(stepLater(l, at('shelter'), { type: 'next' })).toBeNull()
    expect(ready(l, 'shelter')).toBe(false)
    l = over(l)
    expect(stepLater(l, at('shelter'), { type: 'shelter', do: { type: 'season' } })).toBeNull()
    expect(stepLater(l, at('shelter'), { type: 'next' })!.to).toMatchObject({ step: 'town' })
    const r = stepLater(l, at('autumn'), { type: 'next' })!
    expect([r.to, r.later.shelter.season, r.later.shelter.phase]).toEqual([at('cafe'), 1, 'day'])
    expect(stepLater(r.later, at('cafe'), { type: 'next' })).toBeNull()
  })
  it('力を合わせた相談は、カフェに残る', () => {
    const l = over(later()), town = CASE_IDS.reduce((t, id) => ({ ...t, cases: { ...t.cases, [id]: { looked: true, rushed: false, done: 'deep' as const } } }), newTown(['noda']))
    const open = (x: Later) => stepLater(x, at('autumn'), { type: 'next' })!.later.shelter
    expect(open(l)).toMatchObject({ friends: [], goods: { den: 0 } })
    expect(open({ ...l, town })).toMatchObject({ friends: ['sakaki', 'nakano'], goods: { den: 1 } })
    expect(traces(l)).toEqual([])
    expect(traces({ ...l, town: { ...town, asked: { noda: 'deep' } } })).toHaveLength(5)
  })
})

describe('前の記録', () => {
  it('第1章だけで終わった記録からも、第2章へ進める', () => {
    const { later: _, ...old } = { ...newGame(), day: 30, epilogue: true, opened: true, queue: [], scene: { type: 'album' as const } }
    const s = parseSave(JSON.stringify(old))!
    expect(step(s, { type: 'next' }).scene).toEqual(at('spring'))
  })
  // 部屋を決める遊びだった頃の形
  const old = { elders: ['sumi'], rooms: { azuki: 'small', shiratama: 'sunny', hachi: 'wide', maru: 'sunny' }, first: null, town: null, tools: [], rules: [], floor: [], guests: {} }
  it('前の第2章・第3章の途中だった記録は、第1章の結果を残して、第2章の初めから', () => {
    const g = { ...newGame(), day: 34, opened: true, places: { mugi: 'formal', sumi: 'home', kohaku: 'self' }, trials: [sent('mugi', 'noda', 'formal')] }
    for (const x of ['spring', 'rooms', 'town', 'floor', 'guest']) {
      const s = parseSave(JSON.stringify({ ...g, later: old, scene: at(x as LaterStep) }))!
      expect(s).toMatchObject({ day: 34, places: g.places, trials: [{ applicant: 'noda' }], scene: at('spring') })
      expect(s.later!.shelter.cats.mugi!.family).toBe('noda')
    }
    const end = parseSave(JSON.stringify({ ...g, later: old, scene: { type: 'album' } }))!
    expect(end.later).toBeNull()
    expect(step(end, { type: 'next' }).scene).toEqual(at('spring'))
  })
  it('施設の記録だけが壊れたら、第1章の結果を残して、第2章の初めから続ける', () => {
    const g = { ...newGame(), day: 30, epilogue: true, opened: true, queue: [] }, l = later(g)
    const bad = JSON.stringify({ ...g, later: { ...l, shelter: { ...l.shelter, used: 9 } }, scene: at('shelter') })
    expect(parseSave(bad)).toBeNull()
    const s = salvage(bad)!
    expect([s.places, s.scene, s.later!.shelter.season]).toEqual([g.places, at('spring'), 0])
    for (const raw of [null, '{', JSON.stringify({ version: 3 }), JSON.stringify({ later: {} })]) expect(salvage(raw)).toBeNull()
  })
  it('第2章の扉で休んだ記録には、第1章の残りを渡す。ちょうど四万円残った時は、持ち寄りと言わない', () => {
    const paid = (n: number) => ({ ...newGame(), day: 30, epilogue: true, opened: true, queue: [], ledger: [{ day: 1, label: 'x', amount: n }] }), g = paid(-15)
    const l = later(g), was = { ...g, later: { ...l, shelter: { ...l.shelter, coins: 40 } }, scene: at('spring') }
    expect(parseSave(JSON.stringify(was))!.later!.shelter.coins).toBe(150)
    expect([fundOf(paid(-26)), fundShort(paid(-26)), fundOf(paid(-27)), fundShort(paid(-27))]).toEqual([40, false, 40, true])
  })
  it('壊れた章の記録は読まない', () => {
    const l = later(), s = { ...newGame(), later: l, scene: at('shelter') }
    expect(parseSave(JSON.stringify(s))).toEqual(s)
    for (const bad of [{ ...s, later: null }, { ...s, scene: at('x' as LaterStep) }, { ...s, scene: at('cafe') }, { ...s, scene: at('town') }, { ...s, later: { ...l, town: null } }, { ...s, later: { ...l, shelter: { ...l.shelter, cats: { mugi: { at: 'x' } } } } }]) expect(parseSave(JSON.stringify(bad))).toBeNull()
  })
})
