import { describe, expect, it } from 'vitest'
import { CAT_IDS, FAMILY_IDS, FEAR_IDS, HOMES, LIKE_IDS, OPEN, ROOM_IDS, ROOMS, SHY } from '../proto/haru/data.ts'
import { act, canMeet, endOf, here, inRoom, letters, start, truth, upset, type Spring } from '../proto/haru/engine.ts'
import { play, read, type Way } from './haru.play.ts'

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1)
const well = (s: Spring) => CAT_IDS.filter((c) => s.cats[c].trial?.state === 'ok').length
const mean = (way: Way, f: (s: Spring) => number) => SEEDS.reduce((n, seed) => n + f(play(seed, way)), 0) / SEEDS.length

describe('春だけの五匹', () => {
  it('同じ春で、同じ選び方なら、同じ結果になる', () => {
    for (const seed of [1, 7]) expect(play(seed, 'random', 3)).toEqual(play(seed, 'random', 3))
  })
  it('四つの理由が必ず出て、好きなことも四つとも出る', () => {
    for (const seed of SEEDS) { const t = Object.values(truth(seed)); expect(new Set(t.map((x) => x.fear)).size).toBe(4); expect(new Set(t.map((x) => x.like)).size).toBe(4) }
    expect(new Set(SEEDS.map((s) => JSON.stringify(truth(s)))).size).toBeGreaterThan(50)
  })
  it('どの遊び方でも、行き止まりにならず、寝床もあふれない', () => {
    for (const seed of SEEDS) for (const way of ['think', 'fit', 'fast', 'half', 'none', 'random'] as Way[]) {
      const s = play(seed, way)
      expect(s.phase).toBe('end')
      for (const r of ROOM_IDS) expect(inRoom(s, r).length).toBeLessThanOrEqual(ROOMS[r].beds)
    }
  })
  it('見たことから読み取った理由は、本当の理由と食い違わない', () => {
    for (const seed of SEEDS) for (const way of ['think', 'random'] as Way[]) { const s = play(seed, way); for (const c of CAT_IDS) expect(read(s, c).left).toContain(truth(seed)[c].fear) }
  })
  it('理由の違う猫に、同じ言葉は使わない', () => {
    for (const at of Object.values(SHY)) { const all = Object.values(at).flat(); expect(new Set(all).size).toBe(all.length) }
    const open = Object.values(OPEN).flat(); expect(new Set(open).size).toBe(open.length)
  })
  it('理由が分かれば、奥の個室のほかにも、落ち着ける部屋がある', () => {
    for (const f of FEAR_IDS) expect(ROOM_IDS.filter((r) => r !== 'back' && !ROOMS[r].has.includes(f)).length).toBeGreaterThan(0)
  })
  it('どの理由と好きなことの組にも、暮らせる家が二つより多くある', () => {
    for (const f of FEAR_IDS) expect(FAMILY_IDS.filter((h) => HOMES[h].fixed !== f).length).toBeGreaterThan(2)
    for (const l of LIKE_IDS) expect(FAMILY_IDS.some((h) => HOMES[h].gives.includes(l))).toBe(true)
  })
  it('考えて選ぶと、でたらめの倍より多くの猫が、落ち着く家へ行く', () => {
    const think = mean('think', well)
    expect(think).toBeGreaterThan(2 * mean('random', well))
    expect(think).toBeGreaterThan(2 * mean('none', well))
  })
  it('よく考えるほど、そこそこ考えるより、落ち着く猫が増える', () => {
    expect(mean('think', well)).toBeGreaterThan(mean('half', well) + .8)
    expect(mean('half', well)).toBeGreaterThan(mean('random', well) + .8)
  })
  it('考え方が違うと、行き先も変わる', () => {
    let differ = 0
    for (const seed of SEEDS) { const a = play(seed, 'think'), b = play(seed, 'fit'); if (CAT_IDS.some((c) => endOf(a, c).family !== endOf(b, c).family)) differ++ }
    expect(differ / SEEDS.length).toBeGreaterThan(.4)
  })
  it('慣れていない猫や、来ていない家族では、会わせられない', () => {
    const s = act(start(1), { t: 'sleep' }), c = here(s)[0]
    expect(canMeet(s, c)).toBe(false)
    expect(act(s, { t: 'meet', cat: c, family: letters(s)[0], prep: null })).toBe(s)
    expect(act(s, { t: 'talk', family: 'makabe' })).toBe(s)
  })
  it('いっぱいの部屋へ移すと、入れ替わる', () => {
    const s = act(start(1), { t: 'move', cat: 'hachiware', room: 'window' })
    expect(s.cats.hachiware.room).toBe('window'); expect(s.cats.sabi.room).toBe('desk')
  })
  it('場所が苦手な猫は、動かすと二日落ち着かない', () => {
    const seed = SEEDS.find((x) => truth(x).hachiware.fear === 'place')!, s = act(start(seed), { t: 'sleep' })
    expect(upset(s, 'hachiware')).toBe('place')
    expect(upset({ ...s, day: 3 }, 'hachiware')).toBe(null)
  })
})
