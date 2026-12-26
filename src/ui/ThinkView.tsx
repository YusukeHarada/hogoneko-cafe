import { useEffect, useState } from 'react'
import { APPLICANTS, TOPICS } from '../data/applicants.ts'
import { CATS } from '../data/cats.ts'
import { MATCHES } from '../data/matches.ts'
import { PAIRING } from '../data/texts.ts'
import type { ApplicantId, CardId, CatId, TopicId } from '../data/types.ts'
import { cardText, homeCats, knownCards } from '../game/engine.ts'
import type { Action, GameState, Pair } from '../game/state.ts'
import { toTop } from './Sheet.tsx'

/** 猫の癖と、聞いた話を一つずつ重ねて、ぶつかる所を探す */
export function ThinkView({ s, applicant, act, imagine }: { s: GameState; applicant: ApplicantId; act: (a: Action) => void; imagine: (cat: CatId | null) => void }) {
  const p = APPLICANTS[applicant]
  const iv = s.interviews[applicant]
  const cats = homeCats(s)
  const [cat, setCat] = useState<CatId>(cats.includes(p.wish) ? p.wish : cats[0])
  const [card, setCard] = useState<CardId | null>(null)
  const [topic, setTopic] = useState<TopicId | null>(null)
  // 一度に見せるのは片方だけ。選ぶと、もう片方へ移る
  const [side, setSide] = useState<'cat' | 'talk'>('cat')
  const show = (x: 'cat' | 'talk') => { setSide(x); toTop() }
  useEffect(toTop, [iv.pairs.length])
  // 選んだ猫を、相手の家に置いて見せる
  useEffect(() => { imagine(cat); return () => imagine(null) }, [cat])

  const last = iv.pairs.at(-1)
  // 重ねた結果を読んでいる間は、札を出さない
  const [reading, setReading] = useState(iv.pairs.length > 0)
  const decide = () => act({ type: 'step', step: 'decide' })
  const solved = (t: TopicId) => iv.pairs.some((x) => x.cat === cat && x.topic === t && x.result === 'hit')
  const tried = card !== null && topic !== null
    && iv.pairs.some((x) => x.cat === cat && x.topic === topic && x.card === card)
  const cards = knownCards(s, cat)
  const choose = () => {
    if (!card || !topic) return
    act({ type: 'pair', cat, card, topic })
    setCard(null); setTopic(null); setReading(true)
  }

  if (last && reading) return (
    <>
      <h1>暮らしを思い浮かべる</h1>
      <div aria-live="polite"><PairReply s={s} applicant={applicant} pair={last} /></div>
      {iv.triesLeft > 0 && <button className="primary" onClick={() => { setReading(false); show('cat') }}>ほかの組も考える（あと{iv.triesLeft}回）</button>}
      <button className={iv.triesLeft > 0 ? 'link' : 'primary'} onClick={decide}>返事を考える</button>
    </>
  )

  return (
    <>
      {side === 'cat' ? (
        <>
          <h1>{CATS[cat].name}の、何が気になる？</h1>
          {cats.length > 1 && (
            <div className="tabs" role="group" aria-label="どの猫で考えるか">
              {cats.map((c) => <button key={c} aria-pressed={c === cat} onClick={() => { setCat(c); setCard(null); setTopic(null) }}>{CATS[c].name}</button>)}
            </div>
          )}
          <section className="cards">
            {cards.map((c) => <button key={c} aria-pressed={c === card} onClick={() => { setCard(c); if (!topic) show('talk') }}>{cardText(s, cat, c)}</button>)}
            {cards.length < 4 && <p className="note">{cards.length === 1 ? 'まだ癖を知らない。' : 'まだ知らない癖もありそうだ。'}</p>}
          </section>
        </>
      ) : (
        <>
          <h1>どの話と、ぶつかりそう？</h1>
          <section className="cards">
            {iv.asked.map((t) => (
              <button key={t} aria-pressed={t === topic} disabled={solved(t)} onClick={() => { setTopic(t); if (!card) show('cat') }}>
                「{p.answers[t]}」<small>{solved(t) ? 'もう気づいた' : TOPICS[t].label}</small>
              </button>
            ))}
          </section>
        </>
      )}
      <p className="note">うまくいかなそうな組に気づけば、先に整えられる。</p>
      <button className="link" onClick={decide}>返事を考える</button>
      <div className="slots">
        <p className="note">この二つは、ぶつかる？</p>
        <div role="group" aria-label="重ねる二つ">
          <button aria-pressed={side === 'cat'} onClick={() => show('cat')}><small>{CATS[cat].name}のこと</small><span>{card ? cardText(s, cat, card) : '選ぶ'}</span></button>
          <b aria-hidden="true">と</b>
          <button aria-pressed={side === 'talk'} onClick={() => show('talk')}><small>聞いた話</small><span>{topic ? TOPICS[topic].label : '選ぶ'}</span></button>
        </div>
        <button className="primary" disabled={!card || !topic || tried} onClick={choose}>{tried ? 'この組は、もう考えた' : `重ねて考える（あと${iv.triesLeft}回）`}</button>
      </div>
    </>
  )
}

function PairReply({ s, applicant, pair }: { s: GameState; applicant: ApplicantId; pair: Pair }) {
  const c = MATCHES[applicant][pair.cat].concerns.find((x) => x.topic === pair.topic)
  return (
    <div className="reply">
      <p className="note">{cardText(s, pair.cat, pair.card)}<br />「{APPLICANTS[applicant].answers[pair.topic]}」</p>
      {pair.result === 'hit' ? (
        <>
          <p><strong>{c!.insight}</strong></p>
          <p>{c!.condition ? `整えられること：${c!.condition}` : PAIRING.hard}</p>
        </>
      ) : <p>{PAIRING[pair.result]}</p>}
    </div>
  )
}
