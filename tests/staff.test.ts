import { describe, expect, it } from 'vitest'
import { parseSave } from '../src/game/save.ts'
import { newGame } from '../src/game/engine.ts'
import { newLater } from '../src/game/chapters.ts'
import { TURNS } from '../src/loop/data.ts'
import * as E from '../src/loop/engine.ts'
import { validLoop } from '../src/loop/save.ts'
import { BEST, JOBS, LEARN, STAFF, STAFF_IDS, type Job, type StaffId } from '../src/loop/staff.ts'
import { optionsOf } from './shelter.ts'

type L = E.Loop
/** 夏の、猫がそろった日。team の人が、もう来ている */
const base = (team: StaffId[], over: Partial<L> = {}): L => {
  let s = E.newLoop(5, { elders: ['mugi', 'kohaku'], gone: [] })
  s = E.openCafe({ ...s, phase: 'end' }, [])
  s = { ...s, coins: 60, ...over }
  return { ...s, team: { ...E.noTeam(), staff: Object.fromEntries(team.map((w) => [w, { duty: STAFF[w].can[0], today: null, done: {} }])) } }
}
const duty = (s: L, who: StaffId, job: Job | 'off', once = false) => E.step(s, { type: 'duty', who, job, once })
const rest = (s: L) => E.step(s, { type: 'rest', all: true })
const life = (s: L, c: 'azuki', to: Partial<E.Life>): L => ({ ...s, cats: { ...s.cats, [c]: { at: 'cell', spot: 0, since: s.day - 1, came: s.day - 1, stage: 0, grew: s.day - 1, vet: false, tried: [], rest: 1, ...to } } })
const learned = (s: L, who: StaffId, job: Job, n: number): L => ({ ...s, team: { ...s.team, staff: { ...s.team.staff, [who]: { ...s.team.staff[who]!, done: { [job]: n } } } } })

describe('手伝ってくれる人', () => {
  it('会える日になると、頼める。断っても、後から頼める', () => {
    let s = E.newLoop(3)
    expect(E.newFaces(s)).toEqual([])
    expect(E.step(s, { type: 'hire', who: 'miyamoto', yes: true })).toBe(s)
    s = { ...s, day: 6 }
    expect(E.newFaces(s)).toEqual(['kinoshita', 'matsuda', 'ishii'])
    s = E.step(s, { type: 'hire', who: 'ishii', yes: false })
    expect(s.team.asked).toEqual(['ishii'])
    s = E.step(s, { type: 'hire', who: 'ishii', yes: true })
    expect(s.team.staff.ishii?.duty).toBe('vet')
  })
  it('できない仕事は、任せられない。ボランティアには、カフェと検査を頼まない', () => {
    const s = base(['miyamoto', 'kinoshita', 'matsuda'])
    expect(duty(s, 'miyamoto', 'vet')).toBe(s)
    for (const w of STAFF_IDS.filter((x) => !STAFF[x].wage)) for (const j of ['cafe', 'vet'] as const) expect([...STAFF[w].can, ...STAFF[w].learn]).not.toContain(j)
    for (const j of JOBS) expect(STAFF_IDS.some((w) => STAFF[w].can.includes(j))).toBe(true)
  })
  it('ふだんの担当は続き、今日だけの変更は、次の朝に戻る。回数は使わない', () => {
    let s = duty(base(['ishii']), 'ishii', 'care', true)
    expect([E.dutyOf(s, 'ishii'), s.used]).toEqual(['care', 0])
    s = E.morning(s, s.day + 1)
    expect(E.dutyOf(s, 'ishii')).toBe('vet')
    s = E.morning(duty(s, 'ishii', 'care'), s.day + 2)
    expect(E.dutyOf(s, 'ishii')).toBe('care')
  })
  it('覚えるには、自分がその仕事をする日に、一緒にする。従業員は二度、ボランティアは三度', () => {
    for (const [who, need] of [['ishii', LEARN.paid], ['kinoshita', LEARN.free]] as const) {
      let s = duty(base([who], { day: 14 }), who, 'fetch')
      if (!E.comes(s, who)) s = { ...s, seed: [...Array(50).keys()].find((seed) => E.comes({ ...s, seed }, who))! }
      expect(E.lessons(s, who, 'fetch')).toBe(need)
      // 一緒でない日は、覚えない
      expect(rest(s).team.staff[who]!.done.fetch).toBeUndefined()
      for (let i = 0; i < need; i++) {
        expect(E.rankOf(s, who, 'fetch')).toBe(0)
        const t = rest({ ...s, used: 0, phase: 'day', team: { ...s.team, mine: ['fetch'], report: [] } })
        s = t
      }
      expect(E.rankOf(s, who, 'fetch')).toBe(1)
      expect(s.team.report.at(-1)!.up).toBeTruthy()
    }
  })
  it('任せるうちに、ベテランになる。休んでも、下がらない', () => {
    let s = learned(base(['ishii']), 'ishii', 'care', BEST - 1)
    s = life(duty(s, 'ishii', 'care'), 'azuki', {})
    s = rest(s)
    expect(E.rankOf(s, 'ishii', 'care')).toBe(2)
    s = E.morning(duty(s, 'ishii', 'off'), s.day + 1)
    for (let i = 0; i < 9; i++) s = E.morning(rest(s), s.day + 1)
    expect(E.rankOf(s, 'ishii', 'care')).toBe(2)
  })
  it('仕事ごとに、ベテランの良いことがある', () => {
    // 迎え：まだ早い過ごし方が一つ分かる。合う過ごし方は、消えない
    let s = learned(base(['hara']), 'hara', 'fetch', BEST)
    const cat = E.waiting(s)[0], t = rest(s)
    expect(t.cats[cat]!.at).toBe('cell')
    expect(t.cats[cat]!.tried).toHaveLength(1)
    expect(t.cats[cat]!.tried).not.toContain(TURNS[cat][0].way)
    // お世話：ボランティアより従業員、従業員よりベテランが、早く慣れる
    const pace = [['kinoshita', 0], ['ishii', 0], ['ishii', BEST]].map(([w, n]) => {
      const x = life(duty(learned(base([w as StaffId], { day: 14 }), w as StaffId, 'care', n as number), w as StaffId, 'care'), 'azuki', {})
      const y = rest({ ...x, seed: [...Array(50).keys()].find((seed) => E.comes({ ...x, seed }, w as StaffId))! })
      return x.cats.azuki!.grew - y.cats.azuki!.grew
    })
    expect(pace).toEqual([1, 2, 3])
    // カフェ：来る人が増える
    s = base(['miyamoto'])
    expect(rest(learned(s, 'miyamoto', 'cafe', BEST)).team.report[0].text.length).toBeGreaterThan(0)
    expect(rest(learned(s, 'miyamoto', 'cafe', BEST)).coins).toBeGreaterThan(rest(s).coins)
  })
  it('お給料は、働いた日だけ。足りない日は休みになり、検査の代金は残す', () => {
    const s = life(duty(base(['ishii']), 'ishii', 'care'), 'azuki', {})
    expect(rest(s).coins).toBe(s.coins - 3)
    const none = rest(base(['ishii']))
    expect([none.coins, none.team.paid, none.team.report]).toEqual([60, 0, []])
    const poor = rest({ ...s, coins: 9 })
    expect([poor.coins, poor.team.paid, poor.cats.azuki!.grew]).toEqual([9, 0, s.cats.azuki!.grew])
    expect(poor.team.report[0].text).toContain('休んでもらった')
  })
  it('自分でした仕事とは、重ならない', () => {
    let s = base(['miyamoto'])
    s = E.step(s, { type: 'cafe', cats: E.cafeCats(s).slice(0, 1) })
    const coins = s.coins
    s = rest(E.step(s, { type: 'close' }))
    expect(s.phase).toBe('evening')
    expect([s.coins, s.team.report]).toEqual([coins, []])
  })
  it('ボランティアは来る日だけ働き、前の夜の知らせと必ず合う', () => {
    let off = 0
    for (let seed = 0; seed < 30; seed++) for (const w of ['kinoshita', 'matsuda'] as const) {
      let s: L = { ...base([w]), seed }
      for (let i = 0; i < 21; i++) {
        const said = E.nextVisit(s, w), sick = E.away(s).includes(w)
        s = E.morning(s, s.day + 1)
        expect(E.comes(s, w)).toBe(said === 1)
        if (sick) { off++; expect(E.comes(s, w)).toBe(false) }
        if (!E.comes(s, w)) { expect(E.onDuty(s)).toEqual([]); expect(duty(s, w, STAFF[w].learn[0], true)).toBe(s) }
      }
    }
    expect(off).toBeGreaterThan(0)
  })
  it('面会と、家族の返事と、譲渡会は、だれも代わりに決めない', () => {
    for (let seed = 0; seed < 20; seed++) {
      let s: L = { ...base([...STAFF_IDS]), seed }
      const r = E.dice(seed, 1, 1)
      for (let i = 0; i < 300 && s.phase !== 'end'; i++) {
        const o = optionsOf(s), t = E.step(s, o[r(o.length)])
        if (s.phase === 'day' && t.phase === 'evening') {
          const of = (x: L, at: E.Where) => E.catsAt(x, at)
          const mine = s.scene?.k === 'meet' || s.scene?.k === 'fair'
          if (!mine) expect(of(t, 'trial')).toEqual(of(s, 'trial'))
          expect(of(t, 'home')).toEqual(of(s, 'home'))
          expect(t.letters.length).toBeGreaterThanOrEqual(s.letters.length)
        }
        expect(t.coins).toBeGreaterThanOrEqual(0)
        s = t
      }
    }
  })
  it('頼めるようになる前の記録も、途中から続けられる', () => {
    const g = newGame(), later = newLater(g, []), { team, ...old } = later.shelter
    expect(team.staff).toEqual({})
    const s = parseSave(JSON.stringify({ ...g, later: { ...later, shelter: old }, scene: { type: 'later', step: 'spring', index: 0 } }))
    expect(s?.later?.shelter.team).toEqual(E.noTeam())
    const bad = base(['ishii'])
    expect(validLoop(bad)).toBe(true)
    expect(validLoop({ ...bad, team: { ...bad.team, staff: { ishii: { duty: 'fly' as Job, today: null, done: {} } } } })).toBe(false)
  })
})
