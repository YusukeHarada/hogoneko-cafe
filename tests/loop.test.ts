import { describe, expect, it } from 'vitest'
import { FURNITURE_IDS } from '../src/data/furniture.ts'
import { BOND, CAT_IDS, PAIRS, SIZES, STATE_IDS } from '../src/loop/data.ts'
import { askOf, BOOK, canBuy, catAt, catsOf, cellsOf, dice, entry, goodsOf, guestAt, happy, newLoop, offers, put, runDay, shineOf, stateOf, step, type Loop, type Wish } from '../src/loop/engine.ts'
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
  it('どの朝も、少なくとも一人は喜ばせられる', () => {
    for (let g = 0; g < 12; g++) {
      const roll = dice(g, 2, 2)
      let s = newLoop(g)
      for (let d = 1; d <= 25; d++) {
        const cells = cellsOf(s)
        // 猫を全部奥へ下げてから、二匹と家具ひとつまでを試す
        const bare: Loop = { ...s, cats: Object.fromEntries(catsOf(s).map((c) => [c, null])) }
        const ways = catsOf(s).flatMap((c) => cells.flatMap((x) => { const t = put(bare, c, x); return t ? [t, ...goodsOf(s).flatMap((f) => put(t, f, x) ?? []), ...catsOf(s).filter((o) => o !== c).flatMap((o) => cells.filter((y) => y !== x).flatMap((y) => put(t, o, y) ?? []))] : [] }))
        expect(ways.some((t) => t.today.guests.some((x) => happy(t, x))), `${g}-${d}`).toBe(true)
        s = day(s, roll)
      }
    }
  })
  const base: Loop = { ...newLoop(1), size: 3, cats: Object.fromEntries(CAT_IDS.map((c) => [c, null])), goods: Object.fromEntries(FURNITURE_IDS.map((f) => [f, null])) }
  const room = (cats: Loop['cats'], goods: Loop['goods'], cell: number, wish: Wish = { k: 'any' }): Loop =>
    ({ ...base, cats: { ...base.cats, ...cats }, goods: { ...base.goods, ...goods }, today: { guests: [{ id: 'mori', cell, wish }], moods: {}, arrived: null } })
  it('図鑑のしぐさは、すべて出せる', () => {
    const seen = new Set<string>()
    const see = (s: Loop) => runDay(s).fresh.forEach((x) => seen.add(x))
    for (const c of CAT_IDS) { for (const f of FURNITURE_IDS) see(room({ [c]: 2 }, { [f]: 2 }, 1)); see(room({ [c]: 2 }, {}, 1)); see(room({ [c]: 5 }, {}, 0)) }
    for (const p of PAIRS) see(room({ [p.from]: 1, [p.to]: 2 }, {}, 5))
    expect(BOOK.filter((b) => !seen.has(b.id)).map((b) => b.id)).toEqual([])
    expect(new Set(BOOK.map((b) => b.id)).size).toBe(BOOK.length)
  })
  it('望みは、隣の猫の様子・場所・数・名前で決まる', () => {
    const glad = (s: Loop) => happy(s, s.today.guests[0])
    for (const state of STATE_IDS) expect(CAT_IDS.filter((c) => glad(room({ [c]: 2 }, {}, 1, { k: 'state', state })))).toEqual(CAT_IDS.filter((c) => stateOf(base, c) === state))
    expect(glad(room({ mugi: 2 }, {}, 1, { k: 'state', state: 'sleep' }))).toBe(false)
    expect(glad(room({ mugi: 2 }, { cushion: 2 }, 1, { k: 'state', state: 'sleep' }))).toBe(true)
    expect(glad(room({ mugi: 3 }, {}, 1, { k: 'any' }))).toBe(false)
    expect(glad(room({ mugi: 2 }, { box: 2 }, 1, { k: 'place', good: 'box' }))).toBe(true)
    expect(glad(room({ mugi: 2 }, {}, 1, { k: 'two' }))).toBe(false)
    expect(glad(room({ mugi: 2, kohaku: 0 }, {}, 1, { k: 'two' }))).toBe(true)
    expect(glad(room({ mugi: 2 }, {}, 1, { k: 'cat', cat: 'sumi' }))).toBe(false)
    const s = room({ mugi: 2 }, {}, 1, { k: 'state', state: 'play' })
    expect(runDay(s).smiles).toEqual([])
    expect(runDay({ ...s, treated: 'mugi' }).smiles).toEqual(['mori'])
  })
  it('あずきは、猫が隣にいると休む', () => {
    expect(runDay(room({ azuki: 1, mugi: 0 }, {}, 2)).rests).toContain('azuki')
    expect(runDay(room({ azuki: 1 }, {}, 2)).rests).not.toContain('azuki')
  })
  it('望みの決まりが入る前の記録は、その日の朝から続けられる', () => {
    const s = day(day(newLoop(4), dice(1, 1, 1)), dice(2, 2, 2))
    const old = { ...s, today: { guests: s.today.guests.map(({ id, cell }) => ({ id, cell })), moods: { mugi: 'chatty' }, wish: 'mugi:box', arrived: null } }
    for (const x of [old, { ...old, phase: 'evening', result: { steps: [], best: 3, smiles: 9, fresh: [], fur: [], shine: 0, swept: true } }]) {
      const got = parseLoop(JSON.stringify(x))!
      expect(got).toMatchObject({ day: s.day, coins: s.coins, goods: s.goods, found: s.found, phase: 'morning' })
      expect(got.today.guests.every((g) => g.wish)).toBe(true)
      expect(step(step(got, { type: 'put', what: 'mugi', cell: cellsOf(got).find((c) => !guestAt(got, c))! }), { type: 'open' }).phase).toBe('evening')
    }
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
    expect(entry(runDay({ ...next, today: { ...next.today, guests: [{ id: guest, cell: 2, wish: { k: 'any' } }] } }).photos[0]).id).toContain(cat)
  })
  it('広さの決まりを超えて置けない', () => {
    let s: Loop = { ...newLoop(1), cats: { mugi: 1, kohaku: 7, sumi: 8, hachi: null } }
    expect(put(s, 'hachi', 9)).toBeNull()
    expect(put(s, 'hachi', 1)?.cats).toMatchObject({ hachi: 1, mugi: null })
    expect(put(s, 'mugi', 5)).toBeNull()
    s = { ...s, size: SIZES.length - 1 }
    expect(put(s, 'hachi', 5)?.cats.hachi).toBe(5)
  })
  it('壊れた記録は、読まない', () => {
    for (const raw of [null, '', '{}', '{"v":1}', JSON.stringify({ ...newLoop(1), size: 9 }), JSON.stringify({ ...newLoop(1), cats: { nobody: 1 } })]) expect(parseLoop(raw)).toBeNull()
  })
})
