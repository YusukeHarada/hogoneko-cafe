import { useEffect, useRef, useState } from 'react'
import { isCafe } from '../game/chapters.ts'
import { clearGame, copyGame, freeSlot, SLOTS, type Kept, type Slot } from '../game/save.ts'
import type { GameState } from '../game/state.ts'
import { catsAt, dayOf } from '../loop/engine.ts'

/** 記録がどこまで進んでいるか */
export function whereOf(s: GameState): string {
  if (!s.later) return `第1章　${s.epilogue ? '約90日後' : `${s.day}日目`}`
  const l = s.later.shelter, d = dayOf(l), sc = s.scene
  const chapter = l.season > 0 || sc?.type !== 'later' || isCafe(sc.step) ? 3 : 2
  return `第${chapter}章　${['一', '二', '三', '四', '五'][d.year - 1] ?? d.year}年目の${d.season}、${d.n}日目`
}
const homesOf = (s: GameState): number => (s.later ? catsAt(s.later.shelter, 'home').length + s.later.shelter.far.length : 0)
const when = (at: number): string => { const d = new Date(at), two = (n: number) => String(n).padStart(2, '0'); return `${d.getMonth() + 1}月${d.getDate()}日 ${two(d.getHours())}:${two(d.getMinutes())}` }

/** 分けて残した記録を、選んで続ける、写す、消す */
export function Saves({ list, last, open, look, close }: { list: Kept[]; last: Slot | null; open: (n: Slot) => void; look: () => void; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [sure, setSure] = useState<Slot | null>(null)
  const [said, setSaid] = useState('')
  useEffect(() => { ref.current?.showModal(); title.current?.focus() }, [])
  const full = freeSlot() === null
  const copy = (n: Slot) => { const to = copyGame(n); setSaid(to ? `記録${n}を、記録${to}に写しました。` : '写せませんでした。ブラウザに残せる量が足りないようです。'); look() }
  const drop = (n: Slot) => { clearGame(n); setSure(null); setSaid(`記録${n}を消しました。`); look(); title.current?.focus() }
  return (
    <dialog ref={ref} className="saves" onClose={close} aria-labelledby="saves-title">
      <h2 id="saves-title" ref={title} tabIndex={-1}>残っている記録</h2>
      <p className="note">{full ? `${SLOTS.length}つとも使っています。新しく始める時や、写す時は、どれかを消してください。` : `${SLOTS.length}つまで残せます。迷う所の前で写しておくと、後でそこからも遊べます。`}</p>
      <p className="note" role="status">{said}</p>
      {list.map(({ slot, at, game, trouble }) => (
        <section key={slot} className="card" aria-label={`記録${slot}`}>
          <p><strong>記録{slot}</strong>{slot === last && game && <small>　続きから遊ぶ記録</small>}<br />
            {game ? whereOf(game) : 'この記録は、読めませんでした。'}
            {game && homesOf(game) > 0 && <small className="up">施設で家族ができた猫 {homesOf(game)}匹</small>}
            {trouble === 'part' && <small className="up">施設の記録を読めないので、第2章の初めから続く</small>}
            {at && <small className="up">{when(at)} まで</small>}</p>
          {sure === slot
            ? <><p>記録{slot}を消すと、元に戻せません。</p><div className="two"><button onClick={() => drop(slot)}>消す</button><button onClick={() => setSure(null)}>やめておく</button></div></>
            : <>{game && <button className="primary" onClick={() => open(slot)}>この記録で遊ぶ</button>}
              <div className="two">{game && <button disabled={full} onClick={() => copy(slot)}>写す</button>}<button onClick={() => { setSaid(''); setSure(slot) }}>消す</button></div></>}
        </section>
      ))}
      {list.length === 0 && <p>残っている記録は、ありません。</p>}
      <button onClick={() => ref.current?.close()}>閉じる</button>
    </dialog>
  )
}
