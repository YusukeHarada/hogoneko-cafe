import { useEffect, useRef, useState } from 'react'
import { MONEY } from '../data/money.ts'
import { DAYS } from '../data/schedule.ts'
import { money } from '../game/engine.ts'
import type { GameState } from '../game/state.ts'
import { Icon } from './Icon.tsx'

const signed = (n: number) => (n > 0 ? `+${n}` : `−${-n}`)

export function Hud({ s }: { s: GameState }) {
  const last = s.ledger.at(-1)
  const seen = useRef(s.ledger.length)
  const [delta, setDelta] = useState<{ id: number; amount: number } | null>(null)
  useEffect(() => {
    if (last && s.ledger.length > seen.current) setDelta({ id: s.ledger.length, amount: last.amount })
    seen.current = s.ledger.length
  }, [s.ledger.length, last])
  useEffect(() => { if (!delta) return; const t = setTimeout(() => setDelta(null), 2400); return () => clearTimeout(t) }, [delta])
  return (
    <header className="hud">
      <div className="chip">
        <strong>{s.epilogue ? '約90日後' : `${s.day}日目`}</strong>
        <span className="days" aria-hidden="true"><i style={{ width: `${Math.min(100, (s.day / DAYS.payment) * 100)}%` }} /></span>
      </div>
      <div className="chip money"><Icon name="coin" /><div><strong>{money(s)}万円</strong><small>開店に必要 {MONEY.goal}万円</small></div>
        {delta && <span key={delta.id} className="delta" aria-hidden="true">{signed(delta.amount)}万円</span>}
      </div>
      {!s.epilogue && <div className="chip"><Icon name="moon" /><div><small>夜の時間</small><strong>あと{s.nightsLeft}回</strong></div></div>}
    </header>
  )
}
