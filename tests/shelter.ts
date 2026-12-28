import { expect } from 'vitest'
import { OUT, SHOP_IDS, WAY_IDS } from '../src/loop/data.ts'
import { canHost, farReady, nearNext, onTrial, cafeCats, civicCost, civics, postCats, canBuild, canBuy, catsAt, formalOf, introCats, isFair, crew, newFaces, unsettled, onSale, openSeats, sites, readyCats, spare, stayCats, step, vetCats, type Action, type Loop } from '../src/loop/engine.ts'

import { STAFF } from '../src/loop/staff.ts'

/** 午前と午後にできること */
export const slotsOf = (s: Loop): Action[] => [
  ...stayCats(s).map((cat): Action => ({ type: 'stay', cat })),
  ...(spare(s).cell > 0 || spare(s).foster > 0 ? catsAt(s, 'wait').map((cat): Action => ({ type: 'fetch', cat })) : []),
  ...(vetCats(s).length ? [{ type: 'vet' } as Action] : []), ...s.letters.map((_, index): Action => ({ type: 'meet', index })),
  ...(!s.opened && cafeCats(s).length ? [{ type: 'cafe', cats: cafeCats(s).slice(0, OUT) } as Action] : []),
  ...(isFair(s) && s.fairs < s.day / 7 && readyCats(s).length ? [{ type: 'fair' } as Action] : []),
  ...onTrial(s).map((cat): Action => ({ type: 'visit', cat })),
  ...(nearNext(s) ? [{ type: 'take' } as Action] : []), ...farReady(s).flatMap((cat): Action[] => [{ type: 'send', cat, pick: 0 }, { type: 'send', cat, pick: 1 }]),
  ...civics(s).filter((a) => s.coins >= civicCost(s, a)).map((act): Action => ({ type: 'civic', act })),
]
/** 今の画面で選べる操作を、すべて挙げる */
export function optionsOf(s: Loop): Action[] {
  const sc = s.scene
  if (sc?.k === 'stay' && !sc.way) return WAY_IDS.filter((w) => !s.cats[sc.cat]!.tried.includes(w) && s.cats[sc.cat]!.hint !== w).map((way) => ({ type: 'way', way }))
  if (sc?.k === 'meet' && !sc.said) return [{ type: 'reply', yes: true }, { type: 'reply', yes: true, both: true }, { type: 'reply', yes: false }, ...(sc.rival ? [{ type: 'reply', yes: true, to: 1 }, { type: 'reply', yes: true, both: true, to: 1 }] as Action[] : [])]
  if (sc?.k === 'fair' && sc.said.length < sc.families.length && introCats(s).length) return [null, ...introCats(s)].map((cat) => ({ type: 'intro', cat }))
  if (sc?.k === 'visit' && sc.pick === null && s.cats[sc.cat]!.cool) return WAY_IDS.map((way): Action => ({ type: 'teach', way })).filter((a) => step(s, a) !== s)
  if ((sc?.k === 'civic' || sc?.k === 'visit') && sc.pick === null) return [{ type: 'say', pick: 0 }, { type: 'say', pick: 1 }]
  if (sc?.k === 'cafe' && sc.ask && !sc.ask.way) return WAY_IDS.map((way): Action => ({ type: 'host', way })).filter((a) => step(s, a) !== s)
  if (sc) return [{ type: 'close' }]
  if (s.phase === 'end') return [{ type: 'season' }]
  if (s.phase === 'evening') return formalOf(s) ? [...(unsettled(s.cats[formalOf(s)!]!) ? [] : [{ type: 'formal', yes: true } as Action, { type: 'formal', yes: true } as Action]), { type: 'formal', yes: false }, { type: 'formal', yes: false, back: true }] : [{ type: 'next' }, ...onSale(s).filter((g) => canBuy(s, g)).map((what): Action => ({ type: 'buy', what }))]
  const all = slotsOf(s)
  return all.length ? all : [{ type: 'rest', all: true }]
}
/** だれかに頼む操作。どれを選んでも、午前と午後の回数は使わない */
export const helpOf = (s: Loop): Action[] => s.scene || s.phase === 'end' ? [] : [
  ...newFaces(s).filter((w) => !STAFF[w].wage || openSeats(s) > 0).map((who): Action => ({ type: 'hire', who, yes: true })),
  ...sites(s).filter((b) => canBuild(s, b)).map((what): Action => ({ type: 'build', what })),
  ...crew(s).flatMap((who) => ['care' as const, 'fetch' as const, 'vet' as const, 'cafe' as const, ...(canHost(s) ? ['branch' as const] : []), 'off' as const].filter((j) => j !== 'cafe' || s.season > 0).map((job): Action => ({ type: 'duty', who, job }))),
  ...(s.phase === 'day' ? [...postCats(s).map((cat): Action => ({ type: 'post', cat, to: 'branch' })), ...(spare(s).hall > 1 ? catsAt(s, 'branch').map((cat): Action => ({ type: 'post', cat, to: 'hall' })) : [])] : []),
]

/** 一日を、pick が選んだことだけで過ごす */
export function day(s: Loop, roll: (n: number) => number, pick: (o: Action[]) => Action | undefined, night?: (s: Loop) => void): Loop {
  while (s.phase === 'day') {
    const a = pick(slotsOf(s)) ?? { type: 'rest' }, was = s
    s = step(s, a)
    expect(s).not.toBe(was)
    const sc = s.scene
    if (sc?.k === 'stay' && !sc.way) { const left = WAY_IDS.filter((w) => !s.cats[sc.cat]!.tried.includes(w) && s.cats[sc.cat]!.hint !== w); s = step(s, { type: 'way', way: left[roll(left.length)] }) }
    if (s.scene?.k === 'cafe' && s.scene.ask) { const o = WAY_IDS.map((way): Action => ({ type: 'host', way })).filter((x) => step(s, x) !== s); s = step(s, o[roll(o.length)]) }
    if (s.scene?.k === 'civic' || s.scene?.k === 'visit') s = step(s, { type: 'say', pick: roll(2) as 0 | 1 })
    if (s.scene?.k === 'meet') s = step(s, { type: 'reply', yes: roll(5) > 0, to: s.scene.rival ? roll(2) as 0 | 1 : 0 })
    while (s.scene?.k === 'fair' && s.scene.said.length < s.scene.families.length) { const l = introCats(s); s = step(s, { type: 'intro', cat: l.length ? l[roll(l.length)] : null }) }
    s = step(s, { type: 'close' })
  }
  if (formalOf(s)) { const was = s; s = step(s, { type: 'next' }); expect(s).toBe(was) }
  while (formalOf(s)) { const n = roll(12); s = step(s, { type: 'formal', yes: n > 1 && !unsettled(s.cats[formalOf(s)!]!), back: n === 0 }) }
  s = step(s, { type: 'buy', what: SHOP_IDS[roll(SHOP_IDS.length)] })
  night?.(s)
  return step(s, { type: 'next' })
}
