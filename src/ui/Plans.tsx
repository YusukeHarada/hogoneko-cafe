import { useEffect, useRef } from 'react'
import { APPLICANTS } from '../data/applicants.ts'
import { CATS } from '../data/cats.ts'
import { DAYS, PREVIEW_DAY, RESCUE_DAY } from '../data/schedule.ts'
import { heldApplicants } from '../game/engine.ts'
import type { GameState } from '../game/state.ts'

/** もう分かっている予定だけを並べる。これから誰が来るかは出さない */
export function plansOf(s: GameState): { day: number; text: string }[] {
  const plans = [{ day: DAYS.payment as number, text: '月末の支払い' }]
  if (s.day >= RESCUE_DAY) plans.push({ day: PREVIEW_DAY, text: '近所の人が、猫に会いに来る日' })
  for (const a of heldApplicants(s)) plans.push({ day: s.interviews[a].heldDay! + DAYS.hold, text: `${APPLICANTS[a].name}への返事の期限` })
  for (const t of s.trials) {
    const who = `${t.cats.map((c) => CATS[c].name).join('と')}（${APPLICANTS[t.applicant].name}）`
    if (t.status === 'foster') plans.push({ day: t.startDay + DAYS.report1, text: `${who}の様子を聞く` })
    if (t.status !== 'active') continue
    plans.push({ day: t.startDay + DAYS.report1, text: `${who}の様子を聞く` }, { day: t.startDay + DAYS.report2, text: `${who}の様子を聞く` }, { day: t.startDay + DAYS.formal, text: `${who}の正式譲渡の予定` })
  }
  return plans.filter((p) => p.day > s.day).sort((a, b) => a.day - b.day)
}

export function Plans({ s, close }: { s: GameState; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { ref.current?.showModal(); title.current?.focus() }, [])
  const plans = plansOf(s)
  return (
    <dialog ref={ref} onClose={close} onClick={(e) => { if (e.target === ref.current) ref.current?.close() }} aria-labelledby="plans-title"><div className="pop">
      <h2 id="plans-title" ref={title} tabIndex={-1}>予定</h2>
      <ol className="month" aria-hidden="true">
        {Array.from({ length: DAYS.payment }, (_, i) => i + 1).map((n) => <li key={n} className={`${n === s.day ? 'today' : n < s.day ? 'past' : ''}${plans.some((p) => p.day === n) ? ' has' : ''}`}>{n}</li>)}
      </ol>
      <ul className="plans">{plans.map((p, i) => <li key={i}><strong>{p.day}日目</strong><span>{p.text}</span></li>)}</ul>
      <h3>お金の出入り</h3>
      {s.ledger.length === 0 ? <p>まだ動きはない。</p> : (
        <ul className="plans">{s.ledger.map((l, i) => <li key={i}><strong>{l.day}日目</strong><span>{l.label}</span><b>{l.amount > 0 ? '+' : '−'}{Math.abs(l.amount)}万円</b></li>)}</ul>
      )}
      <div className="foot"><button className="primary" onClick={() => ref.current?.close()}>閉じる</button></div>
    </div></dialog>
  )
}
