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
  useEffect(toTop, [iv.pairs.length])
  // 選んだ猫を、相手の家に置いて見せる
  useEffect(() => { imagine(cat); return () => imagine(null) }, [cat])

  const last = iv.pairs.at(-1)
  const solved = (t: TopicId) => iv.pairs.some((x) => x.cat === cat && x.topic === t && x.result === 'hit')
  const tried = card !== null && topic !== null
    && iv.pairs.some((x) => x.cat === cat && x.topic === topic && x.card === card)
  const cards = knownCards(s, cat)
  const choose = () => {
    if (!card || !topic) return
    act({ type: 'pair', cat, card, topic })
    setCard(null); setTopic(null)
  }

  return (
    <>
      <h1>暮らしを思い浮かべる</h1>
      <div aria-live="polite">
        {last ? <PairReply s={s} applicant={applicant} pair={last} />
          : <p>猫のことと、聞いた話を一つずつ選ぶ。ぶつかりそうな組が見つかれば、先に整えられる。</p>}
      </div>
      {iv.triesLeft > 0 && (
        <>
          {cats.length > 1 && (
            <div className="tabs" role="group" aria-label="どの猫で考えるか">
              {cats.map((c) => <button key={c} aria-pressed={c === cat} onClick={() => { setCat(c); setCard(null); setTopic(null) }}>{CATS[c].name}</button>)}
            </div>
          )}
          <section className="cards">
            <h2>{CATS[cat].name}のこと</h2>
            {cards.map((c) => <button key={c} aria-pressed={c === card} onClick={() => setCard(c)}>{cardText(s, cat, c)}</button>)}
            {cards.length < 4 && <p className="note">{cards.length === 1 ? 'まだ癖を知らない。' : 'まだ知らない癖もありそうだ。'}</p>}
          </section>
          <section className="cards">
            <h2>{p.name}の話</h2>
            {iv.asked.map((t) => (
              <button key={t} aria-pressed={t === topic} disabled={solved(t)} onClick={() => setTopic(t)}>
                「{p.answers[t]}」<small>{solved(t) ? 'もう気づいた' : TOPICS[t].label}</small>
              </button>
            ))}
          </section>
          <div className="slots">
            <p><span>{card ? cardText(s, cat, card) : `${CATS[cat].name}のこと`}</span><b aria-hidden="true">×</b><span>{topic ? TOPICS[topic].label : '聞いた話'}</span></p>
            <button className="primary" disabled={!card || !topic || tried} onClick={choose}>{tried ? 'この組は、もう考えた' : '重ねて考える'}<small>あと{iv.triesLeft}回</small></button>
          </div>
        </>
      )}
      <button className={iv.triesLeft > 0 ? 'link' : 'primary'} onClick={() => act({ type: 'step', step: 'decide' })}>返事を考える</button>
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
