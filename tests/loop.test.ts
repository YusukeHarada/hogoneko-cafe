import { describe, expect, it } from 'vitest'
import { CAT_IDS, CATS, COINS, WAY_IDS, FAMILIES, FAMILY_IDS, KNOWN, FINALE, seasonOf, TURNS, type Cat } from '../src/loop/data.ts'
import { likeOf } from '../src/loop/heart.ts'
import { castFor, seasonIn, answerOf, billOf, needsOf, fromBefore, hasCafe, openCafe, type Origin, afterOf, ahead, byPhoto, cafeCats, catsAt, dice, formalOf, goes, inHall, isFair, mateOf, morning, newLoop, replyOf, spare, step, talkOf, tired, type Loop } from '../src/loop/engine.ts'
import { HOMES, NEW } from '../src/loop/more.ts'
import { POOL } from '../src/loop/pool.ts'
import { validLoop } from '../src/loop/save.ts'
import { day } from './shelter.ts'

const settled = (s: Loop, c: Cat, extra = {}): Loop => ({ ...s, cats: { ...s.cats, [c]: { ...s.cats.mugi!, spot: 1, stage: 3, vet: true, rest: 1, ...extra } } })

/** 第1章の、いろいろな終わり方 */
const gone = (cat: 'mugi' | 'sumi' | 'kohaku', family: 'miura' | 'saeki' | 'noda') => ({ cat, family, lent: family === 'saeki' })
const ORIGINS: Origin[] = [
  { elders: [], gone: [] },
  { elders: [], gone: [gone('mugi', 'miura'), gone('sumi', 'saeki'), gone('kohaku', 'miura')] },
  { elders: ['sumi'], gone: [gone('mugi', 'noda')] },
  { elders: ['mugi', 'sumi', 'kohaku'], gone: [] },
  { elders: ['mugi', 'sumi', 'kohaku', 'kiji'], gone: [] },
]
/** 来たばかりで、検査がまだの猫が、個室にいる施設 */
const start = (): Loop => { const s = newLoop(3); return { ...s, cats: { mugi: s.cats.mugi, sumi: { ...s.cats.sumi!, at: 'cell', spot: 0, stage: 0, vet: false } }, mail: [] } }
/** 夏の、店が開いた施設 */
const summer = (): Loop => ({ ...start(), season: 1, starts: [1, 2], day: 2 })
/** 店が開いた朝。来る人が決まっている */
const opening = (): Loop => morning(summer(), 3)

describe('保護施設の一日', () => {
  it('どう遊んでも行き詰まらず、三つの季節で、二十匹の行き先が決まる', () => {
    const lengths: number[][] = [[], [], []]
    let twice = 0, together = 0, apart = 0, overs = 0
    for (let seed = 1; seed <= 160; seed++) {
      const roll = dice(seed, 9, 9)
      const from = ORIGINS[seed % ORIGINS.length]
      let s = newLoop(seed * 31, from, seed % 2 ? castFor(seed * 31) : undefined)
      while (s.day < 260) {
        if (s.phase === 'end') { lengths[s.season].push(s.day - s.starts[s.season]); if (s.season === FINALE) break; const n = s.season ? step(s, { type: 'season' }) : openCafe(s, seed % 2 ? ['park', 'lease'] : []); if (n === s) break; expect(n.goods).toEqual(s.goods); expect(n.notes.length).toBeGreaterThanOrEqual(s.notes.length); s = n }
        if (s.over) overs++
        s = day(s, roll, seed % 4 === 0 ? () => undefined : seed % 4 === 1 ? (o) => o.find((x) => x.type === 'cafe') : (o) => o[roll(o.length)])
        expect(s.coins).toBeGreaterThanOrEqual(0)
        // 個室と大部屋は、寝床の数を超えず、場所も重ならない
        expect(Math.min(spare(s).cell, spare(s).hall)).toBeGreaterThanOrEqual(0)
        const cells = catsAt(s, 'cell').filter((c) => c !== 'arare' || !mateOf(s, c)), beds = [...inHall(s), ...catsAt(s, 'trial')]
        for (const room of [cells, beds]) { const spots = room.map((c) => s.cats[c]!.spot); expect(new Set(spots).size).toBe(spots.length) }
        // 一つの家に迎えるのは、一つの季節に一匹。きょうだいだけは、二匹一緒でもいい
        for (const n of [0, 1, 2]) { const homes = catsAt(s, 'trial', 'home').filter((c) => seasonIn(s, c) === n && !fromBefore(s, c) && !(c === 'arare' && s.cats.goma!.family === s.cats.arare!.family)).map((c) => s.cats[c]!.family); expect(new Set(homes).size).toBe(homes.length) }
        expect(validLoop(s)).toBe(true)
      }
      expect([s.phase, s.season]).toEqual(['end', 2])
      expect(catsAt(s, 'home')).toHaveLength(16 + from.elders.length + from.gone.length)
      if (s.cats.goma!.family === s.cats.arare!.family) together++; else apart++
      if (CAT_IDS.some((c) => s.cats[c] && seasonIn(s, c) > 0 && CAT_IDS.some((d) => s.cats[d] && seasonIn(s, d) < seasonIn(s, c) && s.cats[d]!.family === s.cats[c]!.family))) twice++
    }
    for (const l of lengths) expect(Math.max(...l)).toBeLessThan(95)
    // きょうだいの一緒と別々、二匹目を迎える家、しばらくの預かりは、どれも起きる
    expect(Math.min(twice, together, apart, overs)).toBeGreaterThan(0)
  }, 300_000)
  it('一日にできるのは、二つまで', () => {
    let s = start()
    for (let i = 0; i < 2; i++) { s = step(step(step(s, { type: 'stay', cat: 'sumi' }), { type: 'way', way: TURNS.sumi[i].way }), { type: 'close' }); expect(s.used).toBe(i + 1) }
    expect(s.phase).toBe('evening')
    expect(step(s, { type: 'stay', cat: 'sumi' })).toBe(s)
  })
  it('合う過ごし方で一歩近づき、合わない時も後戻りしない', () => {
    const s = step(start(), { type: 'stay', cat: 'sumi' })
    expect(step(s, { type: 'way', way: 'still' }).cats.sumi!.stage).toBe(1)
    const no = step(s, { type: 'way', way: 'toy' })
    expect(no.cats.sumi).toMatchObject({ stage: 0, tried: ['toy'] })
    expect(step(s, { type: 'close' })).toBe(s)
  })
  it('検査が済むと大部屋へ移り、個室が空く', () => {
    const s = { ...start(), coins: 100 }, t = step(s, { type: 'vet' })
    expect(t.cats.sumi).toMatchObject({ at: 'hall', vet: true })
    expect(spare(t).cell).toBe(spare(s).cell + 1)
    expect(t.coins).toBe(s.coins - billOf(s, 'sumi'))
  })
  it('個室がいっぱいなら預かりさんに頼み、そこもいっぱいなら待ってもらう', () => {
    let s = settled(settled(start(), 'hachi', { at: 'cell', stage: 0, vet: false }), 'maru', { at: 'wait', stage: 0, vet: false })
    const t = step(s, { type: 'fetch', cat: 'maru' })
    expect(t.cats.maru!.at).toBe('foster')
    s = settled(s, 'azuki', { at: 'foster' })
    expect(step(s, { type: 'fetch', cat: 'maru' })).toBe(s)
    // 待つ間に、町の人が迎えに行ってくれる
    expect(morning(s, 6).cats.maru!.at).not.toBe('wait')
  })
  it('大勢が苦手な猫は、カフェに出ず、写真で紹介する', () => {
    const s = settled(start(), 'azuki')
    expect(cafeCats({ ...s, season: 1 })).toEqual(['mugi'])
    expect(byPhoto(s, 'azuki')).toBe(true)
    const t = morning(step(step(s, { type: 'stay', cat: 'azuki' }), { type: 'close' }), 2)
    expect(t.letters.some((l) => l.cat === 'azuki')).toBe(true)
  })
  it('カフェに出た猫は次の日に休み、来た人から手紙が届く', () => {
    const s = opening(), was = step(s, { type: 'cafe', cats: ['mugi'] }), t = step(was, { type: 'host', way: WAY_IDS.find((w) => w !== likeOf('mugi'))! })
    // 過ごし方を選ぶまで、店は閉まらない
    expect(step(was, { type: 'close' })).toBe(was)
    expect(t.letters.filter((l) => l.cat === 'mugi').length).toBeGreaterThan(0)
    expect(tired(morning(t, 4), 'mugi')).toBe(true)
    expect(tired(morning(morning(t, 4), 5), 'mugi')).toBe(false)
    expect(step(step(t, { type: 'close' }), { type: 'cafe', cats: ['mugi'] }).scene).toBeNull()
  })
  it('カフェで、猫の好きな過ごし方を選ぶと、お茶代が増えて、次の日も出られる', () => {
    const s = step(opening(), { type: 'cafe', cats: ['mugi'] }), t = step(s, { type: 'host', way: likeOf('mugi') })
    expect(t.coins).toBe(s.coins + COINS.glad)
    expect(cafeCats(morning(step(t, { type: 'close' }), 4))).toContain('mugi')
    expect(step(t, { type: 'host', way: 'still' })).toBe(t)
  })
  it('顔を出すようになった猫は、カフェで合う過ごし方をすると、そこで慣れる。合わなくても、段階は下がらない', () => {
    const o = opening(), s0: Loop = { ...o, letters: [], cats: { ...o.cats, mugi: { ...o.cats.mugi!, stage: 2, tried: [] } } }, s = step(s0, { type: 'cafe', cats: ['mugi'] }), { way } = TURNS.mugi[2]
    expect(s.letters).toEqual([])
    const good = step(s, { type: 'host', way }), bad = step(s, { type: 'host', way: WAY_IDS.find((w) => w !== way)! })
    expect([good.cats.mugi!.stage, good.letters.length]).toEqual([3, 1])
    expect([bad.cats.mugi!.stage, bad.cats.mugi!.tried.length, bad.letters.length, bad.coins]).toEqual([2, 1, 0, s.coins])
    expect(validLoop(s)).toBe(true)
  })
  it('夏の初日は、どの始まりでも、カフェを開けられる', () => {
    let shut = 0
    for (let seed = 1; seed <= 200; seed++) { const s = openCafe({ ...newLoop(seed, undefined, castFor(seed)), phase: 'end' }, []); if (!cafeCats({ ...s, cats: Object.fromEntries(Object.entries(s.cats).filter(([, l]) => l!.came === s.day)) }).length) shut++; expect(s.calls).toBe(2) }
    expect(shut).toBe(0)
  })
  it('譲渡会は七日ごと。会場の猫はすぐ話が進み、写真の猫は後日会う', () => {
    let s = morning(settled(start(), 'azuki'), 7)
    expect(step({ ...s, day: 6 }, { type: 'fair' }).scene).toBeNull()
    s = step({ ...s, letters: [], cats: { mugi: s.cats.mugi, sumi: s.cats.sumi, azuki: s.cats.azuki } }, { type: 'fair' })
    const sc = s.scene as Extract<Loop['scene'], { k: 'fair' }>
    expect(sc.families).toHaveLength(4)
    const a = step(s, { type: 'intro', cat: 'azuki' })
    expect(a.cats.azuki!.at).toBe('hall')
    expect(a.letters.some((l) => l.cat === 'azuki' && l.family === sc.families[0])).toBe(true)
    const m = step(s, { type: 'intro', cat: 'mugi' })
    expect(m.cats.mugi!.at).toBe(goes(s, { family: sc.families[0], cat: 'mugi' }) ? 'trial' : 'hall')
    expect(step(m, { type: 'intro', cat: 'mugi' })).toBe(m)
  })
  it('合わない時も断られず、支度をしてまた来る', () => {
    const letter = { family: 'saeki' as const, cat: 'mugi' as const, day: 2 }
    expect(goes(start(), letter)).toBe(false)
    let s = step(step({ ...start(), letters: [letter] }, { type: 'meet', index: 0 }), { type: 'reply', yes: false })
    expect(s.cats.mugi!.at).toBe('hall')
    expect(s.later).toHaveLength(1)
    s = morning({ ...s, scene: null }, 6)
    expect(s.letters.find((l) => l.family === 'saeki')).toMatchObject({ cat: 'mugi', again: true })
  })
  it('面会では、聞くことを二つ選ぶ。どの季節の猫にも、要ることが二つある', () => {
    for (const c of CAT_IDS) expect(new Set(needsOf(c)).size).toBe(2)
    const letter = { family: 'saeki' as const, cat: 'mugi' as const, day: 2 }
    let s = step({ ...start(), letters: [letter] }, { type: 'meet', index: 0 })
    for (const need of ['company', 'quiet'] as const) s = step(s, { type: 'ask', need })
    expect(step(s, { type: 'ask', need: 'care' })).toBe(s)
    expect(answerOf(s, 'saeki', 'company')).toContain('誰もいない')
  })
  it('合わない所を聞かずに始めると、最後の日に、支度がいる。先に訪ねると、済んでいる', () => {
    const letter = { family: 'saeki' as const, cat: 'mugi' as const, day: 2 }
    const go = step(step(step({ ...start(), letters: [letter] }, { type: 'meet', index: 0 }), { type: 'reply', yes: true }), { type: 'close' })
    expect(go.cats.mugi).toMatchObject({ at: 'trial', gap: 'company', fit: false })
    const last: Loop = { ...go, day: go.day + 3, phase: 'evening' }
    expect(step(last, { type: 'formal', yes: true })).toBe(last)
    const more = step(last, { type: 'formal', yes: false })
    expect(more.cats.mugi).toMatchObject({ at: 'trial', since: last.day, gap: undefined })
    expect(step({ ...more, day: more.day + 3 }, { type: 'formal', yes: true }).cats.mugi!.at).toBe('home')
    const seen = step(step({ ...go, day: go.day + 1, phase: 'day', used: 0 }, { type: 'visit', cat: 'mugi' }), { type: 'say', pick: 0 })
    expect(seen.cats.mugi!.gap).toBeUndefined()
  })
  it('春は、まだカフェを開けない', () => {
    expect(hasCafe(start())).toBe(false)
    expect(cafeCats(start())).toEqual([])
    expect(morning(start(), 2).guests).toEqual([])
    expect(opening().guests).toHaveLength(2)
  })
  it('榊さんと中野さんは、町の相談で知り合った時だけ、夏から来る', () => {
    const end: Loop = { ...newLoop(3), phase: 'end' }, seen = (s: Loop) => { const all = new Set<string>(); for (let d = 0; d < 40; d++) for (const f of morning(s, d + 30).guests) all.add(f); return all }
    expect(seen(openCafe(end, ['park', 'lease']))).toContain('sakaki')
    expect(seen(openCafe(end, ['park', 'lease']))).toContain('nakano')
    for (const f of ['sakaki', 'nakano']) expect(seen(openCafe(end, ['many', 'lost']))).not.toContain(f)
  })
  it('どの猫にも、話の進む家が三つ以上あり、文がそろっている', () => {
    for (const c of CAT_IDS.filter((x) => !(x in POOL))) {
      const s = newLoop(1), known = FAMILY_IDS.filter((f) => (FAMILIES[f].season ?? 0) <= seasonOf(c))
      expect(known.filter((f) => goes(s, { family: f, cat: c })).length).toBeGreaterThanOrEqual(3)
      for (const f of known) { const t = talkOf(s, f, c); expect(t.go ?? t.later).toBeTruthy(); expect(replyOf(s, { family: f, cat: c, day: 1 })).toBeTruthy(); if (t.go) expect(afterOf(s, f, c)).toContain(FAMILIES[f].name.slice(0, 2)) }
      expect(KNOWN[c]).toHaveLength(2)
    }
  })
  it('責める言葉や、死を思わせる言葉を使わない', () => {
    const all = JSON.stringify([CATS, TURNS, KNOWN, FAMILIES, NEW, HOMES])
    expect(all).not.toMatch(/失敗|見捨て|殺|死/)
  })
  it('夜に見せた「明日」は、必ず起きる', () => {
    const seen = new Set<string>()
    for (let n = 0; n < 24; n++) {
      let s = newLoop(n * 31 + 5)
      const roll = dice(n, 3, 3)
      for (let d = 0; d < 130; d++) {
        if (s.phase === 'end') { if (s.season === FINALE) break; const t = s.season ? step(s, { type: 'season' }) : openCafe(s, ['park', 'lease', 'many']); if (t === s) break; s = t }
        let night = s
        // 夜の姿を、次の朝へ進む前に取っておく
        const next = day(s, roll, (o) => o[roll(o.length)], (x) => { night = x })
        const told = ahead(night)
        expect(told.length).toBeLessThanOrEqual(2)
        s = next
        if (s.phase === 'end') continue
        for (const t of told) {
          if (t.text.includes('譲渡会')) { expect(isFair(s)).toBe(true); seen.add('fair') }
          else if (t.text.includes('最後の日')) { expect(formalOf({ ...s, phase: 'evening' })).not.toBeNull(); seen.add('last') }
          else if (t.text.includes('迎えに来る')) { expect(s.over).toBeNull(); expect(s.mail.some((m) => m.cat === t.cat)).toBe(true); seen.add('over') }
          else if (t.text.includes('会いに来る')) expect(s.letters.some((l) => l.cat === t.cat && !l.again)).toBe(true)
          else if (t.text.includes('支度をして')) { expect(s.letters.some((l) => l.cat === t.cat && l.again)).toBe(true); seen.add('again') }
          else { expect(s.mail.some((m) => m.cat === t.cat)).toBe(true); seen.add('mail') }
        }
      }
    }
    expect([...seen].sort()).toEqual(['again', 'fair', 'last', 'mail', 'over'])
  }, 300_000)
  it('きょうだいは一つの個室で過ごし、後を追って慣れ、二匹一緒に迎えてもらえる', () => {
    let s: Loop = { ...newLoop(3), season: 1, starts: [1, 2], day: 2 }
    s = settled(settled(s, 'goma', { at: 'wait', stage: 0, vet: false, since: 2, came: 2, grew: 2 }), 'arare', { at: 'wait', stage: 0, vet: false, since: 2, came: 2, grew: 2 })
    const free = spare(s).cell
    s = step(step(s, { type: 'fetch', cat: 'goma' }), { type: 'close' })
    expect([s.cats.goma!.at, s.cats.arare!.at, spare(s).cell]).toEqual(['cell', 'cell', free - 1])
    s = step(step(s, { type: 'stay', cat: 'goma' }), { type: 'way', way: 'still' })
    s = morning({ ...s, scene: null }, 3)
    expect([s.cats.goma!.stage, s.cats.arare!.stage]).toEqual([1, 1])
    // 昼に留守の家でも、二匹なら話が進む
    s = settled(settled(s, 'goma', { at: 'hall', spot: 1 }), 'arare', { at: 'hall', spot: 2 })
    const letter = { family: 'hayashi' as const, cat: 'goma' as const, day: 3 }
    expect([goes(s, letter), goes(s, letter, true)]).toEqual([false, true])
    const t = step(step({ ...s, letters: [letter] }, { type: 'meet', index: 0 }), { type: 'reply', yes: true, both: true })
    expect([t.cats.goma!.at, t.cats.arare!.family]).toEqual(['trial', 'hayashi'])
  })
  it('前の季節に猫を迎えた家には、猫が苦手な猫の話は、すぐには進まない', () => {
    const s = settled({ ...newLoop(3), season: 1, starts: [1, 20], day: 21 }, 'azuki', { at: 'home', family: 'mizuno' })
    expect(goes(newLoop(3), { family: 'mizuno', cat: 'monaka' })).toBe(true)
    expect(talkOf(s, 'mizuno', 'monaka').later).toContain('あずき')
  })
  it('トライアルの最後は、家族になる・続ける・一度戻る、から決める', () => {
    const s: Loop = { ...settled(newLoop(3), 'maru', { at: 'trial', spot: 2, stage: 2, family: 'noda', since: 1 }), day: 4, phase: 'evening' }
    expect(formalOf(s)).toBe('maru')
    expect(step(s, { type: 'formal', yes: true }).cats.maru!.at).toBe('home')
    const more = step(s, { type: 'formal', yes: false })
    expect(more.cats.maru).toMatchObject({ at: 'trial', stage: 3 })
    expect(formalOf(more)).toBeNull()
    const back = step(s, { type: 'formal', yes: false, back: true })
    expect(back.cats.maru).toMatchObject({ at: 'hall', spot: 2 })
    expect(back.later).toContainEqual({ family: 'noda', cat: 'maru', day: 9, again: true })
    expect(validLoop(back)).toBe(true)
  })
  it('壊れた記録は読まない', () => {
    const s = newLoop(1)
    expect(validLoop(s)).toBe(true)
    for (const bad of [null, { ...s, v: 1 }, { ...s, season: 3 }, { ...s, season: 19 }, { ...s, day: null }, { ...s, cats: { mugi: { ...s.cats.mugi, at: 'x' } } }]) expect(validLoop(bad as unknown as Loop)).toBe(false)
  })
})
