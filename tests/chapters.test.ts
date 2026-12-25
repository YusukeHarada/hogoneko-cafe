import { describe, expect, it } from 'vitest'
import { GUEST_IDS, NEWCOMER_IDS, ROOM_IDS, ROOMS, TALKS, TOOL_IDS, type Newcomer, type Room, type Tool } from '../src/data/chapters.ts'
import { homes, inRoom, newLater, openDay, staying, stepLater, talk, validLater, week, type Later, type LaterStep } from '../src/game/chapters.ts'
import { newGame, step } from '../src/game/engine.ts'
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
  it('壊れた章の記録は読まない', () => {
    const s = { ...newGame(), later: newLater(), scene: { type: 'later', step: 'rooms', index: 0 } }
    expect(parseSave(JSON.stringify(s))).not.toBeNull()
    for (const bad of [{ ...s, later: null }, { ...s, scene: { type: 'later', step: 'x', index: 0 } }, { ...s, scene: { type: 'later', step: 'meet', index: 9 } }, { ...s, later: { ...s.later, rooms: {} } }]) expect(parseSave(JSON.stringify(bad))).toBeNull()
    expect(validLater(newLater())).toBe(true)
  })
})
