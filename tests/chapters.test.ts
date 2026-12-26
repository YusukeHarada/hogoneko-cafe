import { describe, expect, it } from 'vitest'
import { GUEST_IDS, NEWCOMER_IDS, ROOM_IDS, ROOMS, TALKS, TOOL_IDS, type Newcomer, type Room, type Tool } from '../src/data/chapters.ts'
import { CASE_IDS, type CaseId } from '../src/data/town.ts'
import { KIN, type KinHow } from '../src/data/kin.ts'
import { APPLICANT_IDS } from '../src/data/applicants.ts'
import { askKin, deepCount, kinFor, learned, movesOf, moveTown, newTown, type Town } from '../src/game/town.ts'
import { guestsOf, homes, inRoom, newLater, openDay, staying, stepLater, talk, traces, validLater, week, type Later, type LaterStep } from '../src/game/chapters.ts'
import { kinOf, newGame, step } from '../src/game/engine.ts'
import { parseSave } from '../src/game/save.ts'

const layouts: Later['rooms'][] = []
for (const a of ROOM_IDS) for (const b of ROOM_IDS) for (const c of ROOM_IDS) for (const d of ROOM_IDS) {
  const rooms = { azuki: a, shiratama: b, hachi: c, maru: d }
  if (ROOM_IDS.every((r) => Object.values(rooms).filter((x) => x === r).length <= ROOMS[r].size)) layouts.push(rooms)
}
const pairs: Tool[][] = TOOL_IDS.flatMap((a, i) => TOOL_IDS.slice(i + 1).map((b) => [a, b]))
const troubles = (rooms: Record<Newcomer, Room | null>, tools: Tool[] = []) => week({ ...newLater(), rooms, tools }).filter((n) => !n.calm).length
const act = (l: Later, s: LaterStep, a: Parameters<typeof stepLater>[2], index = 0) => stepLater(l, { type: 'later', step: s, index }, a)

describe('第2章 保護施設', () => {
  it('部屋を選ぶだけでは誰かに気になる様子が残り、工夫を足せば、答えはひとつではない', () => {
    expect(Math.min(...layouts.map((r) => troubles(r)))).toBe(1)
    const good = layouts.filter((r) => pairs.some((t) => troubles(r, t) === 0))
    expect(good.length).toBeGreaterThan(2)
    expect(good.length).toBeLessThan(layouts.length)
    expect(new Set(good.flatMap((r) => pairs.filter((t) => troubles(r, t) === 0).map(String))).size).toBeGreaterThan(1)
  })
  it('いっぱいの部屋を選ぶと入れ替わり、定員をこえない', () => {
    let l = newLater()
    l = act(l, 'rooms', { type: 'room', cat: 'azuki', room: 'small' })!.later
    expect(act(l, 'rooms', { type: 'next' })).toBeNull()
    l = act(l, 'rooms', { type: 'room', cat: 'maru', room: 'sunny' })!.later
    l = act(l, 'rooms', { type: 'room', cat: 'maru', room: 'small' })!.later
    expect([l.rooms.azuki, inRoom(l, 'small')]).toEqual(['sunny', ['maru']])
  })
})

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
    expect(validLater({ ...newLater(), town: u })).toBe(true)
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
  it('公園の相談を町の人と進めた時だけ、榊さんがカフェに来る', () => {
    const town = deep(all(), 'park')!
    expect(guestsOf({ ...newLater(), town })).toContain('sakaki')
    expect(guestsOf(newLater())).toHaveLength(3)
    expect(act({ ...newLater(), town }, 'reply', { type: 'next' }, 2)!.to).toMatchObject({ step: 'guest', index: 3 })
  })
  it('力を合わせた相談は、カフェに残る', () => {
    const lease = deep(all(), 'lease')!, many = deep(all(), 'many')!, lost = deep(all(), 'lost')!
    const l: Later = { ...newLater(), town: lease }
    expect(guestsOf(l)).toEqual(['yamaguchi', 'ogawa', 'hayashi', 'nakano'])
    expect(act(l, 'guest', { type: 'introduce', cat: 'hachi' }, 3)!.later.guests).toEqual({ nakano: 'hachi' })
    const m: Later = { ...newLater(), town: many, floor: ['azuki'], rules: ['lift', 'behind', 'toys'] }
    expect(openDay(m)[0].calm).toBe(true)
    expect(openDay({ ...m, town: newTown() })[0].calm).toBe(false)
    expect(talk(m, 'ogawa', 'azuki').after).toBeTruthy()
    expect(traces({ ...newLater(), town: lost })).toHaveLength(2)
    expect(traces(newLater())).toEqual([])
  })
  it('家族の手伝いがなかった頃の記録にも、頼める家族を足す', () => {
    const g = newGame(), { kin: _k, asked: _a, ...town } = newTown()
    const s = parseSave(JSON.stringify({ ...g, interviews: { ...g.interviews, saeki: { ...g.interviews.saeki, status: 'done' } }, later: { ...newLater(), town: { ...town, days: 6 } }, scene: { type: 'later', step: 'town', index: 0 } }))!
    expect(s.later!.town).toMatchObject({ days: 6, kin: ['saeki'], asked: {} })
  })
  it('相談がなかった頃の記録も、続きから遊べる', () => {
    const old = (step: string) => parseSave(JSON.stringify({ ...newGame(), later: { ...newLater(), town: undefined }, scene: { type: 'later', step, index: 0 } }))!.later!.town
    expect(old('week1')).toEqual(newTown())
    expect(old('rules')).toBeNull()
  })
})

describe('第3章 保護猫カフェ', () => {
  it('貼った約束で、店に出た猫の様子と、紹介の話が変わる', () => {
    const l: Later = { ...newLater(), rules: ['behind', 'toys', 'few'], floor: ['shiratama', 'maru'] }
    expect(openDay(l).map((n) => n.calm)).toEqual([true, true, true, false])
    expect(talk(l, 'ogawa', 'shiratama').after).toBeTruthy()
    expect(talk(l, 'ogawa', 'maru').after).toBeNull()
    expect(act(l, 'open', { type: 'rule', rule: 'lift' })!.later.rules).toHaveLength(4)
  })
  it('どの人にも合う猫が二匹以上いて、三人とも迎えられる組み合わせが二つ以上ある', () => {
    for (const g of GUEST_IDS) expect(NEWCOMER_IDS.filter((c) => TALKS[g][c].go && !TALKS[g][c].rule).length + NEWCOMER_IDS.filter((c) => TALKS[g][c].rule).length).toBeGreaterThan(1)
    let all = 0
    for (const a of NEWCOMER_IDS) for (const b of NEWCOMER_IDS) for (const c of NEWCOMER_IDS) if (new Set([a, b, c]).size === 3 && homes({ ...newLater(), rules: ['lift', 'behind', 'toys'], guests: { yamaguchi: a, ogawa: b, hayashi: c } }).length === 3) all++
    expect(all).toBeGreaterThan(1)
  })
  it('迎えられた猫は、次の人に紹介できない', () => {
    const l: Later = { ...newLater(), guests: { yamaguchi: 'maru' } }
    expect(staying(l)).not.toContain('maru')
    expect(act(l, 'guest', { type: 'introduce', cat: 'maru' }, 1)).toBeNull()
  })
})

describe('章のつながりと記録', () => {
  it('第1章だけで終わった前の記録からも、第2章へ進める', () => {
    const { later: _, ...old } = { ...newGame(), day: 30, epilogue: true, opened: true, queue: [], scene: { type: 'album' as const } }
    const s = parseSave(JSON.stringify(old))!
    expect(step(s, { type: 'next' }).scene).toEqual({ type: 'later', step: 'spring', index: 0 })
  })
  it('第1章から家にいる猫も、カフェで紹介できる。前の記録にも一覧を足す', () => {
    const s = parseSave(JSON.stringify({ ...newGame(), rescue: 'accept', places: { mugi: 'self', sumi: 'home', kohaku: 'formal' }, later: { ...newLater(), elders: undefined }, scene: { type: 'later', step: 'guest', index: 0 } }))!
    expect(s.later!.elders).toEqual(['sumi', 'kiji'])
    expect(step(s, { type: 'introduce', cat: 'mugi' })).toBe(s)
    const t = step(s, { type: 'introduce', cat: 'sumi' })
    expect(homes(t.later!).map((h) => h.cat)).toEqual(['sumi'])
    expect(staying(t.later!)).not.toContain('sumi')
  })
  it('壊れた章の記録は読まない', () => {
    const s = { ...newGame(), later: newLater(), scene: { type: 'later', step: 'rooms', index: 0 } }
    expect(parseSave(JSON.stringify(s))).not.toBeNull()
    for (const bad of [{ ...s, later: null }, { ...s, scene: { type: 'later', step: 'x', index: 0 } }, { ...s, scene: { type: 'later', step: 'meet', index: 9 } }, { ...s, later: { ...s.later, rooms: {} } }]) expect(parseSave(JSON.stringify(bad))).toBeNull()
    expect(validLater(newLater())).toBe(true)
  })
})
