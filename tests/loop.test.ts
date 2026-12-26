import { describe, expect, it } from 'vitest'
import { CAT_IDS, CATS, FAMILIES, FAMILY_IDS, KNOWN, OUT, SHOP_IDS, TURNS, WAY_IDS, type Cat } from '../src/loop/data.ts'
import { afterOf, ahead, byPhoto, cafeCats, catsAt, dice, formalOf, goes, introCats, isFair, morning, newLoop, readyCats, replyOf, spare, stayCats, step, talkOf, tired, vetCats, type Action, type Loop } from '../src/loop/engine.ts'
import { parseLoop } from '../src/loop/save.ts'

const options = (s: Loop): Action[] => [
  ...stayCats(s).map((cat): Action => ({ type: 'stay', cat })),
  ...(spare(s).cell > 0 || spare(s).foster > 0 ? catsAt(s, 'wait').map((cat): Action => ({ type: 'fetch', cat })) : []),
  ...(vetCats(s).length ? [{ type: 'vet' } as Action] : []), ...s.letters.map((_, index): Action => ({ type: 'meet', index })),
  ...(!s.opened && cafeCats(s).length ? [{ type: 'cafe', cats: cafeCats(s).slice(0, OUT) } as Action] : []),
  ...(isFair(s) && s.fairs < s.day / 7 && readyCats(s).length ? [{ type: 'fair' } as Action] : []),
]
/** 一日を、pick が選んだことだけで過ごす */
function day(s: Loop, roll: (n: number) => number, pick: (o: Action[]) => Action | undefined, night?: (s: Loop) => void): Loop {
  while (s.phase === 'day') {
    const a = pick(options(s)) ?? { type: 'rest' }, was = s
    s = step(s, a)
    expect(s).not.toBe(was)
    const sc = s.scene
    if (sc?.k === 'stay' && !sc.way) { const left = WAY_IDS.filter((w) => !s.cats[sc.cat]!.tried.includes(w)); s = step(s, { type: 'way', way: left[roll(left.length)] }) }
    if (s.scene?.k === 'meet') s = step(s, { type: 'reply', yes: roll(5) > 0 })
    while (s.scene?.k === 'fair' && s.scene.said.length < s.scene.families.length) { const l = introCats(s); s = step(s, { type: 'intro', cat: l.length ? l[roll(l.length)] : null }) }
    s = step(s, { type: 'close' })
  }
  if (formalOf(s)) { const was = s; s = step(s, { type: 'next' }); expect(s).toBe(was) }
  while (formalOf(s)) s = step(s, { type: 'formal', yes: true })
  s = step(s, { type: 'buy', what: SHOP_IDS[roll(SHOP_IDS.length)] })
  night?.(s)
  return step(s, { type: 'next' })
}
const settled = (s: Loop, c: Cat, extra = {}): Loop => ({ ...s, cats: { ...s.cats, [c]: { ...s.cats.mugi!, spot: 1, stage: 3, vet: true, rest: 1, ...extra } } })

describe('保護施設の一日', () => {
  it('どう遊んでも行き詰まらず、八匹の行き先が決まる', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const roll = dice(seed, 9, 9)
      let s = newLoop(seed * 31)
      while (s.phase !== 'end' && s.day < 90) {
        s = day(s, roll, seed % 4 === 0 ? () => undefined : seed % 4 === 1 ? (o) => o.find((x) => x.type === 'cafe') : (o) => o[roll(o.length)])
        expect(s.coins).toBeGreaterThanOrEqual(0)
        // 個室と大部屋は、寝床の数を超えず、場所も重ならない
        expect(Math.min(spare(s).cell, spare(s).hall)).toBeGreaterThanOrEqual(0)
        for (const at of [['cell'], ['hall', 'trial']] as const) { const spots = catsAt(s, ...at).map((c) => s.cats[c]!.spot); expect(new Set(spots).size).toBe(spots.length) }
        // 一つの家に迎えるのは、一匹
        const homes = catsAt(s, 'trial', 'home').map((c) => s.cats[c]!.family); expect(new Set(homes).size).toBe(homes.length)
        expect(parseLoop(JSON.stringify(s))).toEqual(s)
      }
      expect(s.phase).toBe('end')
      expect(catsAt(s, 'home', 'back')).toHaveLength(CAT_IDS.length)
      expect(s.cats.kiji!.at).toBe('back')
    }
  })
  it('一日にできるのは、二つまで', () => {
    let s = newLoop(3)
    for (let i = 0; i < 2; i++) { s = step(step(step(s, { type: 'stay', cat: 'sumi' }), { type: 'way', way: TURNS.sumi[i].way }), { type: 'close' }); expect(s.used).toBe(i + 1) }
    expect(s.phase).toBe('evening')
    expect(step(s, { type: 'stay', cat: 'sumi' })).toBe(s)
  })
  it('合う過ごし方で一歩近づき、合わない時も後戻りしない', () => {
    const s = step(newLoop(3), { type: 'stay', cat: 'sumi' })
    expect(step(s, { type: 'way', way: 'still' }).cats.sumi!.stage).toBe(1)
    const no = step(s, { type: 'way', way: 'toy' })
    expect(no.cats.sumi).toMatchObject({ stage: 0, tried: ['toy'] })
    expect(step(s, { type: 'close' })).toBe(s)
  })
  it('検査が済むと大部屋へ移り、個室が空く', () => {
    const s = newLoop(3), t = step(s, { type: 'vet' })
    expect(t.cats.sumi).toMatchObject({ at: 'hall', vet: true })
    expect(spare(t).cell).toBe(spare(s).cell + 1)
    expect(t.coins).toBe(s.coins - 8)
  })
  it('個室がいっぱいなら預かりさんに頼み、そこもいっぱいなら待ってもらう', () => {
    let s = settled(settled(newLoop(3), 'hachi', { at: 'cell', stage: 0, vet: false }), 'maru', { at: 'wait', stage: 0, vet: false })
    const t = step(s, { type: 'fetch', cat: 'maru' })
    expect(t.cats.maru!.at).toBe('foster')
    s = settled(s, 'azuki', { at: 'foster' })
    expect(step(s, { type: 'fetch', cat: 'maru' })).toBe(s)
    // 待つ間に、町の人が迎えに行ってくれる
    expect(morning(s, 6).cats.maru!.at).not.toBe('wait')
  })
  it('大勢が苦手な猫は、カフェに出ず、写真で紹介する', () => {
    const s = settled(newLoop(3), 'azuki')
    expect(cafeCats(s)).not.toContain('azuki')
    expect(byPhoto(s, 'azuki')).toBe(true)
    const t = morning(step(step(s, { type: 'stay', cat: 'azuki' }), { type: 'close' }), 2)
    expect(t.letters.some((l) => l.cat === 'azuki')).toBe(true)
  })
  it('カフェに出た猫は次の日に休み、来た人から手紙が届く', () => {
    const s = { ...newLoop(3), day: 2 }, t = step(s, { type: 'cafe', cats: ['mugi'] })
    expect(t.letters.filter((l) => l.cat === 'mugi').length).toBeGreaterThan(0)
    expect(tired(morning(t, 3), 'mugi')).toBe(true)
    expect(tired(morning(morning(t, 3), 4), 'mugi')).toBe(false)
    expect(step(step(t, { type: 'close' }), { type: 'cafe', cats: ['mugi'] }).scene).toBeNull()
  })
  it('譲渡会は七日ごと。会場の猫はすぐ話が進み、写真の猫は後日会う', () => {
    let s = morning(settled(newLoop(3), 'azuki'), 7)
    expect(step({ ...s, day: 6 }, { type: 'fair' }).scene).toBeNull()
    s = step({ ...s, letters: [], cats: { mugi: s.cats.mugi, sumi: s.cats.sumi, azuki: s.cats.azuki } }, { type: 'fair' })
    const sc = s.scene as Extract<Loop['scene'], { k: 'fair' }>
    expect(sc.families).toHaveLength(4)
    const a = step(s, { type: 'intro', cat: 'azuki' })
    expect(a.cats.azuki!.at).toBe('hall')
    expect(a.letters.some((l) => l.cat === 'azuki' && l.family === sc.families[0])).toBe(true)
    const m = step(s, { type: 'intro', cat: 'mugi' })
    expect(m.cats.mugi!.at).toBe(goes({ family: sc.families[0], cat: 'mugi' }) ? 'trial' : 'hall')
    expect(step(m, { type: 'intro', cat: 'mugi' })).toBe(m)
  })
  it('合わない時も断られず、支度をしてまた来る', () => {
    const letter = { family: 'saeki' as const, cat: 'mugi' as const, day: 2 }
    expect(goes(letter)).toBe(false)
    let s = step(step({ ...newLoop(3), letters: [letter] }, { type: 'meet', index: 0 }), { type: 'reply', yes: true })
    expect(s.cats.mugi!.at).toBe('hall')
    expect(s.later).toHaveLength(1)
    s = morning({ ...s, scene: null }, 6)
    expect(s.letters.find((l) => l.family === 'saeki')).toMatchObject({ cat: 'mugi', again: true })
  })
  it('どの猫にも、話の進む家が三つ以上あり、文がそろっている', () => {
    for (const c of CAT_IDS.filter((x) => x !== 'kiji')) {
      expect(FAMILY_IDS.filter((f) => goes({ family: f, cat: c })).length).toBeGreaterThanOrEqual(3)
      for (const f of FAMILY_IDS) { const t = talkOf(f, c); expect(t.go ?? t.later).toBeTruthy(); expect(replyOf({ family: f, cat: c, day: 1 })).toBeTruthy(); if (t.go) expect(afterOf(f, c)).toContain(FAMILIES[f].name.slice(0, 2)) }
      expect(KNOWN[c]).toHaveLength(2)
    }
  })
  it('責める言葉や、死を思わせる言葉を使わない', () => {
    const all = JSON.stringify([CATS, TURNS, KNOWN, FAMILIES])
    expect(all).not.toMatch(/失敗|見捨て|殺|死/)
  })
  it('夜に見せた「明日」は、必ず起きる', () => {
    const seen = new Set<string>()
    for (let n = 0; n < 60; n++) {
      let s = newLoop(n * 31 + 5)
      const roll = dice(n, 3, 3)
      for (let d = 0; d < 40 && s.phase !== 'end'; d++) {
        let night = s
        // 夜の姿を、次の朝へ進む前に取っておく
        const next = day(s, roll, (o) => o[roll(o.length)], (x) => { night = x })
        const told = ahead(night)
        expect(told.length).toBeLessThanOrEqual(2)
        s = next
        if (s.phase === 'end') break
        for (const t of told) {
          if (t.text.includes('譲渡会')) { expect(isFair(s)).toBe(true); seen.add('fair') }
          else if (t.text.includes('最後の日')) { expect(formalOf({ ...s, phase: 'evening' })).not.toBeNull(); seen.add('last') }
          else if (t.text.includes('支度をして')) { expect(s.letters.some((l) => l.cat === t.cat && l.again)).toBe(true); seen.add('again') }
          else { expect(s.mail.some((m) => m.cat === t.cat)).toBe(true); seen.add('mail') }
        }
      }
    }
    expect([...seen].sort()).toEqual(['again', 'fair', 'last', 'mail'])
  })
  it('壊れた記録や、前の試作の記録は読まない', () => {
    expect(parseLoop('{"v":1}')).toBeNull()
    expect(parseLoop('x')).toBeNull()
    expect(parseLoop(JSON.stringify({ ...newLoop(1), cats: {} }))).toBeNull()
  })
})
