import { useEffect, useState } from 'react'
import { Icon } from '../ui/Icon.tsx'
import { canHost, comes, crew, dutyOf, hasCafe, lessons, newFaces, nextVisit, openSeats, rankOf, seats, type Action, type Loop } from './engine.ts'
import { Who } from './Records.tsx'
import { COINS } from './data.ts'
import { JOB, PAPERS, RANKS, STAFF, type Job, type StaffId } from './staff.ts'

const COUNT = ['', '一度', '二度', '三度'], PEOPLE = ['', '一人', '二人', '三人', '四人']
const DAYS = ['', '明日', 'あさって']
const jobsOf = (w: StaffId, s?: Loop): Job[] => [...STAFF[w].can, ...STAFF[w].learn, ...(s && canHost(s, w) ? ['branch' as const] : [])]
const when = (s: Loop, w: StaffId): string => { const n = nextVisit(s, w); return `次に来るのは、${DAYS[n] ?? `${n}日後`}` }
const skill = (s: Loop, w: StaffId, job: Job): string => { const r = rankOf(s, w, job); return r === 0 ? `${RANKS[0]}。あと${COUNT[lessons(s, w, job)]}、一緒に` : r === 2 ? `${RANKS[2]}。${JOB[job].perk}` : RANKS[1] }

type Order = 'wage' | 'can'
/** お給料の少ない順か、できる仕事の多い順。同じなら、もう一方で並べる */
const sorted = (all: StaffId[], by: Order) => [...all].sort((a, b) => (by === 'wage' ? STAFF[a].wage - STAFF[b].wage : STAFF[b].can.length - STAFF[a].can.length) || STAFF[b].learn.length - STAFF[a].learn.length)
const Sort = ({ by, set }: { by: Order; set: (o: Order) => void }) => <div className="two sort" role="group" aria-label="並べ方">{([['wage', 'お給料の少ない順'], ['can', 'できる仕事の多い順']] as const).map(([k, name]) => <button key={k} className={by === k ? 'mine' : ''} aria-pressed={by === k} onClick={() => set(k)}>{name}</button>)}</div>
/** 見比べる札。できる仕事は ●、一緒に覚えられる仕事は ○。それぞれ言葉でも出す */
const Sheet = ({ s, w }: { s: Loop; w: StaffId }) => (
  <span className="person">
    <span className="tagline"><strong>{STAFF[w].name}</strong><small>{STAFF[w].wage ? `働いた日に${STAFF[w].wage}枚` : 'お金はかからない'}</small></span>
    <small>{STAFF[w].was}</small>
    <span className="can">{jobsOf(w).map((j) => { const known = !!s.team.staff[w] && rankOf(s, w, j) > 0, can = known || STAFF[w].can.includes(j); return <small key={j} className={can ? 'yes' : ''}>{can ? '' : '見習い・'}{JOB[j].name}</small> })}</span>
  </span>
)
const Guide = ({ who }: { who: StaffId[] }) => { const w = who.find((x) => STAFF[x].speaks); return w ? <p className="note">{STAFF[w].name}がいると、施設の案内を{STAFF[w].speaks}でも出せる。知り合える人が、増える。</p> : null }

/** 施設を始める日。候補を見比べて、だれと始めるかを決める */
export function Start({ s, act }: { s: Loop; act: (a: Action) => void }) {
  const [picked, setPicked] = useState<StaffId[]>([])
  const [by, setBy] = useState<Order>('wage')
  const all = sorted(newFaces(s).filter((w) => STAFF[w].wage), by), max = openSeats(s), sum = picked.reduce((n, w) => n + STAFF[w].wage, 0)
  return (
    <>
      <h1>だれと、始める？</h1>
      <p className="lead">来てもらえるのは、{PEOPLE[max]}まで。後から、替わってもらうこともできる。</p>
      <Sort by={by} set={setBy} />
      <div role="group" aria-label="来てもらう人">{all.map((w) => { const on = picked.includes(w); return <button key={w} className={`card row pick${on ? ' mine' : ''}`} aria-pressed={on} disabled={!on && picked.length >= max} onClick={() => setPicked(on ? picked.filter((x) => x !== w) : [...picked, w])}><Who who={w} /><Sheet s={s} w={w} /></button> })}</div>
      <Guide who={picked} />
      <dl className="purse"><dt>みんなが働いた日の、お給料</dt><dd>{sum}枚</dd><dt>施設に入るお金</dt><dd>一日{COINS.spring}枚</dd><dt>今あるお金</dt><dd>{s.coins}枚</dd><dt>検査</dt><dd>一匹{COINS.vet}枚</dd></dl>
      <p className="note">お給料がかかるのは、仕事のあった日だけ。足りない日は、休んでもらう。カフェは夏から。</p>
      <p className="note">{PAPERS}</p>
      <div className="foot"><button className="primary" onClick={() => act({ type: 'begin', who: picked })}>{picked.length ? `${picked.map((w) => STAFF[w].name).join('と')}と、始める` : '仲間とだけで、始める'}</button></div>
    </>
  )
}

/** 手伝ってくれる人と、頼む仕事。ふだんの担当と、今日だけの変更を選ぶ。午前と午後の回数は使わない */
export function Team({ s, act, back }: { s: Loop; act: (a: Action) => void; back: () => void }) {
  const [who, setWho] = useState<StaffId | null>(null)
  const [look, setLook] = useState(false)
  const [by, setBy] = useState<Order>('wage')
  useEffect(() => { document.querySelector('.sheet-body')?.scrollTo(0, 0) }, [who, look])
  const here = crew(s), news = newFaces(s), room = openSeats(s), paid = sorted(news.filter((w) => STAFF[w].wage), by), free = news.filter((w) => !STAFF[w].wage)
  if (who && here.includes(who)) {
    const h = s.team.staff[who]!, now = dutyOf(s, who), today = comes(s, who)
    const pick = (once: boolean, on: Job | 'off') => <div className="jobs" role="group" aria-label={once ? '今日だけ' : 'ふだんの担当'}>
      {[...jobsOf(who, s).filter((j) => j !== 'cafe' || hasCafe(s)), 'off' as const].map((j) => <button key={j} className={on === j ? 'mine' : ''} aria-pressed={on === j} onClick={() => act({ type: 'duty', who, job: j, once })}>{j === 'off' ? '休み' : JOB[j].name}</button>)}
    </div>
    return (
      <>
        <div className="cathead"><Who who={who} /><div><h1>{STAFF[who].name}</h1><small>{STAFF[who].was}{STAFF[who].wage > 0 && `。働いた日に${STAFF[who].wage}枚`}</small></div></div>
        <h2 className="ask">ふだんの担当</h2>{pick(false, h.duty)}
        {today && h.duty !== 'off' && <><h2 className="ask">今日だけ、変える</h2>{pick(true, now)}</>}
        <ul className="facts skill">{jobsOf(who).map((j) => <li key={j}><strong>{JOB[j].name}</strong>{skill(s, who, j)}{j === 'cafe' && !hasCafe(s) && '（夏から）'}</li>)}</ul>
        <p className="note">{today ? '' : `${when(s, who)}。`}{now !== 'off' && today && rankOf(s, who, now) === 0 ? `今日、自分で${JOB[now].name}をすると、一緒に覚えられる。` : '担当の仕事がない日は、できるほかの仕事をする。'}</p>
        <button className="link" onClick={() => setWho(null)}>戻る</button>
        <button className="link" onClick={() => { act({ type: 'leave', who }); setWho(null) }}>しばらく、休んでいてもらう</button>
      </>
    )
  }
  const Join = ({ w, open }: { w: StaffId; open: boolean }) => <div className="card"><div className="caption"><Who who={w} /><Sheet s={s} w={w} /></div>{open && <button className="primary" onClick={() => act({ type: 'hire', who: w, yes: true })}>{s.team.staff[w] ? 'また、来てもらう' : '来てもらう'}</button>}</div>
  if (look) return (
    <>
      <h1>従業員の候補</h1>
      <p className="note">{room ? `あと${PEOPLE[room]}、来てもらえる。` : `今は、${PEOPLE[seats(s)]}まで。だれかに休んでいてもらうか、スタッフの部屋を建てると、来てもらえる。`}</p>
      <Sort by={by} set={setBy} />
      {paid.map((w) => <Join key={w} w={w} open={room > 0} />)}
      <Guide who={paid.filter((w) => !s.friends.includes('yang') && STAFF[w].speaks).slice(0, 1)} />
      <p className="note">{PAPERS}</p>
      <button className="link" onClick={() => setLook(false)}>戻る</button>
    </>
  )
  return (
    <>
      <h1>手伝ってくれる人</h1>
      {here.map((w) => { const d = dutyOf(s, w), today = comes(s, w); return <button key={w} className="card row" onClick={() => setWho(w)}><Who who={w} /><span><strong>{STAFF[w].name}</strong><small>{d === 'off' ? '休みにしている' : today ? `今日は、${JOB[d].name}。${JOB[d].note}` : when(s, w)}</small></span></button> })}
      {free.map((w) => <Join key={w} w={w} open />)}
      {paid.length > 0 && <button className="card row" onClick={() => setLook(true)}><Icon name="people" /><span><strong>従業員の候補を見る</strong><small>{room ? `あと${PEOPLE[room]}、来てもらえる` : `今は、${PEOPLE[seats(s)]}まで`}</small></span></button>}
      <p className="note">面会と、家族の返事と、譲渡会は、自分でする。</p>
      <button className="link" onClick={back}>戻る</button>
    </>
  )
}
