import { beforeEach, expect, test, vi } from 'vitest'
import { newGame } from '../src/game/engine.ts'
import { clearGame, copyGame, freeSlot, KEY, keyOf, lastSlot, leaveGame, listGames, readGame, saveGame, SLOTS } from '../src/game/save.ts'

let box: Map<string, string>
beforeEach(() => {
  box = new Map()
  vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) })
})
const at = (day: number) => ({ ...newGame(), day })

test('分けられる前の記録は、そのまま一つ目に出て、続きから遊べる', () => {
  box.set(KEY, JSON.stringify(at(5)))
  expect(lastSlot()).toBe(1)
  expect(listGames().map((k) => [k.slot, k.game?.day, k.at])).toEqual([[1, 5, null]])
  expect(freeSlot()).toBe(2)
})
test('記録は混ざらず、最後に遊んだ物が続きになる', () => {
  saveGame(at(3), 1); saveGame(at(9), 2)
  expect([readGame(1).game?.day, readGame(2).game?.day, lastSlot()]).toEqual([3, 9, 2])
  saveGame(at(4), 1)
  expect([readGame(1).game?.day, readGame(2).game?.day, lastSlot()]).toEqual([4, 9, 1])
})
test('写すと、元の記録を進めても、写した方は変わらない。続きから遊ぶ記録も変わらない', () => {
  saveGame(at(3), 1)
  expect(copyGame(1)).toBe(2)
  expect(lastSlot()).toBe(1)
  saveGame(at(8), 1)
  expect(readGame(2).game?.day).toBe(3)
})
test('全部使っている時は、写せず、どれも上書きしない', () => {
  for (const n of SLOTS) saveGame(at(n), n)
  expect([freeSlot(), copyGame(1)]).toEqual([null, null])
  expect(SLOTS.map((n) => readGame(n).game?.day)).toEqual([...SLOTS])
})
test('消すのは一つだけで、続きは残っている物になる', () => {
  saveGame(at(3), 1); saveGame(at(9), 2)
  clearGame(2)
  expect(listGames().map((k) => k.slot)).toEqual([1])
  expect([lastSlot(), freeSlot()]).toEqual([1, 2])
})
test('読めない記録は、空きとして使われない。控えも残る', () => {
  box.set(keyOf(1), '{こわれた')
  expect(listGames()[0]).toMatchObject({ slot: 1, game: null, trouble: 'all' })
  expect(freeSlot()).toBe(2)
  expect(box.get(`${KEY}:kept`)).toBe('{こわれた')
})
test('開けない記録から離れると、記録は残り、続きには出ない', () => {
  saveGame(at(3), 1); leaveGame()
  expect([lastSlot(), listGames().length]).toEqual([null, 1])
  saveGame(at(1), 2)
  expect(lastSlot()).toBe(2)
})
test('覚え書きが壊れていても、記録は読める。残せない環境では、残せないと分かる', () => {
  saveGame(at(3), 2); box.set(`${KEY}:slots`, '[')
  expect([lastSlot(), readGame(2).game?.day]).toEqual([2, 3])
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error() }, setItem: () => { throw new Error() }, removeItem: () => { throw new Error() } })
  expect([saveGame(at(1), 1), listGames().length, copyGame(1), lastSlot()]).toEqual([false, 0, null, null])
})
