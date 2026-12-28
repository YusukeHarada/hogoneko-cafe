import { useState } from 'react'
import { CHECKED, TOPIC_IDS, TOPICS } from '../data/applicants.ts'
import { CATS } from '../data/cats.ts'
import { meeting } from '../data/meeting.ts'
import { DAYS, LIMITS, RESCUE_DAY } from '../data/schedule.ts'
import { DECLINE_REASONS, PAIRING } from '../data/texts.ts'
import type { CatId, TopicId } from '../data/types.ts'
import { cardText, foundConcerns, foundFixes, homeCats, knownCards, offeredConditions } from '../game/engine.ts'
import { fateOf, personOf } from '../game/fate.ts'
import { CatPortrait } from './CatArt.tsx'
import type { Action, GameState, Scene } from '../game/state.ts'
import { toTop } from './Sheet.tsx'
import { useAnswer } from './touch.ts'

/** 第1章の面会。施設の面会と同じ形で、暮らしと猫のことを並べ、聞くことを選び、同じ画面で返事をする */
export function InterviewView({ s, scene, act }: { s: GameState; scene: Extract<Scene, { type: 'interview' }>; act: (a: Action) => void }) {
  const f = fateOf(s), p = personOf(scene.applicant, f), { asked } = s.interviews[p.id], wish = CATS[p.wish], cats = homeCats(s), here = cats.includes(p.wish)
  const [cat, setCat] = useState<CatId | undefined>(here ? p.wish : cats[0])
  /** 外した約束。気づいたことは、初めから付けておく */
  const [off, setOff] = useState<TopicId[]>([])
  const [no, setNo] = useState(false)
  const left = LIMITS.questions - asked.length, known = cat ? knownCards(s, cat) : []
  const offered = cat ? offeredConditions(s, p.id, cat) : [], fixes = cat ? foundFixes(s, p.id, cat) : [], hard = cat ? foundConcerns(s, p.id, cat).filter((c) => c.condition === null) : []
  const conds = offered.filter((o) => o.available && !off.includes(o.concern.topic)).map((o) => o.concern.topic).slice(0, LIMITS.conditions)

  useAnswer(asked.length)
  const met = cat && asked.length > 0 ? meeting(p.id, cat, conds, f, hard.length > 0) : null

  if (no) return (
    <>
      <h1>今回は、見送る</h1>
      <p>理由を話して、別の道を伝える。</p>
      {DECLINE_REASONS.map((d, i) => <button key={i} onClick={() => act({ type: 'decline', reason: i })}>{d.reason}</button>)}
      <button className="link" onClick={() => { setNo(false); toTop() }}>ほかの道を考える</button>
    </>
  )

  return (
    <>
      <h1>{p.name}{cat && `と、${CATS[cat].name}`}</h1>
      {here ? asked.length === 0 && <p>{p.greeting}</p> : <p>{wish.name}は今、ここにいない。{p.wishGone}{!cat && '今日は、紹介できる猫が家にいない。話だけでも、聞くことにした。'}</p>}
      {cats.length > 1 && (
        <div className="tray" role="group" aria-label="会ってもらう猫">
          {cats.map((c) => <button key={c} className={c === cat ? 'out' : ''} aria-pressed={c === cat} onClick={() => { setCat(c); setOff([]) }}><CatPortrait cat={c} mood="normal" /><small>{CATS[c].name}</small><small className="how">{c === p.wish ? '会いたい猫' : 'ほかの猫'}</small></button>)}
        </div>
      )}
      <dl className="both">
        <dt>{p.name}の暮らし</dt><dd><span>{p.profile}</span><span>{p.form}</span>{!asked.length && <span className="how">{CHECKED}</span>}</dd>
        {cat && <><dt>{CATS[cat].name}のこと</dt><dd>{known.map((c) => <span key={c}>{cardText(s, cat, c)}</span>)}{known.length < 4 && <span className="how">まだ知らない癖も、ありそうだ。一緒に過ごすと、分かる。</span>}</dd></>}
      </dl>
      {asked.length > 0 && <dl className="both heard" aria-live="polite">{asked.map((t) => [<dt key={t} className={t === asked.at(-1) ? 'newest' : undefined}>{TOPICS[t].label}</dt>, <dd key={`${t}a`}>「{p.answers[t]}」</dd>])}</dl>}
      {met && <dl className="both" aria-live="polite"><dt>猫に、会ってもらった</dt><dd><span className={`feel ${met.feel}`}>{met.text}<strong>{CATS[cat!].name}とは、{met.says}</strong></span></dd></dl>}
      {(hard.length > 0 || fixes.length > 0) && <div className="learn"><small>気づいたこと</small>{[...hard, ...fixes].map((c) => <p key={c.topic}>{c.insight}{hard.includes(c) ? PAIRING.hard : PAIRING.place}</p>)}</div>}
      {offered.length > 0 && (
        <fieldset>
          <legend>約束してもらうこと</legend>
          {offered.map(({ concern: c, available }) => (
            <label key={c.topic}>
              <input type="checkbox" disabled={!available} checked={conds.includes(c.topic)} onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== c.topic) : [...off, c.topic])} />
              <span>{c.condition}<small>{c.insight}</small>{!available && <small>今は{CATS[c.pairWith!].name}が家にいない</small>}</span>
            </label>
          ))}
        </fieldset>
      )}
      {left > 0 && <><h2 className="ask">{asked.length ? `あと${left}つ、聞ける` : `何を聞く？　${left}つまで`}</h2><div className="jobs topics">{TOPIC_IDS.filter((t) => !asked.includes(t)).map((t) => <button key={t} onClick={() => act({ type: 'ask', topic: t })}>{TOPICS[t].label}</button>)}</div></>}
      {(asked.length > 0 || scene.via !== 'first') && <>
        {cat && <button className="primary" onClick={() => act({ type: 'propose', mode: 'trial', cat, conditions: conds })}>トライアルを始める<small>{CATS[cat].name}を、{p.name}の家へ</small></button>}
        {scene.via !== 'deadline'
          ? <button onClick={() => act({ type: 'hold' })}>{scene.via === 'home' ? 'まだ、考える' : '返事を、待ってもらう'}{scene.via === 'first' && <small>7日待ってもらえる{!cats.length && s.day + DAYS.hold > RESCUE_DAY && '。次の猫が来たら、声をかけられる'}</small>}</button>
          : <button onClick={() => act({ type: 'lapse' })}>返事をしないまま過ごす</button>}
        {cat && <button onClick={() => act({ type: 'propose', mode: 'foster', cat, conditions: [] })}>預かりとして託す<small>正式な譲渡はせず、費用はこちらが持つ</small></button>}
        <button className="link" onClick={() => { setNo(true); toTop() }}>今回は、見送る</button>
      </>}
    </>
  )
}
