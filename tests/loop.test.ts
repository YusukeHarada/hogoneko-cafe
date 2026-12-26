import { describe, expect, it } from 'vitest'
import { FURNITURE_IDS } from '../src/data/furniture.ts'
import { BOND, CAT_IDS, CATS, PAIRS, SIZES } from '../src/loop/data.ts'
import { askOf, BOOK, canBuy, catAt, catsOf, cellsOf, dice, entry, goodsOf, guestAt, newLoop, offers, put, runDay, shineOf, step, type Loop } from '../src/loop/engine.ts'
import { parseLoop } from '../src/loop/save.ts'

/** でたらめに置いて、一日を進める */
const day = (s: Loop, roll: (n: number) => number, yes = true): Loop => {
  const cells = cellsOf(s).filter((c) => !guestAt(s, c)), what = [...catsOf(s), ...goodsOf(s)]
  for (let i = 0; i < 9; i++) s = put(s, what[roll(what.length)], cells[roll(cells.length)]) ?? s
  if (!catsOf(s).some((c) => s.cats[c] !== null)) s = put(s, catsOf(s)[0], cells[0])!
  s = step(s, { type: 'open' })
  for (let i = 0; askOf(s) && i < 30; i++) s = step(s, { type: 'answer', yes })
  const buy = offers(s).find((o) => canBuy(s, o))
  if (buy) s = step(s, { type: 'buy', offer: buy })
  return step(s, { type: 'next' })
}

describe('カフェの一日', () => {
  it('掃除は一日に一度だけ評判が上がり、落ちる毛は多くならない。前の記録も読める', () => {
    let s = put(put(newLoop(1), 'mugi', 1)!, 'kohaku', 8)!
    s = step(s, { type: 'open' })
    for (const t of s.result!.fur) expect(t.n).toBeLessThanOrEqual(6)
    const once = step(s, { type: 'sweep' })
    expect(once.clean).toBe(shineOf(s))
    expect(step(once, { type: 'sweep' })).toBe(once)
    expect(step(s, { type: 'next' })).toEqual(step(once, { type: 'next' }))
    const { clean: _c, tool: _t, ...old } = newLoop(1)
    expect(parseLoop(JSON.stringify(old))).toEqual(newLoop(1))
    const { clean: _d, ...hair } = s
    expect(parseLoop(JSON.stringify({ ...hair, fur: { mugi: 9000 }, result: { ...s.result, shine: undefined } }))).toMatchObject({ clean: 0, result: { fur: [], swept: true } })
  })
  it('同じ朝に同じ置き方なら、同じ結果になる', () => {
    const run = () => { const roll = dice(3, 1, 1); let s = newLoop(42); for (let i = 0; i < 12; i++) s = day(s, roll); return s }
    expect(run()).toEqual(run())
  })
  it('どの日も次へ進めて、記録も読み直せる', () => {
    for (let g = 0; g < 40; g++) {
      const roll = dice(g, 1, 1)
      let s = newLoop(g)
      for (let d = 1; d <= 30; d++) {
        expect(parseLoop(JSON.stringify(s))).toEqual(s)
        s = day(s, roll, g % 2 === 0)
        expect(s.day).toBe(d + 1)
        expect(s.coins).toBeGreaterThanOrEqual(0)
        expect(catsOf(s).length).toBeGreaterThanOrEqual(2)
        expect(new Set(s.found).size).toBe(s.found.length)
        for (const x of s.today.guests) expect(catAt(s, x.cell)).toBeNull()
      }
    }
  })
  it('ひとつのつながりで、同じ猫と同じ客は一度だけ動く', () => {
    let s = newLoop(5)
    const roll = dice(8, 8, 8)
    for (let i = 0; i < 25; i++) {
      s = day(s, roll)
      const keys = runDay(s).steps.map((x) => `${x.chain}:${x.kind}:${x.kind === 'cat' ? x.cat : x.guest}`)
      expect(new Set(keys).size).toBe(keys.length)
    }
  })
  it('図鑑のしぐさは、すべて出せる', () => {
    const base: Loop = { ...newLoop(1), size: 3, cats: Object.fromEntries(CAT_IDS.map((c) => [c, null])), goods: Object.fromEntries(FURNITURE_IDS.map((f) => [f, null])) }
    const seen = new Set<string>()
    const room = (cats: Loop['cats'], goods: Loop['goods'], guest: 'guest1' | 'guest2' | 'hayashi' | 'yamaguchi', cell: number) =>
      runDay({ ...base, cats: { ...base.cats, ...cats }, goods: { ...base.goods, ...goods }, today: { guests: [{ id: guest, cell }], moods: {}, wish: null, arrived: null } }).fresh.forEach((x) => seen.add(x))
    for (const guest of ['guest1', 'guest2', 'hayashi', 'yamaguchi'] as const) {
      for (const c of CAT_IDS) { for (const f of FURNITURE_IDS) room({ [c]: 2 }, { [f]: 2 }, guest, 1); room({ [c]: 2 }, {}, guest, 1); room({ [c]: 5 }, {}, guest, 0) }
      // 客の隣の猫から、客に届かない所の猫へ
      for (const p of PAIRS) for (const f of [null, ...FURNITURE_IDS]) room({ [p.from]: 1, [p.to]: 2 }, f ? { [f]: 1 } : {}, guest, 0)
    }
    expect(BOOK.filter((b) => !seen.has(b.id)).map((b) => b.id)).toEqual([])
    expect(new Set(BOOK.map((b) => b.id)).size).toBe(BOOK.length)
  })
  it('あずきは、猫が隣にいると休む', () => {
    const s: Loop = { ...newLoop(1), cats: { azuki: 1, mugi: 0 }, goods: {}, today: { guests: [{ id: 'ogawa', cell: 2 }], moods: {}, wish: null, arrived: null } }
    expect(runDay(s).rests).toContain('azuki')
    expect(runDay({ ...s, cats: { azuki: 1, mugi: null } }).rests).not.toContain('azuki')
  })
  it('待ってもらうとまた聞かれ、送り出すと次の猫が早く来て、写真が届く', () => {
    let s: Loop = { ...newLoop(1), cats: { mugi: 1, kohaku: null, sumi: null, hachi: null }, phase: 'evening', bonds: { 'yamaguchi:sumi': BOND } }
    s = step({ ...s, result: runDay(s) }, { type: 'answer', yes: false })
    expect(s.bonds['yamaguchi:sumi']).toBe(BOND - 2)
    const asks = (['yamaguchi', 'ogawa', 'hayashi', 'sakaki'] as const).flatMap((g) => CAT_IDS.map((c) => askOf({ ...s, cats: { ...s.cats, [c]: null }, bonds: { [`${g}:${c}`]: BOND } }))).filter((a) => a?.go)
    expect(asks.length).toBeGreaterThan(0)
    const { guest, cat } = asks[0]!
    const sent = step({ ...s, cats: { ...s.cats, [cat]: null }, bonds: { [`${guest}:${cat}`]: BOND } }, { type: 'answer', yes: true })
    expect(sent.homes).toHaveLength(1)
    const next = step(sent, { type: 'next' })
    expect(next.today.arrived).not.toBeNull()
    expect(entry(runDay({ ...next, today: { ...next.today, guests: [{ id: guest, cell: 2 }] } }).photos[0]).id).toContain(cat)
  })
  it('広さの決まりを超えて置けない', () => {
    let s: Loop = { ...newLoop(1), cats: { mugi: 1, kohaku: 7, sumi: 8, hachi: null } }
    expect(put(s, 'hachi', 9)).toBeNull()
    expect(put(s, 'hachi', 1)?.cats).toMatchObject({ hachi: 1, mugi: null })
    expect(put(s, 'mugi', 5)).toBeNull()
    s = { ...s, size: SIZES.length - 1 }
    expect(put(s, 'hachi', 5)?.cats.hachi).toBe(5)
    for (const c of CAT_IDS) expect(CATS[c].notices.length).toBeGreaterThan(0)
  })
  it('壊れた記録は、読まない', () => {
    for (const raw of [null, '', '{}', '{"v":1}', JSON.stringify({ ...newLoop(1), size: 9 }), JSON.stringify({ ...newLoop(1), cats: { nobody: 1 } })]) expect(parseLoop(raw)).toBeNull()
  })
})
