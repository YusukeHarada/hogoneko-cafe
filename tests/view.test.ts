import { describe, expect, it } from 'vitest'
import { CAT_IDS } from '../src/data/cats.ts'
import { newGame } from '../src/game/engine.ts'
import type { GameState, Scene } from '../src/game/state.ts'
import { plansOf } from '../src/ui/Plans.tsx'
import { viewOf } from '../src/ui/view.ts'

const base = (): GameState => ({ ...newGame(), scene: null, queue: [], day: 14 })

describe('世界の見せ方', () => {
  it('家では、家にいる猫だけが部屋にいる', () => {
    const s = { ...base(), places: { mugi: 'home', sumi: 'trial', kohaku: 'home' } } as GameState
    expect(viewOf(s).cats.map((c) => c.cat).sort()).toEqual(['kohaku', 'mugi'])
  })
  it('猫と過ごす場面では、その猫を手前に出し、同じ猫を二度描かない', () => {
    for (const cat of CAT_IDS) {
      const scene: Scene = { type: 'cat', cat, turns: [], showing: 'cue', night: true }
      const v = viewOf({ ...base(), scene })
      expect(v.cats.at(-1)!.cat).toBe(cat)
      expect(new Set(v.cats.map((c) => c.cat)).size).toBe(v.cats.length)
      expect(v.time).toBe('night')
    }
  })
  it('送り出した先の家は、屋根を外して中の猫を見せる', () => {
    const s = { ...base(), places: { mugi: 'trial', sumi: 'home', kohaku: 'home' }, trials: [{ id: 0, mode: 'trial', applicant: 'miura', cats: ['mugi'], conditions: [], addedLater: null, item: 'box', startDay: 11, revealed: [], status: 'active', layout: null }] } as GameState
    const v = viewOf(s, { spot: { kind: 'house', id: 'miura' } })
    expect(v.open).toBe('miura')
    expect(v.cats.filter((c) => c.cat === 'mugi')).toHaveLength(1)
    expect(plansOf(s).map((p) => p.day)).toEqual([18, 21, 30])
  })
})
