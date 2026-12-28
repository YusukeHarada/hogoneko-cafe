import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Face, Who } from './Records.tsx'
import { voice } from '../ui/sound.ts'
import type { Cat } from './data.ts'
import type { StaffId } from './staff.ts'

/** 吹き出しの一言。who は名札、about は何の話か */
export interface Line { who?: string; cat?: Cat; staff?: StaffId; about?: string; text: string; strong?: boolean }

/** 一言ずつ読む吹き出し。触れると次へ進む。すべて読むと after が出る。foot は、いつも下にある。置く側が key を変えると、初めから読む */
export function Talk({ lines, label, heard = false, after, foot }: { lines: Line[]; label: string; /** 一度読んだ。最後の一言から出す */ heard?: boolean; after?: ReactNode; foot?: ReactNode }) {
  const [i, setI] = useState(heard ? lines.length - 1 : 0), [all, setAll] = useState(false)
  const line = lines[Math.min(i, lines.length - 1)], last = all || i >= lines.length - 1
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } if (!all) voice(line.who ?? '') }, [i])
  return (
    <div className="talk">
      {all ? <div className="say every"><ul aria-label={label}>{lines.map((l, n) => <li key={n}>{l.cat ? <Face cat={l.cat} /> : l.staff ? <Who who={l.staff} /> : null}<p>{(l.who || l.about) && <small>{[l.who, l.about].filter(Boolean).join('　')}</small>}{l.text}</p></li>)}</ul><button className="link" onClick={() => { setAll(false); setI(0) }}>一言ずつ読む</button></div>
        : <div className="say">
          {line.who && <b className="name">{line.who}</b>}
          <button className="words" disabled={last} onClick={() => setI(i + 1)}>
            {line.cat ? <Face cat={line.cat} /> : line.staff ? <Who who={line.staff} /> : null}
            <span key={i} aria-live="polite">{line.about && <small>{line.about}</small>}{line.text}</span>
            {!last && <i aria-hidden="true">▼</i>}
          </button>
          {lines.length > 1 && <div className="page"><small>{label}　{i + 1}／{lines.length}</small>{i > 0 && <button className="link" onClick={() => setI(i - 1)}>前へ</button>}<button className="link" onClick={() => setAll(true)}>まとめて読む</button></div>}
        </div>}
      {last && after}
      {foot && <div className="dock">{foot}</div>}
    </div>
  )
}
