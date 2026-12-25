import { useState } from 'react'
import { APPLICANTS, CHECKED, TOPIC_IDS, TOPICS } from '../data/applicants.ts'
import { CATS } from '../data/cats.ts'
import { DAYS, LIMITS, RESCUE_DAY } from '../data/schedule.ts'
import { DECLINE_REASONS, PAIRING } from '../data/texts.ts'
import type { CatId, TopicId } from '../data/types.ts'
import { foundConcerns, homeCats, foundFixes, offeredConditions } from '../game/engine.ts'
import { CatPortrait } from './CatArt.tsx'
import { Icon, type IconName } from './Icon.tsx'
import { toTop } from './Sheet.tsx'
import { ThinkView } from './ThinkView.tsx'
import type { Action, GameState, Scene } from '../game/state.ts'

const TOPIC_ICONS: Record<TopicId, IconName> = { absent: 'clock', home: 'door', household: 'people', cost: 'coin', contact: 'home', future: 'umbrella' }
type Mode = 'menu' | 'trial' | 'other' | 'foster' | 'decline'

export function InterviewView({ s, scene, act, imagine }: { s: GameState; scene: Extract<Scene, { type: 'interview' }>; act: (a: Action) => void; imagine: (cat: CatId | null) => void }) {
  const p = APPLICANTS[scene.applicant]
  const asked = s.interviews[p.id].asked
  const wish = CATS[p.wish]
  const cats = homeCats(s)
  const wishHere = cats.includes(p.wish)
  const [mode, setMode] = useState<Mode>('menu')
  const [cat, setCat] = useState<CatId | null>(null)
  const [conds, setConds] = useState<TopicId[]>([])
  const left = LIMITS.questions - asked.length

  const talkOf = (topics: TopicId[]) => (
    <dl className="talk">
      {topics.map((t) => <div key={t}><dt>{TOPICS[t].question}</dt><dd>「{p.answers[t]}」</dd></div>)}
    </dl>
  )
  const iv = s.interviews[p.id]
  const canThink = cats.length > 0 && asked.length > 0 && iv.triesLeft > 0
  const go = (m: Mode, c: CatId | null = null) => {
    setMode(m); setCat(c)
    // 気づいたことは、初めから付けておく
    setConds(c ? offeredConditions(s, p.id, c).filter((o) => o.available).map((o) => o.concern.topic).slice(0, LIMITS.conditions) : [])
    toTop()
  }

  if (scene.step === 'form') return (
    <>
      <h1>面談：{p.name}</h1>
      <div className="box">
        <p><strong>申込書</strong></p>
        <div className="cathead"><CatPortrait cat={p.wish} mood="normal" /><p>{p.name}（{p.profile}）<br />希望：{wish.name}（{wish.look}）</p></div>
        <p>{p.form}</p>
        <p className="note">{CHECKED}</p>
      </div>
      {wishHere ? <p>{p.greeting}</p> : <>
        <p>最初に、{wish.name}は今ここにいないことを伝えた。</p>
        <p>{p.wishGone}</p>
        {cats.length === 0 && <p>今日は、紹介できる猫が家にいない。話だけでも聞くことにした。</p>}
      </>}
      <button className="primary" onClick={() => act({ type: 'step', step: 'ask' })}>話を聞く</button>
    </>
  )

  if (scene.step === 'ask') return (
    <>
      <h1>{p.name}に聞く</h1>
      <div aria-live="polite">{asked.length > 0 && talkOf(asked.slice(-1))}</div>
      {asked.length > 1 && <details><summary>前に聞いた話</summary>{talkOf(asked.slice(0, -1))}</details>}
      {left > 0 && <>
        <p className="note">今日聞けるのは、あと{left}つ</p>
        <div className="topics">{TOPIC_IDS.filter((t) => !asked.includes(t)).map((t) => <button key={t} onClick={() => { act({ type: 'ask', topic: t }); toTop() }}><Icon name={TOPIC_ICONS[t]} />{TOPICS[t].label}</button>)}</div>
      </>}
      {canThink
        ? <button className={left === 0 ? 'primary' : 'link'} onClick={() => act({ type: 'step', step: 'think' })}>猫の癖と重ねて考える</button>
        : <button className={left === 0 ? 'primary' : 'link'} onClick={() => act({ type: 'step', step: 'decide' })}>返事を考える</button>}
    </>
  )

  if (scene.step === 'think') return <ThinkView s={s} applicant={p.id} act={act} imagine={imagine} />

  const talk = asked.length > 0 && <details><summary>聞いた話を読み返す</summary>{talkOf(asked)}</details>
  const cancel = <button className="link" onClick={() => go('menu')}>ほかの道を考える</button>

  if ((mode === 'trial' || mode === 'other') && cat) {
    const found = foundConcerns(s, p.id, cat)
    const offered = offeredConditions(s, p.id, cat)
    return (
      <>
        <h1>{CATS[cat].name}を{p.name}の家へ</h1>
        {found.filter((c) => c.condition === null).map((c) => <div key={c.topic} className="reply"><p>{c.insight}</p><p className="note">{PAIRING.hard}</p></div>)}
        {foundFixes(s, p.id, cat).map((c) => <div key={c.topic} className="reply"><p>{c.insight}</p><p className="note">{PAIRING.place}</p></div>)}
        {found.length === 0 && <p>先に整えておくことは、まだ見つかっていない。このまま送り出して、様子を聞くこともできる。</p>}
        {offered.length > 0 && (
          <fieldset>
            <legend>約束してもらうこと</legend>
            {offered.map(({ concern: c, available }) => (
              <label key={c.topic}>
                <input type="checkbox" disabled={!available} checked={conds.includes(c.topic)}
                  onChange={(e) => setConds(e.target.checked ? [...conds, c.topic] : conds.filter((x) => x !== c.topic))} />
                <span>{c.condition}<small>{c.insight}</small>{!available && <small>今は{CATS[c.pairWith!].name}が家にいない</small>}</span>
              </label>
            ))}
          </fieldset>
        )}
        {talk}
        <button className="primary" onClick={() => act({ type: 'propose', mode: 'trial', cat, conditions: conds })}>トライアルに進む</button>
        {cancel}
      </>
    )
  }

  if (mode === 'other' || mode === 'foster') return (
    <>
      <h1>{mode === 'other' ? '別の猫を薦める' : '預かりとして託す'}</h1>
      {mode === 'foster' && <p>正式な譲渡はせず、費用はこちらが持つ。3日後に一度、様子が届く。</p>}
      {(mode === 'other' ? cats.filter((c) => c !== p.wish) : cats).map((c) => (
        <button key={c} onClick={() => (mode === 'other' ? go('other', c) : act({ type: 'propose', mode: 'foster', cat: c, conditions: [] }))}>
          {CATS[c].name}<small>{CATS[c].look}</small>
        </button>
      ))}
      {cancel}
    </>
  )

  if (mode === 'decline') return (
    <>
      <h1>今回は見送る</h1>
      <p>理由を話して、別の道を伝える。</p>
      {DECLINE_REASONS.map((d, i) => <button key={i} onClick={() => act({ type: 'decline', reason: i })}>{d.reason}</button>)}
      {cancel}
    </>
  )

  return (
    <>
      <h1>{p.name}への返事</h1>
      <p className="note">希望：{wish.name}{!wishHere && '（今は家にいない）'}</p>
      {iv.pairs.filter((x) => x.result === 'hit').map((x) => (
        <div key={x.cat + x.topic} className="reply"><p>{foundConcerns(s, p.id, x.cat).find((c) => c.topic === x.topic)!.insight}</p></div>
      ))}
      {wishHere && <button onClick={() => go('trial', p.wish)}>{wish.name}のトライアルに進む</button>}
      {cats.some((c) => c !== p.wish) && <button onClick={() => go('other')}>別の猫を薦める</button>}
      {cats.length > 0 && <button onClick={() => go('foster')}>預かりとして託す</button>}
      {scene.via !== 'deadline' && <button onClick={() => act({ type: 'hold' })}>{scene.via === 'home' ? 'まだ考える' : '保留する'}{scene.via === 'first' && <small>7日待ってもらえる{cats.length === 0 && s.day + DAYS.hold > RESCUE_DAY && '。次の猫が来たら、声をかけられる'}</small>}</button>}
      {scene.via === 'deadline' && <button onClick={() => act({ type: 'lapse' })}>返事をしないまま過ごす</button>}
      <button onClick={() => go('decline')}>今回は見送る</button>
      {canThink && <button className="link" onClick={() => act({ type: 'step', step: 'think' })}>猫の癖と重ねて考える（あと{iv.triesLeft}回）</button>}
      {talk}
      {left > 0 && <button className="link" onClick={() => act({ type: 'step', step: 'ask' })}>もう少し話を聞く</button>}
    </>
  )
}
