import { useEffect, useState } from 'react'
import { Icon } from '../ui/Icon.tsx'
import { canHost, catsAt, comes, crew, dutyOf, hasCafe, mySkill, newFaces, nextVisit, openSeats, seats, skillOf, stayCats, vetCats, type Action, type Loop } from './engine.ts'
import { Face, Who } from './Records.tsx'
import { COINS, yen, type Cat } from './data.ts'
import { SkillBar } from './Site.tsx'
import { JOB, JOBS, MINE, MINE_NOTE, PAPERS, PERK, STAFF, type Job, type StaffId } from './staff.ts'

const PEOPLE = ['', '一人', '二人', '三人', '四人']
const DAYS = ['', '明日', 'あさって']
const jobsOf = (s: Loop): Job[] => [...JOBS.filter((j) => j !== 'branch'), ...(canHost(s) ? ['branch' as const] : [])]
const when = (s: Loop, w: StaffId): string => { const n = nextVisit(s, w); return `次に来るのは、${DAYS[n] ?? `${n}日後`}` }
type Order = 'wage' | 'can'
/** お給料の少ない順か、得意な仕事の多い順。同じなら、もう一方で並べる */
const sorted = (all: StaffId[], by: Order) => [...all].sort((a, b) => (by === 'wage' ? STAFF[a].wage - STAFF[b].wage : STAFF[b].can.length - STAFF[a].can.length) || STAFF[b].learn.length - STAFF[a].learn.length)
const Sort = ({ by, set }: { by: Order; set: (o: Order) => void }) => <div className="two sort" role="group" aria-label="並べ方">{([['wage', 'お給料の少ない順'], ['can', '得意な仕事の多い順']] as const).map(([k, name]) => <button key={k} className={by === k ? 'mine' : ''} aria-pressed={by === k} onClick={() => set(k)}>{name}</button>)}</div>
/** 見比べる札。仕事ごとの腕前を、レベルで出す。色の付いた札は、Lv3 から上 */
const Sheet = ({ s, w }: { s: Loop; w: StaffId }) => (
  <span className="person">
    <span className="tagline"><strong>{STAFF[w].name}</strong><small>{STAFF[w].wage ? `働いた日に${yen(STAFF[w].wage)}` : 'お金はかからない'}</small></span>
    <small>{STAFF[w].was}</small>
    <span className="can">{JOBS.filter((j) => j !== 'branch').map((j) => { const { lv } = skillOf(s, w, j); return <small key={j} className={lv > 2 ? 'yes' : ''}>{JOB[j].name} Lv{lv}</small> })}</span>
  </span>
)
const Guide = ({ who }: { who: StaffId[] }) => { const w = who.find((x) => STAFF[x].speaks); return w ? <p className="note">{STAFF[w].name}がいると、施設の案内を{STAFF[w].speaks}でも出せる。知り合える人が、増える。</p> : null }

/** 今日、手の要る仕事。だれに来てもらうかを考える材料 */
function Needs({ s }: { s: Loop }) {
  const all: [Job, Cat[]][] = [['fetch', catsAt(s, 'wait')], ['vet', vetCats(s)], ['care', stayCats(s).filter((c) => s.cats[c]!.stage < 3)]]
  return <ul className="facts needs" aria-label="手の要る仕事">{all.map(([j, cats]) => <li key={j}><strong>{JOB[j].name}</strong><span>{cats.map((c) => <Face key={c} cat={c} />)}</span><small>{cats.length ? `${cats.length}匹` : '今日は、いない'}</small></li>)}</ul>
}

/** 二日目の朝。自分だけで一日過ごした後に、だれに来てもらうかを決める */
export function Start({ s, act }: { s: Loop; act: (a: Action) => void }) {
  const [picked, setPicked] = useState<StaffId[]>([])
  const [by, setBy] = useState<Order>('can')
  const all = sorted(newFaces(s).filter((w) => STAFF[w].wage), by), max = openSeats(s), sum = picked.reduce((n, w) => n + STAFF[w].wage, 0)
  return (
    <>
      <h1>だれに、来てもらう？</h1>
      <p className="lead">ひとりだと、一日に二つまで。手伝いたい人が、会いに来てくれた。</p>
      <h2 className="ask">今、手の要る仕事</h2>
      <Needs s={s} />
      <h2 className="ask">会いに来てくれた人</h2>
      <p className="note">来てもらえるのは、{PEOPLE[max]}まで。後から、替わってもらうこともできる。</p>
      <Sort by={by} set={setBy} />
      <div role="group" aria-label="来てもらう人">{all.map((w) => { const on = picked.includes(w); return <button key={w} className={`card row pick${on ? ' mine' : ''}`} aria-pressed={on} disabled={!on && picked.length >= max} onClick={() => setPicked(on ? picked.filter((x) => x !== w) : [...picked, w])}><Who who={w} /><Sheet s={s} w={w} /></button> })}</div>
      <Guide who={picked} />
      <dl className="purse"><dt>みんなが働いた日の、お給料</dt><dd>{yen(sum)}</dd><dt>施設に入るお金</dt><dd>一日{yen(COINS.spring)}</dd><dt>今あるお金<small>施設をつくった後に、手元にある分</small></dt><dd>{yen(s.coins)}</dd><dt>家賃と光熱<small>{COINS.wait}日目までは、かからない</small></dt><dd>一日{yen(COINS.rent)}</dd><dt>ごはんと砂</dt><dd>一匹、一日{yen(COINS.food)}</dd><dt>医療費<small>持病のある猫は、治療が＋{yen(COINS.treat)}</small></dt><dd>一匹{yen(COINS.vet)}</dd></dl>
      <p className="note">だれでも、どの仕事もできる。Lvが高いほど、一日に多くはかどる。働くほど、Lvは上がる。</p>
      <p className="note">お給料がかかるのは、仕事のあった日だけ。足りない日は、休んでもらう。カフェは夏から。</p>
      <p className="note">{PAPERS}</p>
      <div className="foot"><button className={picked.length ? 'primary' : ''} onClick={() => act({ type: 'begin', who: picked })}>{picked.length ? `${picked.map((w) => STAFF[w].name).join('と')}と、始める` : '仲間とだけで、続ける'}<small>{sum ? `みんなが働いた日のお給料は、${yen(sum)}` : 'お給料は、かからない'}</small></button></div>
    </>
  )
}

/** 手伝ってくれる人と、頼む仕事。ふだんの担当と、今日だけの変更を選ぶ。午前と午後の回数は使わない */
export function Team({ s, act, back, own = false }: { s: Loop; act: (a: Action) => void; back: () => void; /** 自分の腕前から開く */ own?: boolean }) {
  const [who, setWho] = useState<StaffId | null>(null)
  const [look, setLook] = useState(false)
  const [by, setBy] = useState<Order>('wage')
  useEffect(() => { document.querySelector('.sheet-body')?.scrollTo(0, 0) }, [who, look])
  const [me, setMe] = useState(own)
  if (me) return (
    <>
      <h1>自分の腕前</h1>
      <ul className="facts skill">{MINE.map((m) => { const k = mySkill(s, m); return <li key={m}><strong>{MINE_NOTE[m][0]}</strong><SkillBar k={k} /><small>{MINE_NOTE[m][1]}{k.lv >= PERK && m !== 'care' && m !== 'meet' ? `。${JOB[m].perk}` : ''}</small></li> })}</ul>
      <p className="note">その仕事をするほど上がる。一度で合う過ごし方を選んだ時や、暮らしの合う家につないだ時は、早く上がる。</p>
      <button className="link" onClick={() => (own ? back() : setMe(false))}>戻る</button>
    </>
  )
  const here = crew(s), news = newFaces(s), room = openSeats(s), paid = sorted(news.filter((w) => STAFF[w].wage), by), free = news.filter((w) => !STAFF[w].wage)
  if (who && here.includes(who)) {
    const h = s.team.staff[who]!, now = dutyOf(s, who), today = comes(s, who)
    const pick = (once: boolean, on: Job | 'off') => <div className="jobs" role="group" aria-label={once ? '今日だけ' : 'ふだんの担当'}>
      {[...jobsOf(s).filter((j) => j !== 'cafe' || hasCafe(s)), 'off' as const].map((j) => <button key={j} className={on === j ? 'mine' : ''} aria-pressed={on === j} onClick={() => act({ type: 'duty', who, job: j, once })}>{j === 'off' ? '休み' : JOB[j].name}</button>)}
    </div>
    return (
      <>
        <div className="cathead"><Who who={who} /><div><h1>{STAFF[who].name}</h1><small>{STAFF[who].was}{STAFF[who].wage > 0 && `。お給料は、町の助成と合わせて払う。施設が出すのは、働いた日に${yen(STAFF[who].wage)}`}</small></div></div>
        <h2 className="ask">ふだんの担当</h2>{pick(false, h.duty)}
        {today && h.duty !== 'off' && <><h2 className="ask">今日だけ、変える</h2>{pick(true, now)}</>}
        <ul className="facts skill">{jobsOf(s).map((j) => { const k = skillOf(s, who, j); return <li key={j}><strong>{JOB[j].name}</strong><SkillBar k={k} /><small>{JOB[j].what}が、{k.pace}%{j === 'cafe' && !hasCafe(s) && '（夏から）'}{k.lv >= PERK ? `。${JOB[j].perk}` : ''}</small></li> })}</ul>
        <p className="note">{today ? '' : `${when(s, who)}。`}働くほど、腕前が上がる。{now !== 'off' && today && now !== 'branch' ? `今日、自分も${JOB[now].name}をすると、二倍覚える。` : ''}担当の仕事がない日は、得意な仕事を手伝う。</p>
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
      <button className="card row" onClick={() => setMe(true)}><Icon name="hand" /><span><strong>自分の腕前</strong><small>{MINE.map((m) => `${MINE_NOTE[m][0]}Lv${mySkill(s, m).lv}`).join('　')}</small></span></button>
      {here.map((w) => { const d = dutyOf(s, w), today = comes(s, w); return <button key={w} className="card row" onClick={() => setWho(w)}><Who who={w} /><span><strong>{STAFF[w].name}</strong><small>{d === 'off' ? '休みにしている' : today ? `今日は、${JOB[d].name}。Lv${skillOf(s, w, d).lv}、はかどり${skillOf(s, w, d).pace}%` : when(s, w)}</small></span></button> })}
      {free.map((w) => <Join key={w} w={w} open />)}
      {paid.length > 0 && <button className="card row" onClick={() => setLook(true)}><Icon name="people" /><span><strong>従業員の候補を見る</strong><small>{room ? `あと${PEOPLE[room]}、来てもらえる` : `今は、${PEOPLE[seats(s)]}まで`}</small></span></button>}
      <p className="note">面会と、家族の返事と、譲渡会は、自分でする。</p>
      <button className="link" onClick={back}>戻る</button>
    </>
  )
}
