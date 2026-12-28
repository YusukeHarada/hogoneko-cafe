import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APPLICANT_IDS } from '../src/data/applicants.ts'
import { meeting } from '../src/data/meeting.ts'
import { fateOf } from '../src/game/fate.ts'
import { newGame } from '../src/game/engine.ts'
import { keyOf, readGame, saveGame } from '../src/game/save.ts'
import { FAMILY_IDS, type Cat } from '../src/loop/data.ts'
import { ahead, goes, morning, newLoop, step, type Letter, type Life, type Loop } from '../src/loop/engine.ts'
import { HOMES, NEEDS } from '../src/loop/more.ts'

// 見直しで見つかった不具合が、戻らないように
const life: Life = { at: 'hall', spot: 0, since: 1, came: 1, stage: 3, grew: 1, vet: true, tried: [], rest: 1 }
const base = (cats: Partial<Record<Cat, Life>>): Loop => ({ ...step(newLoop(3), { type: 'begin', who: ['ishii', 'hara'] }), day: 5, cats, letters: [], later: [], phase: 'day', used: 0, scene: null })
const letter = (family: Letter['family'], cat: Cat, again?: true): Letter => ({ family, cat, day: 5, ...(again ? { again } : {}) })
const trial = (s: Loop) => step(step(step(s, { type: 'meet', index: 0 }), { type: 'reply', yes: true }), { type: 'close' })

describe('支度をしてくれた人との約束', () => {
  const s = base({ mugi: life }), [a, b, c] = FAMILY_IDS.filter((f) => !goes(s, { family: f, cat: 'mugi' }))
  it('その猫が、ほかの家へトライアルに行っても残り、戻ると、また会いに来る', () => {
    let t = trial({ ...s, letters: [letter(a, 'mugi')], later: [letter(b, 'mugi', true), letter(c, 'mugi')] })
    expect(t.cats.mugi!.at).toBe('trial')
    expect(t.later.map((l) => l.family)).toEqual([b])
    t = morning({ ...t, day: 12 }, 13)
    expect([t.later.map((l) => l.family), t.letters.length]).toEqual([[b], 0])
    t = morning({ ...t, cats: { mugi: { ...life, since: 13 } } }, 14)
    expect(t.letters.some((l) => l.family === b && l.again)).toBe(true)
  })
  it('家族が決まったら、約束は終わる', () => {
    const t = morning({ ...s, cats: { mugi: { ...life, at: 'home', family: a, fit: true, since: 4 } }, later: [letter(b, 'mugi', true)] }, 9)
    expect([t.later, t.letters]).toEqual([[], []])
  })
})

it('別々の家へ行ったきょうだいは、どちらの家のことも知らせる', () => {
  const on = (family: Letter['family']): Life => ({ ...life, at: 'trial', since: 5, family, fit: true }), s = base({ goma: on('ogawa'), arare: on('ono') })
  expect(ahead({ ...s, day: 7 }).map((x) => x.cat)).toEqual(['goma', 'arare'])
  expect(morning(s, 6).mail.map((m) => m.cat)).toEqual(expect.arrayContaining(['goma', 'arare']))
})
it('カフェに出た日に、そばで過ごしても、次の日は休む', () => {
  const s = step(step({ ...base({ mugi: { ...life, rest: -1 } }), season: 1 }, { type: 'stay', cat: 'mugi' }), { type: 'close' })
  expect(morning(s, 6).cats.mugi!.rest).toBe(0)
})
it('元気な猫も、会うのは二組まで', () => {
  const s = step({ ...base({ mugi: { ...life, rest: 2 } }), season: 1, guests: ['ogawa', 'sakaki', 'ono'] }, { type: 'cafe', cats: ['mugi'] })
  expect(s.scene?.k === 'cafe' && s.scene.steps.filter((x) => x.kind === 'come').length).toBe(2)
})
it('もう少し続ける時は、もう訪ねた家を、また訪ねることはない', () => {
  const s = { ...base({ mugi: { ...life, at: 'trial' as const, since: 1, family: 'ono' as const, fit: true, told: { ask: 0, pick: 0 as const } } }), phase: 'evening' as const }
  const t = { ...step(s, { type: 'formal', yes: false }), phase: 'day' as const, day: 6 }
  expect(step(t, { type: 'visit', cat: 'mugi' })).toBe(t)
})
it('二組の面会の途中で読み直しても、待ってもらう日は、同じように延びる', () => {
  const s = base({ mugi: life }), fits = FAMILY_IDS.filter((f) => goes(s, { family: f, cat: 'mugi' }))
  const open = step({ ...s, day: 9, letters: [letter(fits[0], 'mugi'), letter(fits[1], 'mugi')] }, { type: 'meet', index: 0 }), days = (x: Loop) => step(x, { type: 'reply', yes: false }).letters.map((l) => l.day)
  expect(days(JSON.parse(JSON.stringify(open)))).toEqual(days(open))
})

describe('読めない記録', () => {
  const box = new Map<string, string>()
  beforeEach(() => { box.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { if (k.endsWith(':kept')) throw new Error('いっぱい'); box.set(k, v) }, removeItem: (k: string) => void box.delete(k) }) })
  it('控えを書けなくても、読めないことを知らせる', () => { saveGame(newGame(1), 1); box.set(keyOf(1), '{'); expect(readGame(1).trouble).toBe('all') })
})

describe('第1章', () => {
  it('はじめに来る家族は、もう一緒に暮らしている猫に会いたい。どの猫にも、会いたい人がいる', () => {
    for (let seed = 0; seed < 300; seed++) {
      const f = fateOf({ seed }), all = f.schedule.flatMap((d) => d.events), cat = all.find((e) => e.type === 'cat'), who = all.find((e) => e.type === 'interview')
      if (cat?.type === 'cat' && who?.type === 'interview') expect(f.wish[who.applicant]).toBe(cat.cat)
      expect(new Set(APPLICANT_IDS.map((a) => f.wish[a])).size).toBe(3)
    }
  })
  it('前もって整えられない心配に気づいたら、約束があっても、合いそうとは言わない', () => {
    expect(meeting('miura', 'mugi', ['contact'], undefined, true).says).not.toContain('合いそう')
  })
})
it('春の猫に要ることは、慣れると分かることと、同じ数だけある', () => {
  for (const [a, b] of Object.values(NEEDS)) for (const n of [a, b]) expect(HOMES.miura[n]).toBeTruthy()
})
