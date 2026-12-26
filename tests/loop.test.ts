import { describe, expect, it } from 'vitest'
import { FURNITURE_IDS } from '../src/data/furniture.ts'
import { BOND, CAT_IDS, CATS, FAVOR, PAIRS, poseOf, TRIAL, SIZES, STATE_IDS, type Cat } from '../src/loop/data.ts'
import { askOf, BOOK, canBuy, catsOf, dice, entry, FLOOR, goodAt, goodsOf, guestAt, happy, newLoop, offers, outOf, pairs, intake, lively, newsOf, nightCats, put, runDay, shineOf, show, spots, step, tired, type Loop, type Wish } from '../src/loop/engine.ts'
import { parseLoop } from '../src/loop/save.ts'

/** でたらめに選んで、一日を進める */
const day = (s: Loop, roll: (n: number) => number, yes = true): Loop => {
  const cells = FLOOR.filter((c) => !guestAt(s, c)), what = goodsOf(s), cats = catsOf(s)
  for (let i = 0; i < 4; i++) s = put(s, what[roll(what.length)], cells[roll(cells.length)]) ?? s
  for (let i = 0; i < 6; i++) s = show(s, cats[roll(cats.length)]) ?? s
  s = step(s, { type: 'open' })
  for (let i = 0; askOf(s) && i < 30; i++) s = step(s, { type: 'answer', yes })
  const night = nightCats(s)
  if (night.length && roll(2)) s = step(s, { type: 'night', cat: night[roll(night.length)] })
  const buy = offers(s).find((o) => canBuy(s, o))
  if (buy) s = step(s, { type: 'buy', offer: buy })
  return step(s, { type: 'next' })
}

describe('カフェの一日', () => {
  it('掃除は一日に一度だけ評判が上がり、落ちる毛は多くならない。前の記録も読める', () => {
    let s = show(show(newLoop(1), 'mugi')!, 'kohaku')!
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
        for (const x of s.today.guests) expect(goodAt(s, x.cell)).toBeNull()
        expect(outOf(s)).toEqual([])
      }
    }
  })
  const all = (cats: Cat[]) => Object.fromEntries(CAT_IDS.map((c) => [c, cats.includes(c)]))
  const base: Loop = { ...newLoop(1), day: 3, size: 3, cats: all([]), goods: Object.fromEntries(FURNITURE_IDS.map((f) => [f, null])), rest: {} }
  const room = (cats: Cat[], wishes: Wish[], more: Partial<Loop> = {}): Loop =>
    ({ ...base, cats: all(cats), today: { guests: wishes.map((wish, i) => ({ id: (['mori', 'guest1', 'neighbor'] as const)[i], cell: i * 2, wish })), moods: {}, arrived: null }, ...more })
  it('出せる猫がいる朝は、必ず一人は喜ばせられる。前の日の予告の通りに来る', () => {
    for (let g = 0; g < 60; g++) {
      const roll = dice(g, 2, 2)
      let s = newLoop(g)
      for (let d = 1; d <= 25; d++) {
        const some = (n: number, t: Loop): boolean => t.today.guests.some((x) => happy(t, x)) || (n > 0 && catsOf(t).some((c) => !t.cats[c] && !tired(t, c) && some(n - 1, { ...t, cats: { ...t.cats, [c]: true } })))
        if (catsOf(s).some((c) => !tired(s, c) && c !== s.today.arrived)) expect(some(3, s), `${g}-${d}`).toBe(true)
        const told = s.plan, near = intake(s)
        // 個室の猫は、まだ出せない
        if (near) { expect(s.cats[near.cat]).toBeUndefined(); expect(show(s, near.cat)).toBeNull() }
        s = day(s, roll)
        if (s.today.arrived && !s.homes.length && !s.trials.length) expect(near?.cat).toBe(s.today.arrived)
        told.forEach((p, i) => { expect(s.today.guests[i].id).toBe(p.id); if (s.today.guests[i].wish.k !== 'any') expect(s.today.guests[i].wish).toEqual(p.wish) })
      }
    }
  })
  it('猫は自分で居場所を選び、客や家具や、ほかの猫と重ならない', () => {
    const roll = dice(5, 5, 5)
    for (let g = 0; g < 10; g++) for (let s = newLoop(g), d = 0; d < 25; d++, s = day(s, roll)) {
      let t = s
      for (const c of catsOf(s)) t = show(t, c) ?? t
      for (const turn of [{}, { mugi: 1, kohaku: 2 }, { sumi: 5 }]) {
        const at = Object.values(spots(t, turn))
        expect(at).toHaveLength(outOf(t).length)
        expect(new Set(at).size).toBe(at.length)
        for (const x of at) { expect(guestAt(t, x)).toBeNull(); expect(FLOOR).toContain(x) }
      }
    }
  })
  it('図鑑のしぐさは、すべて出せる', () => {
    const seen = new Set<string>()
    const see = (s: Loop) => runDay(s).fresh.forEach((x) => seen.add(x))
    for (let d = 1; d < 60; d++) {
      for (const c of CAT_IDS) for (const f of FURNITURE_IDS) see(room([c], [{ k: 'any' }], { day: d, goods: { [f]: 3 } }))
      for (const c of CAT_IDS) for (const state of STATE_IDS) see(room([c], [{ k: 'any' }], { day: d, today: { guests: [{ id: 'mori', cell: 0, wish: { k: 'any' } }], moods: { [c]: state }, arrived: null } }))
      for (const c of CAT_IDS) see(room([c], [{ k: 'any' }], { day: d, rest: { [c]: 2 } }))
      for (const c of CAT_IDS) see({ ...room([], [{ k: 'any' }], { day: d }), cats: { [c]: false } })
      for (const p of PAIRS) see(room([p.from, p.to], [{ k: 'any' }], { day: d }))
    }
    for (const c of CAT_IDS) step({ ...room([], [{ k: 'any' }]), phase: 'evening', night: null, cats: { [c]: false } }, { type: 'night', cat: c }).found.forEach((x) => seen.add(x))
    expect(BOOK.filter((b) => !seen.has(b.id)).map((b) => b.id)).toEqual([])
    expect(new Set(BOOK.map((b) => b.id)).size).toBe(BOOK.length)
  })
  it('合う猫がカフェに出ると喜ぶ。一匹が相手をするのは、一人', () => {
    const glad = (s: Loop) => runDay({ ...s, cats: Object.fromEntries(outOf(s).map((c) => [c, true])) }).smiles.length
    for (const state of STATE_IDS) for (const c of CAT_IDS) expect(glad(room([c], [{ k: 'state', state }]))).toBe(CATS[c].usual === state ? 1 : 0)
    const pet: Wish = { k: 'state', state: 'pet' }
    expect(glad(room(['mugi'], [pet, pet]))).toBe(1)
    expect(glad(room(['mugi', 'azuki'], [pet, pet]))).toBe(2)
    // だれとでも合う客が先にいても、できるだけ多くの人が喜ぶ
    expect(glad(room(['mugi', 'kohaku'], [{ k: 'any' }, pet]))).toBe(2)
    expect(pairs(room(['mugi', 'kohaku'], [{ k: 'any' }, { k: 'cat', cat: 'mugi' }]))).toEqual({ mori: 'kohaku', guest1: 'mugi' })
    expect(glad(room(['mugi', 'kohaku'], [{ k: 'many' }]))).toBe(0)
    expect(glad(room(['mugi', 'kohaku', 'sumi'], [{ k: 'many' }]))).toBe(1)
    // 元気いっぱいなら二人まで。三人は無理
    expect(glad(room(['mugi'], [pet, pet, pet], { rest: { mugi: 2 } }))).toBe(2)
    // 好きな家具が店にあれば、もう一つの様子の人にも合う
    for (const c of CAT_IDS) {
      const { good, state } = FAVOR[c], w: Wish = { k: 'state', state }
      expect(CATS[c].usual).not.toBe(state)
      expect(glad(room([c], [w], { goods: { [good]: 3 } }))).toBe(1)
      expect(glad(room([c], [w], { goods: { [good]: null } }))).toBe(0)
    }
    expect(new Set(CAT_IDS.map((c) => FAVOR[c].good)).size).toBe(FURNITURE_IDS.length)
  })
  it('カフェに出た猫は次の日は休み、寝顔を見てもらえる。二日休むか、夜そばにいると、元気になる', () => {
    let s = step(step(newLoop(1), { type: 'show', cat: 'kohaku' }), { type: 'open' })
    expect(step(s, { type: 'night', cat: 'kohaku' })).toBe(s)
    s = step(s, { type: 'night', cat: 'sumi' })
    expect(step(s, { type: 'night', cat: 'mugi' })).toBe(s)
    s = step(s, { type: 'next' })
    expect([tired(s, 'kohaku'), lively(s, 'sumi'), lively(s, 'mugi')]).toEqual([true, true, true])
    expect(show(s, 'kohaku')).toBeNull()
    const doze: Loop = { ...s, cats: { kohaku: false }, today: { ...s.today, guests: [{ id: 'mori', cell: 2, wish: { k: 'state', state: 'sleep' } }] } }
    expect(pairs(doze)).toEqual({ mori: 'kohaku' })
    expect(runDay(doze).fresh).toContain('kohaku:rest')
    // だれも出さなくても、店は開けられる
    expect(step(s, { type: 'open' }).phase).toBe('evening')
    s = step(step(s, { type: 'open' }), { type: 'next' })
    expect([tired(s, 'kohaku'), lively(s, 'kohaku')]).toEqual([false, false])
  })
  it('しぐさの文には、合う姿が決まっている', () => {
    for (const b of BOOK) expect(poseOf(b.id)).toHaveLength(2)
    for (const id of ['kohaku:tower', 'shiratama:fresh', 'hachi:floor']) expect(poseOf(id)[0]).toBe('jump')
    for (const id of ['maru@pet', 'azuki:fresh']) expect(poseOf(id)[0]).toBe('belly')
  })
  it('あずきは、猫が多いと休む', () => {
    expect(runDay(room(['azuki', 'mugi', 'sumi', 'maru'], [{ k: 'cat', cat: 'azuki' }])).smiles).toEqual([])
    expect(runDay(room(['azuki', 'mugi'], [{ k: 'cat', cat: 'azuki' }])).smiles).toEqual(['mori'])
  })
  it('猫をマスに置いていた頃の記録は、その日の朝から続けられる', () => {
    const s = day(day(newLoop(4), dice(1, 1, 1)), dice(2, 2, 2))
    const { plan: _p, rest: _l, trials: _t, night: _n, early: _e, ...rest } = s
    const old = { ...rest, cats: Object.fromEntries(catsOf(s).map((c, i) => [c, i ? null : 7])), today: { ...s.today, guests: s.today.guests.map((g) => ({ ...g, wish: { k: 'place', good: 'box' } })) } }
    for (const x of [old, { ...old, treats: 0, phase: 'evening', result: { steps: [], best: 3, smiles: 9, fresh: [], fur: [], shine: 0, swept: true } }]) {
      const got = parseLoop(JSON.stringify(x))!
      expect(got).toMatchObject({ day: s.day, coins: s.coins, goods: s.goods, found: s.found, phase: 'morning' })
      expect(catsOf(got)).toEqual(expect.arrayContaining(catsOf(s)))
      expect(outOf(got)).toEqual([])
      expect(step(step(got, { type: 'show', cat: 'mugi' }), { type: 'open' }).phase).toBe('evening')
      expect(parseLoop(JSON.stringify({ ...x, treats: 2, last: ['mugi'] }))).toMatchObject({ coins: s.coins + 16, rest: { mugi: 0 } })
    }
  })
  it('待ってもらうとまた聞かれ、トライアルを経て家族になる。途中で知らせが、後で写真が届く', () => {
    let s: Loop = { ...newLoop(1), cats: { mugi: true, kohaku: false, sumi: false, hachi: false }, phase: 'evening', bonds: { 'yamaguchi:sumi': BOND } }
    s = step({ ...s, result: runDay(s) }, { type: 'answer', yes: false })
    expect(s.bonds['yamaguchi:sumi']).toBe(BOND - 2)
    const asks = (['yamaguchi', 'ogawa', 'hayashi', 'sakaki'] as const).flatMap((g) => CAT_IDS.map((c) => askOf({ ...s, cats: { ...s.cats, [c]: false }, bonds: { [`${g}:${c}`]: BOND } }))).filter((a) => a?.go)
    const { guest, cat } = asks[0]!
    s = step({ ...s, cats: { ...s.cats, [cat]: false }, bonds: { [`${guest}:${cat}`]: BOND } }, { type: 'answer', yes: true })
    expect(s).toMatchObject({ homes: [], trials: [{ cat, guest }] })
    expect(s.cats[cat]).toBeUndefined()
    const pass = (x: Loop) => step(step(x, { type: 'next' }), { type: 'open' })
    // 空いた分の新しい猫は、早めに個室へ入る
    expect(intake(step(s, { type: 'next' }))).not.toBeNull()
    s = pass(s)
    expect(newsOf(s)).toMatchObject({ cat, guest })
    for (let i = 1; i < TRIAL; i++) s = pass({ ...s, bonds: {} })
    expect(askOf(s)).toEqual({ guest, cat, go: true, formal: true })
    // 延ばしても、また同じように聞かれる
    const more = step(s, { type: 'answer', yes: false })
    expect(more.trials).toEqual([{ cat, guest, day: s.day }])
    const home = step(s, { type: 'answer', yes: true })
    expect(home).toMatchObject({ trials: [], homes: [{ cat, guest }] })
    const next = step(home, { type: 'next' })
    expect(entry(runDay({ ...next, today: { ...next.today, guests: [{ id: guest, cell: 2, wish: { k: 'any' } }] } }).photos[0]).id).toContain(cat)
  })
  it('決まった数を超えて、猫も家具も出せない。前から多く置いていた家具は、次の朝にしまわれる', () => {
    let s: Loop = { ...newLoop(1), cats: { mugi: true, kohaku: true, sumi: false } }
    // 前室には、家具を置けない
    expect(put(s, 'box', 15)).toBeNull()
    expect(show(s, 'sumi')).toBeNull()
    expect(show(show(s, 'mugi')!, 'sumi')?.cats).toMatchObject({ sumi: true, mugi: false })
    expect(put(s, 'box', 20)).toBeNull()
    expect(put(s, 'box', 14)?.goods).toMatchObject({ box: 14, cushion: 1 })
    s = { ...s, goods: { ...s.goods, plant: null } }
    expect(put(s, 'plant', 7)).toBeNull()
    const over: Loop = { ...s, goods: { ...s.goods, plant: 7 } }
    expect(put(over, 'plant', 8)?.goods.plant).toBe(8)
    expect(Object.values(step(step(over, { type: 'open' }), { type: 'next' }).goods).filter((x) => x !== null)).toHaveLength(SIZES[0].goods)
    expect(show({ ...s, size: SIZES.length - 1 }, 'sumi')?.cats.sumi).toBe(true)
  })
  it('壊れた記録は、読まない', () => {
    for (const raw of [null, '', '{}', '{"v":1}', JSON.stringify({ ...newLoop(1), size: 9 }), JSON.stringify({ ...newLoop(1), cats: { nobody: 1 } })]) expect(parseLoop(raw)).toBeNull()
  })
})
