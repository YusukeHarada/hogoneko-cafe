import { useEffect, useRef } from 'react'
import { APPLICANTS } from '../data/applicants.ts'
import { CARE_LABELS, CAT_IDS, CATS } from '../data/cats.ts'
import { NEWCOMER_IDS, NEWCOMERS } from '../data/chapters.ts'
import { CASES, LAW_NOTE } from '../data/town.ts'
import { KIN, KIN_TEXT } from '../data/kin.ts'
import { learned } from '../game/town.ts'
import { MONEY } from '../data/money.ts'
import { PAPERS_LATER } from '../data/texts.ts'
import type { CatId } from '../data/types.ts'
import { clueText } from '../game/engine.ts'
import { CatPortrait } from './CatArt.tsx'
import type { GameState } from '../game/state.ts'

function papers(s: GameState, id: CatId): string {
  if (id === 'sumi' && s.sumiKnown) return PAPERS_LATER.sumi
  if (id === 'kohaku' && s.ledger.some((l) => l.amount === MONEY.surgery)) return PAPERS_LATER.kohaku
  return CATS[id].papers
}

export function ClueBook({ s, close }: { s: GameState; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  // 閉じるボタンに飛ばず、先頭から読めるようにする
  useEffect(() => { ref.current?.showModal(); title.current?.focus() }, [])
  return (
    <dialog ref={ref} onClose={close} aria-labelledby="book-title">
      <h2 id="book-title" ref={title} tabIndex={-1}>手がかり帳</h2>
      {CAT_IDS.map((id) => {
        const clues = s.clues.filter((c) => c.cat === id)
        const cat = CATS[id]
        return (
          <section key={id}>
            <div className="cathead"><CatPortrait cat={id} mood="normal" /><h3>{cat.name}</h3></div>
            <p className="note">{cat.look}<br />{papers(s, id)}</p>
            {clues.length === 0 ? <p>まだ何も書いていない。</p> : (
              <ul>
                {clues.map((c) => c.kind === 'habit' ? (
                  <li key={c.act}>{(c.withoutMugi && cat.habitWithoutMugi?.[c.act]) || cat.habits[c.act]}<small>（{CARE_LABELS[c.act]}）</small></li>
                ) : (
                  <li key={c.applicant + c.topic}>{clueText(c.applicant, c.cat, c.topic)}<small>（{APPLICANTS[c.applicant].name}の家で）</small></li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
      {s.later && NEWCOMER_IDS.map((id) => (
        <section key={id}>
          <div className="cathead"><CatPortrait cat={id} mood="normal" /><h3>{NEWCOMERS[id].name}</h3></div>
          <p className="note">{NEWCOMERS[id].look}</p>
          <p>{NEWCOMERS[id].seen}</p>
        </section>
      ))}
      {s.later?.town && s.later.town.kin.length > 0 && (
        <section>
          <h3>{KIN_TEXT.book}</h3>
          {s.later.town.kin.map((a) => {
            const how = s.later!.town!.asked[a]
            return <div key={a} className="found"><strong>{APPLICANTS[a].name}</strong><p>{KIN[a].hello}</p>{how ? <p>「{CASES[KIN[a][how].case].title}」で、手を貸してくれた。</p> : <ul>{(['deep', 'light'] as const).map((h) => <li key={h}>「{CASES[KIN[a][h].case].title}」：{KIN[a][h].label}</li>)}</ul>}</div>
          })}
        </section>
      )}
      {s.later?.town && learned(s.later.town).length > 0 && (
        <section>
          <h3>決まりのメモ</h3>
          {learned(s.later.town).map((id) => <div key={id} className="found"><strong>{CASES[id].law.title}</strong><p>{CASES[id].law.text}</p></div>)}
          <p className="note">{LAW_NOTE}</p>
        </section>
      )}
      <button className="primary" onClick={() => ref.current?.close()}>閉じる</button>
    </dialog>
  )
}
