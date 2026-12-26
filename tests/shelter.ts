import { OUT, WAY_IDS } from '../src/loop/data.ts'
import { cafeCats, canBuild, canBuy, catsAt, formalOf, introCats, isFair, crew, newFaces, onSale, openSeats, sites, readyCats, spare, stayCats, vetCats, type Action, type Loop } from '../src/loop/engine.ts'

import { STAFF } from '../src/loop/staff.ts'

/** 午前と午後にできること */
export const slotsOf = (s: Loop): Action[] => [
  ...stayCats(s).map((cat): Action => ({ type: 'stay', cat })),
  ...(spare(s).cell > 0 || spare(s).foster > 0 ? catsAt(s, 'wait').map((cat): Action => ({ type: 'fetch', cat })) : []),
  ...(vetCats(s).length ? [{ type: 'vet' } as Action] : []), ...s.letters.map((_, index): Action => ({ type: 'meet', index })),
  ...(!s.opened && cafeCats(s).length ? [{ type: 'cafe', cats: cafeCats(s).slice(0, OUT) } as Action] : []),
  ...(isFair(s) && s.fairs < s.day / 7 && readyCats(s).length ? [{ type: 'fair' } as Action] : []),
]
/** 今の画面で選べる操作を、すべて挙げる */
export function optionsOf(s: Loop): Action[] {
  const sc = s.scene
  if (sc?.k === 'stay' && !sc.way) return WAY_IDS.filter((w) => !s.cats[sc.cat]!.tried.includes(w)).map((way) => ({ type: 'way', way }))
  if (sc?.k === 'meet' && !sc.said) return [{ type: 'reply', yes: true }, { type: 'reply', yes: true, both: true }, { type: 'reply', yes: false }]
  if (sc?.k === 'fair' && sc.said.length < sc.families.length && introCats(s).length) return [null, ...introCats(s)].map((cat) => ({ type: 'intro', cat }))
  if (sc) return [{ type: 'close' }]
  if (s.phase === 'end') return [{ type: 'season' }]
  if (s.phase === 'evening') return formalOf(s) ? [{ type: 'formal', yes: true }, { type: 'formal', yes: true }, { type: 'formal', yes: false }, { type: 'formal', yes: false, back: true }] : [{ type: 'next' }, ...onSale(s).filter((g) => canBuy(s, g)).map((what): Action => ({ type: 'buy', what }))]
  const all = slotsOf(s)
  return all.length ? all : [{ type: 'rest', all: true }]
}
/** だれかに頼む操作。どれを選んでも、午前と午後の回数は使わない */
export const helpOf = (s: Loop): Action[] => s.scene || s.phase === 'end' ? [] : [
  ...newFaces(s).filter((w) => !STAFF[w].wage || openSeats(s) > 0).map((who): Action => ({ type: 'hire', who, yes: true })),
  ...sites(s).filter((b) => canBuild(s, b)).map((what): Action => ({ type: 'build', what })),
  ...crew(s).flatMap((who) => [...STAFF[who].can, ...STAFF[who].learn, 'off' as const].filter((j) => j !== 'cafe' || s.season > 0).map((job): Action => ({ type: 'duty', who, job }))),
]
