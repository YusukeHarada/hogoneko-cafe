import { describe, expect, it } from 'vitest'
import { ACT_IDS, CIVIC, CIVIC_FROM, QUIET, rowOf, ROUNDS, STAYS, type Act } from '../src/loop/civic.ts'
import { CAT_IDS, CATS, FINALE, LAST, type Cat } from '../src/loop/data.ts'
import * as E from '../src/loop/engine.ts'
import { validLoop, withTeam } from '../src/loop/save.ts'
import { ASKS, SEE } from '../src/loop/visit.ts'
import { SIBLINGS } from '../src/loop/more.ts'
import table from '../src/ui/art.json'
import { day, helpOf } from './shelter.ts'

const pickFirst = <T,>(o: T[]): T | undefined => o[0]
/** 季節の番号まで、でたらめに進める。use は、町への活動と駅前の使い方 */
function reach(seed: number, season: number, use: (s: E.Loop, roll: (n: number) => number) => E.Loop = (s) => s): E.Loop {
  const roll = E.dice(seed, 1, 1)
  let s = E.step(E.newLoop(seed), { type: 'begin', who: ['miyamoto', 'ishii'] })
  while (s.season < season && s.day < 900) {
    if (s.phase === 'end') { s = s.season ? E.step(s, { type: 'season' }) : E.openCafe(s, []); continue }
    s = use(s, roll)
    s = day(s, roll, (o) => o.find((a) => a.type === 'meet') ?? o.filter((a) => a.type !== 'civic')[roll(Math.max(1, o.length))] ?? pickFirst(o.filter((a) => a.type !== 'civic')), (t) => expect(validLoop(JSON.parse(JSON.stringify(t)))).toBe(true))
  }
  return s
}
const autumn = reach(11, 2), winter = reach(11, 3)
const later = (s: E.Loop, n = 1): E.Loop => { for (let i = 0; i < n; i++) s = E.morning(s, s.day + 1); return s }
const goOut = (s: E.Loop, act: Act, pick: 0 | 1 = 0): E.Loop => E.step(E.step(E.step(s, { type: 'civic', act }), { type: 'say', pick }), { type: 'close' })
const rich = (s: E.Loop): E.Loop => ({ ...s, coins: 200, debt: 0 })
/** 駅前の部屋が開いて、慣れた猫が大部屋に四匹いる */
const opened = (): { s: E.Loop; cats: Cat[] } => {
  const cats = E.castOf(winter).slice(0, 4), s: E.Loop = { ...rich(winter), site: { ...winter.site, built: { ...winter.site.built, branch: 1 } }, calls: 6, cats: { ...winter.cats, ...Object.fromEntries(cats.map((c, spot) => [c, { at: 'hall', spot, since: winter.day, came: winter.day, stage: 3, grew: winter.day, vet: true, tried: [], rest: 1 } satisfies E.Life])) } }
  return { s: { ...s, letters: [], later: [] }, cats }
}

describe('町への活動', () => {
  it('九つの場面に、二つの選び方と、その続きがあり、出てくる絵がある', () => {
    const texts = ACT_IDS.flatMap((a) => CIVIC[a].rounds.flatMap((r) => [r.text, ...r.picks.flatMap((p) => [p.label, p.text, p.echo])]))
    expect(new Set(texts).size).toBe(texts.length)
    for (const a of ACT_IDS) { expect(CIVIC[a].news.length).toBeGreaterThan(3); for (let i = 0; i < ROUNDS; i++) for (const [look] of rowOf(a, i)) expect(table).toHaveProperty([look]) }
  })
  it('秋の二日目から行ける。夏には出ない', () => {
    expect(CIVIC_FROM[0]).toBe(FINALE)
    expect(E.civics(reach(11, 1))).toEqual([])
    expect(E.civics(autumn)).toEqual([])
    expect(E.civics(later(autumn))).toEqual(ACT_IDS)
  })
  it('一つの季節に一回まで。枠を一つ使い、選ぶまで閉じない', () => {
    const s = rich(later(autumn)), t = E.step(s, { type: 'civic', act: 'school' })
    expect(E.step(t, { type: 'close' })).toBe(t)
    const u = goOut(s, 'school')
    expect(u.used).toBe(s.used + 1)
    expect(E.civics(u)).toEqual(['foster', 'spay'])
    expect(E.step(u, { type: 'civic', act: 'school' })).toBe(u)
    expect(E.civics({ ...later(u), season: 3, starts: [...u.starts, u.day + 1] })).toEqual(ACT_IDS)
  })
  it('お金を使うのは、手術の日だけ。足りない日は行けない', () => {
    const s = rich(later(autumn))
    for (const a of ACT_IDS) expect(goOut(s, a).coins).toBe(s.coins - (a === 'spay' ? 24 : 0))
    expect(goOut(s, 'spay').goods.town).toBe(s.goods.town + 1)
    const poor = { ...s, coins: 23 }
    expect(E.step(poor, { type: 'civic', act: 'spay' })).toBe(poor)
  })
  it('どちらを選んでも、町の言葉のほかは、同じになる', () => {
    for (const a of ACT_IDS) {
      const strip = (s: E.Loop) => { const { civic: _, ...rest } = later(s, 3); return rest }
      const s = rich(later(autumn))
      expect(strip(goOut(s, a, 0))).toEqual(strip(goOut(s, a, 1)))
    }
  })
  it('選んだことの続きが、二日後の朝に届く', () => {
    const s = goOut(rich(later(autumn)), 'foster', 1)
    expect(later(s).civic.news).toBeNull()
    expect(later(s, 2).civic.news).toBe(CIVIC.foster.rounds[0].picks[1].echo)
    expect(later(s, 3).civic.news).toBeNull()
  })
  it('続けると、預かり先が増え、手紙が届きやすく、佐野さんが来る', () => {
    const s = later(autumn), done = (a: Act, n: number): E.Loop => ({ ...s, civic: { ...s.civic, chose: { ...s.civic.chose, [a]: Array(n).fill(0) } } })
    expect([0, 1, 2, 3].map((n) => E.roomOf(done('foster', n)).foster - E.roomOf(s).foster)).toEqual([0, 1, 1, 2])
    expect(E.newFaces(s)).not.toContain('sano')
    expect(E.newFaces(done('school', 1))).toContain('sano')
    // 手術の日は、施設を有利にしない
    expect(E.roomOf(done('spay', 3))).toEqual(E.roomOf(s))
  })
  it('三回で町に引き継がれ、季節に一度、知らせが届く', () => {
    let s: E.Loop = { ...later(autumn), civic: { chose: { foster: [0, 1, 0], spay: [0, 0, 0], school: [1, 1, 1] }, last: { foster: 1, spay: 1, school: 1 }, echo: null, news: null } }
    expect(E.civics(s)).toEqual([])
    const news: string[] = []
    for (let i = 0; i < 14; i++) { s = later(s); if (s.civic.news) news.push(s.civic.news) }
    expect(news).toHaveLength(3)
  })
})

describe('駅前の部屋', () => {
  it('冬から、七日の支度で開く', () => {
    expect(E.sites({ ...autumn, phase: 'evening' })).not.toContain('branch')
    let s = E.step({ ...rich(winter), phase: 'evening', site: E.noSite() }, { type: 'build', what: 'branch' })
    expect(s.site.now?.what).toBe('branch')
    s = later(s, 6)
    expect(s.site.built.branch).toBe(0)
    expect(later(s).site.built.branch).toBe(1)
  })
  it('慣れた猫が二匹まで。大勢が苦手な猫も行ける。枠は使わない', () => {
    const { s } = opened()
    let t = s
    for (let i = 0; i < 4; i++) { const c = E.postCats(t)[0]; if (c) t = E.step(t, { type: 'post', cat: c, to: 'branch' }) }
    expect(E.catsAt(t, 'branch').length).toBeLessThanOrEqual(STAYS)
    expect(E.catsAt(t, 'branch').length).toBeGreaterThan(0)
    expect(t.used).toBe(s.used)
    const shy = E.castOf(s).find((c) => CATS[c].shy) ?? CAT_IDS.find((c) => CATS[c].shy)!, u = { ...s, cats: { ...s.cats, [shy]: { ...s.cats[E.postCats(s)[0]]!, spot: 5 } } }
    expect(E.cafeCats(u)).not.toContain(shy)
    expect(E.postCats(u)).toContain(shy)
  })
  it('部屋ができれば、だれにでも頼める。はかどりは、カフェの腕前で決まる', () => {
    const { s } = opened()
    expect(E.canHost(s)).toBe(true)
    expect(E.canHost(winter)).toBe(false)
    const t = E.step(s, { type: 'duty', who: 'miyamoto', job: 'branch' })
    expect(E.dutyOf(t, 'miyamoto')).toBe('branch')
    expect(E.step(winter, { type: 'duty', who: 'miyamoto', job: 'branch' })).toBe(winter)
    expect(E.dutyOf(E.step(s, { type: 'duty', who: 'ishii', job: 'branch' }), 'ishii')).toBe('branch')
    expect(E.skillOf(s, 'miyamoto', 'branch')).toEqual(E.skillOf(s, 'miyamoto', 'cafe'))
    expect(E.skillOf(s, 'miyamoto', 'branch').pace).toBeGreaterThan(E.skillOf(s, 'ishii', 'branch').pace)
  })
  it('夜に、来た人と猫の様子が届き、手紙になる。担当が休みなら、何も起きない', () => {
    const { s } = opened(), cat = E.postCats(s)[0], t = E.step(E.step(s, { type: 'post', cat, to: 'branch' }), { type: 'duty', who: 'miyamoto', job: 'branch' })
    const night = E.step(t, { type: 'rest', all: true }), rep = night.team.report.find((r) => r.job === 'branch')!
    expect(rep.cat).toBeDefined()
    expect(night.letters.some((l) => E.catsAt(t, 'branch').includes(l.cat))).toBe(true)
    expect(night.team.staff.miyamoto!.done.cafe).toBe((t.team.staff.miyamoto!.done.cafe ?? 0) + 1)
    const off = E.step(E.step(t, { type: 'duty', who: 'miyamoto', job: 'off' }), { type: 'rest', all: true })
    expect(off.team.report.some((r) => r.job === 'branch')).toBe(false)
    expect(E.catsAt(off, 'branch')).toEqual(E.catsAt(t, 'branch'))
  })
  it('トライアルの間は寝床を空けておき、戻る時は駅前へ戻る', () => {
    const { s } = opened(), cat = E.postCats(s).find((c) => !E.mateOf(s, c))!, t = E.step(s, { type: 'post', cat, to: 'branch' }), hall = E.spare(t).hall
    const l: E.Letter = { family: 'aoki', cat, day: t.day, again: true }
    let u = E.step(E.step(E.step({ ...t, letters: [l] }, { type: 'meet', index: 0 }), { type: 'reply', yes: true }), { type: 'close' })
    expect(u.cats[cat]!.at).toBe('trial')
    expect([E.spare(u).branch, E.spare(u).hall]).toEqual([STAYS - 1, hall])
    u = { ...later(u, 3), phase: 'evening' }
    expect(E.formalOf(u)).toBe(cat)
    expect(E.step(u, { type: 'formal', yes: false, back: true }).cats[cat]!.at).toBe('branch')
  })
  it('施設へ戻れるのは、大部屋に寝床がある時', () => {
    const { s } = opened(), cat = E.postCats(s)[0], t = E.step(s, { type: 'post', cat, to: 'branch' })
    const back = E.step(t, { type: 'post', cat, to: 'hall' })
    expect(back.cats[cat]).toMatchObject({ at: 'hall' })
    expect(back.cats[cat]!.away).toBeFalsy()
    const beds = E.catsAt(back, 'hall').map((c) => back.cats[c]!.spot)
    expect(new Set(beds).size).toBe(beds.length)
  })
  it('予約の人が来た時の言葉は、どの様子にも三つずつある', () => { for (const l of Object.values(QUIET)) { expect(l).toHaveLength(3); for (const t of l) expect(t).toContain('{cat}') } })
})

describe('トライアル先を訪ねる', () => {
  /** pair を、それぞれの家へ、昨日送り出したところ */
  const sent = (homes: [Cat, string][]): E.Loop => ({ ...winter, letters: [], cats: { ...winter.cats, ...Object.fromEntries(homes.map(([c, family], spot) => [c, { at: 'trial', spot, since: winter.day - 1, came: 1, stage: 3, grew: 1, vet: true, tried: [], rest: 1, family } as E.Life])) } })
  const other = E.castOf(winter).filter((c) => winter.cats[c]?.at === 'trial')
  const calm = (s: E.Loop): E.Loop => ({ ...s, cats: Object.fromEntries(Object.entries(s.cats).filter(([c]) => !other.includes(c as Cat))) as E.Loop['cats'] })
  const [one, two] = Object.entries(SIBLINGS)[0] as [Cat, Cat]
  const go = (s: E.Loop, cat: Cat, pick: 0 | 1 = 0) => E.step(E.step(E.step(s, { type: 'visit', cat }), { type: 'say', pick }), { type: 'close' })
  it('始まった次の日から、一度だけ。午前か午後を一つ使う', () => {
    const s = calm(sent([['mugi', 'aoki']]))
    expect(E.onTrial({ ...s, day: s.day - 1 })).toEqual([])
    expect(E.onTrial(s)).toEqual(['mugi'])
    const open = E.step(s, { type: 'visit', cat: 'mugi' })
    expect(E.step(open, { type: 'close' })).toBe(open)
    const t = go(s, 'mugi')
    expect([t.used, E.onTrial(t)]).toEqual([1, []])
    expect(E.step(t, { type: 'visit', cat: 'mugi' })).toBe(t)
    expect(validLoop(JSON.parse(JSON.stringify(t)))).toBe(true)
  })
  it('きょうだいは、同じ家なら一緒に、別々の家なら一軒ずつ', () => {
    const same = calm(sent([[one, 'aoki'], [two, 'aoki']])), apart = calm(sent([[one, 'aoki'], [two, 'terada']]))
    expect(E.onTrial(same)).toHaveLength(1)
    expect(E.onTrial(go(same, E.onTrial(same)[0]))).toEqual([])
    expect([...E.onTrial(apart)].sort()).toEqual([one, two].sort())
    expect(E.onTrial(go(apart, one))).toEqual([two])
  })
  it('どう答えても、訪ねなくても、最後の日に選べることと、その後は同じ', () => {
    const s = calm(sent([['mugi', 'aoki']])), night = (t: E.Loop): E.Loop => ({ ...later(t, 2), phase: 'evening' })
    const ends = [go(s, 'mugi', 0), go(s, 'mugi', 1), E.step(s, { type: 'rest' })].map(night)
    for (const back of [false, true]) for (const yes of [true, false]) {
      const [a, b, c] = ends.map((t) => { expect(E.formalOf(t)).toBe('mugi'); const { cats, coins, letters } = E.step(t, { type: 'formal', yes, back }); return JSON.stringify({ cats: { ...cats, mugi: { ...cats.mugi, told: null } }, coins, letters }) })
      expect(a).toBe(b); expect(a).toBe(c)
    }
  })
  it('まだ慣れない猫の家では、慣れた後のような相談は出ない', () => {
    const s = calm(sent([['mugi', 'aoki']])), shy: E.Loop = { ...s, cats: { ...s.cats, mugi: { ...s.cats.mugi!, stage: 1 } } }
    for (let n = 0; n < 24; n++) { const sc = E.step({ ...shy, did: { ...s.did, visit: n } }, { type: 'visit', cat: 'mugi' }).scene; expect(sc?.k === 'visit' && ASKS[sc.ask].near).toBeUndefined() }
  })
  it('言葉は重ならず、どの様子にも四つある', () => {
    for (const l of Object.values(SEE)) { expect(l).toHaveLength(4); for (const t of l) expect(t).toContain('{cat}') }
    const all = ASKS.flatMap((a) => [a.text, ...a.picks.flatMap((p) => [p.label, p.text, p.last])])
    expect(new Set(all).size).toBe(all.length)
  })
})

describe('続けて遊ぶ', () => {
  it.each([1, 2])('活動も駅前も、でたらめに使って、冬から先の四つの季節を終えられる %i', (seed) => {
    const s = reach(seed, 7, (t, roll) => {
      t = rich(t)
      if (t.phase === 'day' && E.civics(t).length && roll(3) === 0) t = goOut(t, E.civics(t)[0], roll(2) as 0 | 1)
      const o = helpOf(t); for (let i = 0; i < 2; i++) if (o.length) t = E.step(t, o[roll(o.length)])
      expect(E.spare(t).branch).toBeGreaterThanOrEqual(0)
      return t
    })
    expect(s.season).toBe(7)
    for (const a of ACT_IDS) expect(E.rounds(s, a)).toBeGreaterThan(0)
  }, 300_000)
  it('前の版の記録に、町と駅前のことを足して、続けられる', () => {
    const { civic: _, ...old } = JSON.parse(JSON.stringify(winter)) as E.Loop, { branch: __, ...built } = old.site.built, { civic: ___, ...did } = old.did
    const s = withTeam({ ...old, site: { ...old.site, built }, did } as unknown as E.Loop)
    expect(validLoop(s)).toBe(true)
    expect(s.civic).toEqual(E.noCivic())
    expect(E.civics(later(s)).length).toBe(3)
    expect(LAST).toBe(18)
  })
})
