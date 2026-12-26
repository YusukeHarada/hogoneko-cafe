import { useState } from 'react'
import { comes, dutyOf, lessons, newFaces, nextVisit, rankOf, type Action, type Loop } from './engine.ts'
import { Who } from './Records.tsx'
import { JOB, RANKS, STAFF, STAFF_IDS, type Job, type StaffId } from './staff.ts'

const COUNT = ['', '一度', '二度', '三度']
const DAYS = ['', '明日', 'あさって']
const jobsOf = (w: StaffId): Job[] => [...STAFF[w].can, ...STAFF[w].learn]
const when = (s: Loop, w: StaffId): string => { const n = nextVisit(s, w); return `次に来るのは、${DAYS[n] ?? `${n}日後`}` }
const skill = (s: Loop, w: StaffId, job: Job): string => { const r = rankOf(s, w, job); return r === 0 ? `${RANKS[0]}。あと${COUNT[lessons(s, w, job)]}、一緒に` : r === 2 ? `${RANKS[2]}。${JOB[job].perk}` : RANKS[1] }

/** 手伝ってくれる人と、頼む仕事。ふだんの担当と、今日だけの変更を選ぶ。午前と午後の回数は使わない */
export function Team({ s, act, back }: { s: Loop; act: (a: Action) => void; back: () => void }) {
  const [who, setWho] = useState<StaffId | null>(null)
  const here = STAFF_IDS.filter((w) => s.team.staff[w]), news = newFaces(s)
  if (who && s.team.staff[who]) {
    const h = s.team.staff[who], now = dutyOf(s, who), today = comes(s, who)
    const pick = (once: boolean, on: Job | 'off') => <div className="jobs" role="group" aria-label={once ? '今日だけ' : 'ふだんの担当'}>
      {[...jobsOf(who), 'off' as const].map((j) => <button key={j} className={on === j ? 'mine' : ''} aria-pressed={on === j} onClick={() => act({ type: 'duty', who, job: j, once })}>{j === 'off' ? '休み' : JOB[j].name}</button>)}
    </div>
    return (
      <>
        <div className="cathead"><Who who={who} /><div><h1>{STAFF[who].name}</h1><small>{STAFF[who].was}</small></div></div>
        <h2 className="ask">ふだんの担当</h2>{pick(false, h.duty)}
        {today && h.duty !== 'off' && <><h2 className="ask">今日だけ、変える</h2>{pick(true, now)}</>}
        <ul className="facts skill">{jobsOf(who).map((j) => <li key={j}><strong>{JOB[j].name}</strong>{skill(s, who, j)}</li>)}</ul>
        <p className="note">{today ? '' : `${when(s, who)}。`}{now !== 'off' && today && rankOf(s, who, now) === 0 ? `今日、自分で${JOB[now].name}をすると、一緒に覚えられる。` : '担当の仕事がない日は、できるほかの仕事をする。'}</p>
        <button className="link" onClick={() => setWho(null)}>戻る</button>
      </>
    )
  }
  return (
    <>
      <h1>手伝ってくれる人</h1>
      {here.map((w) => { const d = dutyOf(s, w), today = comes(s, w); return <button key={w} className="card row" onClick={() => setWho(w)}><Who who={w} /><span><strong>{STAFF[w].name}</strong><small>{d === 'off' ? '休んでもらっている' : today ? `今日は、${JOB[d].name}。${JOB[d].note}` : when(s, w)}</small></span></button> })}
      {news.map((w) => <div key={w} className="card"><div className="caption"><Who who={w} /><p><strong>{STAFF[w].name}</strong><small className="aside">{STAFF[w].was}。{jobsOf(w).slice(0, STAFF[w].can.length).map((j) => JOB[j].name).join('と')}を任せられる。{STAFF[w].wage ? `働いた日に、${STAFF[w].wage}枚` : 'お金はかからない。来る日だけ'}</small></p></div><button className="primary" onClick={() => act({ type: 'hire', who: w, yes: true })}>来てもらう</button></div>)}
      <p className="note">面会と、家族の返事と、譲渡会は、自分でする。</p>
      <button className="link" onClick={back}>戻る</button>
    </>
  )
}
