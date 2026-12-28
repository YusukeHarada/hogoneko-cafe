import { describe, expect, it } from 'vitest'
import { parseSave } from '../src/game/save.ts'
import { newGame } from '../src/game/engine.ts'
import { newLater } from '../src/game/chapters.ts'
import { TURNS } from '../src/loop/data.ts'
import * as E from '../src/loop/engine.ts'
import { validLoop } from '../src/loop/save.ts'
import { BUILD, BUILD_IDS, JOBS, NEED, PACE, SEATS_PAID, STAFF, STAFF_IDS, type Job, type StaffId } from '../src/loop/staff.ts'
import { optionsOf } from './shelter.ts'

type L = E.Loop
/** 夏の、猫がそろった日。team の人が、もう来ている */
const base = (team: StaffId[], over: Partial<L> = {}): L => {
  let s = E.newLoop(5, { elders: ['mugi', 'kohaku'], gone: [] })
  s = E.openCafe({ ...s, phase: 'end' }, [])
  s = { ...s, coins: 60, debt: 0, ...over }
  return { ...s, team: { ...E.noTeam(), picked: true, staff: Object.fromEntries(team.map((w) => [w, { duty: [...STAFF[w].can, ...STAFF[w].learn][0], today: null, done: {} }])) } }
}
const duty = (s: L, who: StaffId, job: Job | 'off', once = false) => E.step(s, { type: 'duty', who, job, once })
const rest = (s: L) => E.step(s, { type: 'rest', all: true })
const life = (s: L, c: 'azuki', to: Partial<E.Life>): L => ({ ...s, cats: { ...s.cats, [c]: { at: 'cell', spot: 0, since: s.day - 1, came: s.day - 1, stage: 0, grew: s.day - 1, vet: false, tried: [], rest: 1, ...to } } })
const learned = (s: L, who: StaffId, job: Job, n: number): L => ({ ...s, team: { ...s.team, staff: { ...s.team.staff, [who]: { ...s.team.staff[who]!, done: { [job]: n } } } } })

describe('手伝ってくれる人', () => {
  it('会える日になると、頼める。断っても、後から頼める', () => {
    let s = E.newLoop(3)
    const free = () => E.newFaces(s).filter((w) => !STAFF[w].wage)
    expect(free()).toEqual([])
    expect(E.step(s, { type: 'hire', who: 'matsuda', yes: true })).toBe(s)
    s = { ...s, day: 6 }
    expect(free()).toEqual(['kinoshita', 'matsuda'])
    s = E.step(s, { type: 'hire', who: 'ishii', yes: false })
    expect(s.team.asked).toEqual(['ishii'])
    s = E.step(s, { type: 'hire', who: 'ishii', yes: true })
    expect(s.team.staff.ishii?.duty).toBe('vet')
  })
  it('だれでも、どの仕事も頼める。違うのは、はかどりだけ', () => {
    const s = base(['miyamoto', 'kinoshita', 'matsuda'])
    for (const w of ['miyamoto', 'kinoshita', 'matsuda'] as const) for (const j of JOBS.filter((x) => x !== 'branch')) expect(E.dutyOf(duty(s, w, j), w)).toBe(j)
    // してきた仕事は Lv3、覚えの早い仕事は Lv2、ほかは Lv1 から
    expect((['cafe', 'care', 'vet'] as const).map((j) => E.skillOf(s, 'miyamoto', j).lv)).toEqual([3, 2, 1])
    expect(PACE).toEqual([...PACE].sort((x, y) => x - y))
    for (const w of STAFF_IDS) for (const j of JOBS) expect(E.skillOf(s, w, j).pace).toBeGreaterThan(0)
  })
  it('ふだんの担当は続き、今日だけの変更は、次の朝に戻る。回数は使わない', () => {
    let s = duty(base(['ishii']), 'ishii', 'care', true)
    expect([E.dutyOf(s, 'ishii'), s.used]).toEqual(['care', 0])
    s = E.morning(s, s.day + 1)
    expect(E.dutyOf(s, 'ishii')).toBe('vet')
    s = E.morning(duty(s, 'ishii', 'care'), s.day + 2)
    expect(E.dutyOf(s, 'ishii')).toBe('care')
  })
  it('はかどりが足りない日は、支度だけ進む。貯まると、一つ済む', () => {
    // 宮本さんの検査は、一日に 40%。三日目に済む
    let s = life(duty(base(['miyamoto']), 'miyamoto', 'vet'), 'azuki', {})
    const days = [1, 2, 3].map(() => { s = rest({ ...s, used: 0, phase: 'day', team: { ...s.team, report: [] } }); return s.cats.azuki!.vet })
    expect(days).toEqual([false, false, true])
    expect(s.team.staff.miyamoto!.done.vet).toBe(3)
    expect(E.skillOf(s, 'miyamoto', 'vet').lv).toBe(2)
    // 慣れた人は、その日に済む
    expect(rest(life(duty(base(['ishii']), 'ishii', 'vet'), 'azuki', {})).cats.azuki!.vet).toBe(true)
  })
  it('働くほど腕前が上がり、自分と一緒の日は、二倍覚える。休んでも、下がらない', () => {
    let s = life(duty(base(['ishii']), 'ishii', 'care'), 'azuki', {})
    expect(rest(s).team.staff.ishii!.done.care).toBe(1)
    expect(rest({ ...s, team: { ...s.team, mine: ['care'] } }).team.staff.ishii!.done.care).toBe(2)
    s = rest(learned(s, 'ishii', 'care', NEED[3] - NEED[2] - 1))
    expect(E.skillOf(s, 'ishii', 'care').lv).toBe(4)
    expect(s.team.report.at(-1)!.up).toContain('Lv4')
    s = E.morning(duty(s, 'ishii', 'off'), s.day + 1)
    for (let i = 0; i < 9; i++) s = E.morning(rest(s), s.day + 1)
    expect(E.skillOf(s, 'ishii', 'care').lv).toBe(4)
  })
  it('腕前が上がるほど、効き目が大きい', () => {
    const TOP = NEED[4]
    // 迎え：Lv4 から、まだ早い過ごし方が一つ分かる。合う過ごし方は、消えない
    let s = learned(base(['hara']), 'hara', 'fetch', TOP)
    const cat = E.waiting(s)[0], t = rest(s)
    expect(t.cats[cat]!.at).toBe('cell')
    expect(t.cats[cat]!.hint).toBeTruthy()
    expect(t.cats[cat]!.hint).not.toBe(TURNS[cat][0].way)
    // お世話：早く慣れる
    const pace = [['miyamoto', 0], ['ishii', 0], ['ishii', TOP]].map(([w, n]) => {
      const x = life(duty(learned(base([w as StaffId]), w as StaffId, 'care', n as number), w as StaffId, 'care'), 'azuki', {}), y = rest(x)
      return (x.cats.azuki!.grew - y.cats.azuki!.grew) * 100 + (y.cats.azuki!.calm ?? 0)
    })
    expect(pace).toEqual([140, 200, 300])
    // カフェ：お茶代が増える
    s = base(['miyamoto'])
    expect(rest(learned(s, 'miyamoto', 'cafe', TOP)).coins).toBeGreaterThan(rest(s).coins)
  })
  it('お給料は、働いた日だけ。足りない日は休みになる', () => {
    const s = life(duty(base(['ishii']), 'ishii', 'care'), 'azuki', {})
    expect(rest(s).coins).toBe(s.coins - 3)
    const none = rest({ ...base([]), coins: 60 })
    expect([none.coins, none.team.paid, none.team.report]).toEqual([60, 0, []])
    const poor = rest({ ...s, coins: 2 })
    expect([poor.coins, poor.team.paid, poor.cats.azuki!.grew]).toEqual([2, 0, s.cats.azuki!.grew])
    expect(poor.team.report[0].text).toContain('休んでもらった')
  })
  it('自分でした仕事とは重ならず、一緒にした日の分だけ、お給料を払う', () => {
    let s = base(['miyamoto'])
    s = E.step(s, { type: 'cafe', cats: E.cafeCats(s).slice(0, 1) })
    s = E.step(s, { type: 'host', way: 'still' })
    const coins = s.coins
    s = rest(E.step(s, { type: 'close' }))
    expect(s.phase).toBe('evening')
    expect([s.coins, s.team.paid]).toEqual([coins - 2, 2])
    expect(s.team.report).toHaveLength(1)
    expect(s.team.report[0].text).toContain('一緒に')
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
  it('はじめに、候補から選ぶ。上限を超えては来てもらえない', () => {
    const s = E.newLoop(3), paid = STAFF_IDS.filter((w) => STAFF[w].wage)
    expect(E.newFaces(s)).toEqual(paid)
    expect(s.team.picked).toBe(false)
    expect(E.step(s, { type: 'begin', who: paid.slice(0, SEATS_PAID + 1) })).toBe(s)
    expect(E.step(s, { type: 'begin', who: ['kinoshita'] })).toBe(s)
    expect(E.step(s, { type: 'begin', who: [] }).team).toMatchObject({ picked: true, staff: {} })
    const t = E.step(s, { type: 'begin', who: ['kobayashi', 'miyamoto'] })
    expect(E.crew(t)).toEqual(['miyamoto', 'kobayashi'])
    expect(E.openSeats(t)).toBe(0)
    expect(E.step(t, { type: 'begin', who: ['hara'] })).toBe(t)
    expect(E.step(t, { type: 'hire', who: 'hara', yes: true })).toBe(t)
    // カフェは夏から。それまでは、ほかの仕事を覚える
    expect(t.team.staff.miyamoto!.duty).toBe('care')
    expect(duty(t, 'miyamoto', 'cafe')).toBe(t)
    expect(E.step({ ...t, phase: 'end' }, { type: 'season' }).team.staff.miyamoto!.duty).toBe('cafe')
    // ボランティアは、人数に数えない
    expect(E.crew(E.step({ ...t, day: 3 }, { type: 'hire', who: 'kinoshita', yes: true }))).toHaveLength(3)
  })
  it('はじめの一日は、自分だけで猫と過ごす。二日目の朝に、来てもらう人を選ぶ', () => {
    for (const from of [undefined, { elders: [], gone: [] }]) {
      const s = E.newLoop(3, from)
      expect([E.firstDay(s), E.hiring(s)]).toEqual([true, false])
      // 猫のそばにいるか、迎えに行ける
      expect(E.stayCats(s).length + E.waiting(s).length).toBeGreaterThan(0)
      const night = rest(s), two = E.step(night, { type: 'next' })
      expect([night.team.paid, night.coins, E.hiring(night)]).toEqual([0, s.coins, false])
      expect([two.day, E.firstDay(two), E.hiring(two)]).toEqual([2, false, true])
      const t = E.step(two, { type: 'begin', who: ['ishii', 'hara'] })
      expect([E.hiring(t), E.onDuty(t)]).toEqual([false, ['ishii', 'hara']])
    }
    // 前の版で、一日目に選んだ記録は、もう一度選ばない
    const old = E.step(E.newLoop(3), { type: 'begin', who: [] })
    expect([E.firstDay(old), E.hiring(E.step(rest(old), { type: 'next' }))]).toEqual([false, false])
  })
  it('お給料は、してきた仕事の数だけで決まる。案内を作れる人は、出身によらない', () => {
    for (const w of STAFF_IDS) if (STAFF[w].wage) expect(STAFF[w].wage).toBe(STAFF[w].can.length + 1)
    const speaks = STAFF_IDS.filter((w) => STAFF[w].speaks)
    expect(speaks.some((w) => !STAFF[w].was.includes('出身'))).toBe(true)
    for (const w of speaks) { const s = E.step({ ...base([]), day: 40 }, { type: 'hire', who: w, yes: true }); expect(s.friends.filter((f) => f === 'yang')).toHaveLength(1) }
  })
  it('休んで待つ人は、覚えたことを残して、また来られる', () => {
    let s = learned(base(['ishii', 'hara']), 'ishii', 'care', NEED[3])
    s = E.step(s, { type: 'leave', who: 'ishii' })
    expect([E.crew(s), E.onDuty(s), E.openSeats(s)]).toEqual([['hara'], ['hara'], 1])
    expect(duty(s, 'ishii', 'care')).toBe(s)
    s = E.step(E.morning(rest(s), s.day + 1), { type: 'hire', who: 'ishii', yes: true })
    expect(E.skillOf(s, 'ishii', 'care').lv).toBe(4)
  })
  it('建物は一度に一つ。日数がたつと必ずできて、効き目がある', () => {
    const at = (s: L, k: number): L => ({ ...s, phase: 'evening', coins: k })
    expect(E.sites(E.newLoop(1))).toEqual([])
    let s = at(base([]), 400)
    const before = { cell: E.roomOf(s).cell, seats: E.seats(s) }
    expect(E.step({ ...s, coins: E.buildPrice(s, 'cells')! - 1 }, { type: 'build', what: 'cells' }).site.now).toBeNull()
    // 駅前の部屋は、夏にはまだ始められない
    expect(E.sites(s)).not.toContain('branch')
    expect(E.step(s, { type: 'build', what: 'branch' })).toBe(s)
    for (const what of [...BUILD_IDS.filter((b) => b !== 'branch'), 'staff' as const]) {
      const t = E.step(s, { type: 'build', what })
      expect(t.coins).toBeLessThan(s.coins)
      for (const b of BUILD_IDS) expect(E.step(t, { type: 'build', what: b })).toBe(t)
      let u = t
      for (let i = 1; i <= BUILD[what].days; i++) { u = E.morning(u, u.day + 1); expect(u.site.fresh).toBe(i === BUILD[what].days ? what : null) }
      s = at(u, 400)
    }
    expect(E.sites(s)).toEqual([])
    expect([E.roomOf(s).cell - before.cell, E.seats(s) - before.seats]).toEqual([2, 2])
    // 検査は安くなり、一度に三部屋
    const cats = E.castOf(s).filter((c) => c !== 'arare' && c !== 'goma').slice(0, 4)
    s = { ...s, coins: 60, cats: { ...s.cats, ...Object.fromEntries(cats.map((c, i) => [c, { at: 'cell', spot: E.cellSpots(s)[i], since: 1, came: 1, stage: 0, grew: 1, vet: false, tried: [], rest: 1 }])) } }
    expect(E.vetCats(s)).toHaveLength(3)
    expect(E.vetCost(s) / 3).toBeLessThan(E.vetCost({ ...s, site: E.noSite() }) / 2)
  })
  it('個室の棟の番号は、建物の中の個室が増えても、変わらない', () => {
    const s = base([]), wing = { ...s, site: { ...s.site, built: { ...s.site.built, cells: 1 } } }
    expect(E.cellSpots(wing)).toEqual([0, 1, 4, 5])
    expect(E.cellSpots({ ...wing, goods: { ...s.goods, cell: 2 } })).toEqual([0, 1, 2, 3, 4, 5])
  })
  it('頼めるようになる前の記録も、途中から続けられる', () => {
    const g = newGame(), later = newLater(g, []), { team, site, ...old } = later.shelter
    expect(site).toEqual(E.noSite())
    expect(team.staff).toEqual({})
    const s = parseSave(JSON.stringify({ ...g, later: { ...later, shelter: old }, scene: { type: 'later', step: 'spring', index: 0 } }))
    expect(s?.later?.shelter.team).toEqual({ ...E.noTeam(), picked: true })
    // 三人以上来ている記録は、減らさず、そのまま働く
    const was = { ...old, team: { ...team, picked: undefined, staff: base(['ishii', 'hara', 'miyamoto']).team.staff } }
    const kept = parseSave(JSON.stringify({ ...g, later: { ...later, shelter: was }, scene: { type: 'later', step: 'spring', index: 0 } }))!.later!.shelter
    expect([E.crew(kept).length, kept.team.picked, E.openSeats(kept)]).toEqual([3, true, 0])
    const bad = base(['ishii'])
    expect(validLoop(bad)).toBe(true)
    expect(validLoop({ ...bad, team: { ...bad.team, staff: { ishii: { duty: 'fly' as Job, today: null, done: {} } } } })).toBe(false)
  })
})
