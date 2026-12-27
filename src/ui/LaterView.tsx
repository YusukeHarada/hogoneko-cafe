import { useEffect } from 'react'
import { STORY } from '../data/chapters.ts'
import { COINS, yen } from '../loop/data.ts'
import { APPLICANTS } from '../data/applicants.ts'
import { CATS } from '../data/cats.ts'
import { KIN, KIN_TEXT } from '../data/kin.ts'
import { CASE_IDS, CASES, TOWN, type CaseId } from '../data/town.ts'
import type { ApplicantId } from '../data/types.ts'
import { finaleLines, kinAfter, springLines, traces, type LaterScene } from '../game/chapters.ts'
import type { Action, GameState } from '../game/state.ts'
import { allies, canMove, costOf, helped, kinFor, kinOn, movesOf, type Town, type TownMove } from '../game/town.ts'
import { toTop } from './Sheet.tsx'

/** 第2章と第3章の、語りと町の相談。施設の一日は LoopApp が受け持つ */
export function LaterView({ s, scene, act }: { s: GameState; scene: LaterScene; act: (a: Action) => void }) {
  const l = s.later!, t = l.town
  const next = (label = '続ける') => <button className="primary" onClick={() => act({ type: 'next' })}>{label}</button>
  const lines = (list: string[]) => list.map((x) => <p key={x}>{x}</p>)

  switch (scene.step) {
    case 'spring': return <><p className="note">第2章</p><h1>{STORY.spring.title}</h1>{lines([...(s.opened ? [] : [STORY.springLate]), ...STORY.spring.lines, ...springLines(l), (l.shelter.coins > COINS.start ? STORY.fund : STORY.fundSmall).replace('{coins}', yen(l.shelter.coins))])}{next('施設の朝へ')}</>
    case 'bridge': return <><h1>{STORY.bridge.title}</h1>{lines(STORY.bridge.lines)}{next()}</>
    case 'autumn': return <><p className="note">第3章</p><h1>{STORY.autumn.title}</h1>{lines([...STORY.autumn.lines, ...traces(l)])}{next('夏へ')}</>

    case 'town': {
      const open = CASE_IDS.filter((id) => !t.cases[id].done)
      return (
        <>
          <h1>町の相談</h1>
          <p>{TOWN.open}</p>
          <p className="note">{TOWN.hint}{t.kin.length > 0 && KIN_TEXT.hint}</p>
          {CASE_IDS.map((id) => { const c = t.cases[id]; return (
            <button key={id} onClick={() => act({ type: 'openCase', id })}>{CASES[id].title}
              <small>{c.done === 'deep' ? `力を合わせた：${CASES[id].ally}` : c.done ? 'できることをした' : c.looked ? '話を聞いた。まだ動いていない' : c.rushed ? '決まりの壁に当たった' : CASES[id].call}</small></button>
          ) })}
          <button className={open.length === 0 || t.days === 0 ? 'primary' : 'link'} onClick={() => act({ type: 'next' })}>{open.length === 0 || t.days === 0 ? '夏を迎える' : 'ここまでにして、夏を迎える'}</button>
        </>
      )
    }
    case 'case': return <CaseView s={s} town={t} id={CASE_IDS[scene.index]} act={act} />
    case 'townend': {
      return <><h1>夏が近づいて</h1>{CASE_IDS.map((id) => <section key={id} className="box"><h3>{CASES[id].title}</h3><p>{CASES[id].after[t.cases[id].done ?? 'left']}</p>{lines(kinAfter(t, id))}</section>)}{next()}</>
    }

    case 'finale': return <><h1>それから</h1>{lines(finaleLines(l))}{next('送り出した記録を見る')}</>
    default: return null
  }
}

function CaseView({ s, town, id, act }: { s: GameState; town: Town; id: CaseId; act: (a: Action) => void }) {
  const c = town.cases[id]
  const text = CASES[id]
  const kin = kinOn(town, id)
  const calls = kinFor(town, id)
  useEffect(toTop, [c])
  // 縁の始まり。猫を迎えた家なら、その猫の話から
  const met = (a: ApplicantId) => { const t = s.trials.find((x) => x.applicant === a && (x.status === 'formal' || x.status === 'foster')); return t ? KIN_TEXT.home.replace('{cat}', CATS[t.cats[0]].name) : KIN_TEXT.apart }
  const label = (m: TownMove) => (m === 'look' ? text.look : text[m].label)
  const back = <button className={c.done ? 'primary' : 'link'} onClick={() => act({ type: 'next' })}>{c.done ? '続ける' : 'ほかの相談を見る'}</button>
  const law = <div className="found"><small>決まりのメモ</small><strong>{text.law.title}</strong><p>{text.law.text}</p></div>
  const helper = kin && <div className="found"><small>手を貸してくれた人</small><strong>{APPLICANTS[kin.who].name}</strong><p>{met(kin.who)}{KIN[kin.who].hello}</p><p>{KIN[kin.who][kin.how].text}</p></div>
  return (
    <>
      <h1>{text.title}</h1>
      <div aria-live="polite">
        {c.done && helper}
        {c.done ? kin?.how === 'light' ? law : <p>{text[c.done].text}</p> : c.looked ? <>{text.found.map((f) => <p key={f}>{f}</p>)}{law}{helper}</> : c.rushed ? <><p>{text.rush.text}</p>{law}</> : <p>{text.call}</p>}
        {c.done === 'deep' && <p className="found"><small>知り合った人</small><strong>{text.ally}</strong></p>}
      </div>
      {!c.done && allies(town).length > 0 && <p className="note">知り合った人：{allies(town).join('、')}</p>}
      {!c.done && <p className="note">どうする？（動ける日は、あと{town.days}日）</p>}
      {movesOf(town, id).map((m) => (
        <button key={m} disabled={!canMove(town, id, m)} onClick={() => act({ type: 'town', move: m })}>{label(m)}<small>{costOf(town, id, m)}日かかる{m === 'deep' && helped(town, id) && `。${text.help}ので、一日短い`}{m === 'deep' && kin && `。${APPLICANTS[kin.who].name}の手伝いで、一日短い`}</small></button>
      ))}
      {calls.length > 0 && (
        <section>
          <h2>{KIN_TEXT.title}</h2>
          <p className="note">{KIN_TEXT.rule}</p>
          {calls.map(({ who, how }) => {
            const other = KIN[who][how === 'deep' ? 'light' : 'deep']
            return <button key={who} onClick={() => act({ type: 'kin', who })}>{APPLICANTS[who].name}<small>{KIN[who][how].label}。{how === 'deep' ? KIN_TEXT.shorter : KIN_TEXT.entrust}</small>{!town.cases[other.case].done && !kinOn(town, other.case) && <small>「{CASES[other.case].title}」でも、力になってくれそう</small>}</button>
          })}
        </section>
      )}
      {back}
    </>
  )
}
