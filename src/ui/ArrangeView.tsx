import { useEffect } from 'react'
import { APPLICANTS } from '../data/applicants.ts'
import { CATS } from '../data/cats.ts'
import { ARRANGE, CARRY, GOODS, GOODS_IDS, REDO, SPOT_IDS, type GoodsId } from '../data/rooms.ts'
import { dayOf, goodsAt } from '../game/arrange.ts'
import { fateOf, spotsOf } from '../game/fate.ts'
import { foundFixes, trialById, trialRemaining } from '../game/engine.ts'
import type { Action, GameState, Scene } from '../game/state.ts'
import { toTop } from './Sheet.tsx'

/** 相手の家に荷物を置いて、一日を見守る */
export function ArrangeView({ s, scene, act, held, setHeld }: { s: GameState; scene: Extract<Scene, { type: 'arrange' }>; act: (a: Action) => void; held: GoodsId | null; setHeld: (g: GoodsId | null) => void }) {
  const t = trialById(s, scene.trial)
  const cat = t.cats[0]
  const name = t.cats.map((c) => CATS[c].name).join('と')
  const fill = (x: string) => x.replace('{name}', name)
  const spots = spotsOf(t.applicant, fateOf(s))
  const asked = s.interviews[t.applicant].asked
  useEffect(toTop, [held === null])

  if (scene.step === 'day') {
    const m = dayOf(t.applicant, cat, scene.layout, fateOf(s))[scene.part]
    const last = scene.part === 2
    const again = last && scene.tries < REDO
    return (
      <>
        <h1>{ARRANGE.parts[m.part]}</h1>
        <div aria-live="polite"><p>{m.text}</p></div>
        {again && <p className="note">{ARRANGE.once}</p>}
        {again && <button onClick={() => act({ type: 'redo' })}>荷物を置き直す</button>}
        <button className="primary" onClick={() => act({ type: 'next' })}>{!last ? `${ARRANGE.parts[scene.part === 0 ? 'noon' : 'night']}まで見守る` : again ? 'このまま帰る' : '家に帰る'}</button>
      </>
    )
  }

  const known = foundFixes(s, t.applicant, cat)
  const full = Object.keys(scene.layout).length >= CARRY
  const any = Object.keys(scene.layout).length > 0
  const watch = <button className="primary" onClick={() => act({ type: 'next' })}>一日を見守る</button>
  const news = scene.visit ? trialRemaining(s, t).concerns.filter((c) => t.revealed.includes(c.topic)) : []
  const put = (spot: typeof SPOT_IDS[number]) => { act({ type: 'put', goods: held!, spot }); setHeld(null) }
  return (
    <>
      <h1>{APPLICANTS[t.applicant].name}の家を整える</h1>
      <p aria-live="polite">{held ? `${GOODS[held].name}を、どこに置く？ ${GOODS[held].note}。` : fill(scene.tries > 0 ? '見たことを思い出して、置き直す。' : scene.visit ? ARRANGE.visit : ARRANGE.ask)}</p>
      {!held && <div className="goods" role="group" aria-label="荷物">
        {GOODS_IDS.map((g) => <button key={g} disabled={full && !scene.layout[g]} onClick={() => setHeld(g)}>{GOODS[g].name}{scene.layout[g] && <small>（置いた）</small>}</button>)}
      </div>}
      {!held && <p className="note">置いた荷物：{Object.keys(scene.layout).length}/{CARRY}{full && '。替える時は、置いた物を片づける'}</p>}
      {!held && any && watch}
      <ul className="spots">
        {SPOT_IDS.map((q) => {
          const p = spots[q]
          const there = goodsAt(scene.layout, q)
          const body = <><strong>{p.name}</strong>{there && <span className="tag">{GOODS[there].name}</span>}<small>{p.note}{p.heard && asked.includes(p.heard.topic) && `。${p.heard.text}`}</small></>
          return <li key={q}>{held ? <button disabled={there === held} onClick={() => put(q)}>{body}</button> : body}</li>
        })}
      </ul>
      {held && scene.layout[held] && <button onClick={() => { act({ type: 'put', goods: held, spot: null }); setHeld(null) }}>{GOODS[held].name}を片づける</button>}
      {held && <button className="link" onClick={() => setHeld(null)}>荷物を選び直す</button>}
      {!held && (known.length > 0 || news.length > 0) && <details open={scene.visit}><summary>{ARRANGE.insight}</summary>{news.map((c) => <p key={c.topic}>「{c.report}」</p>)}{known.map((c) => <p key={c.topic}>{c.insight}</p>)}</details>}
      {!held && !any && watch}
    </>
  )
}
