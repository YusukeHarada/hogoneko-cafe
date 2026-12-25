import { useState } from 'react'
import { APPLICANTS } from '../data/applicants.ts'
import { CAT_IDS, CATS } from '../data/cats.ts'
import { MONEY } from '../data/money.ts'
import { DAYS } from '../data/schedule.ts'
import type { CatId } from '../data/types.ts'
import { CatPortrait } from './CatArt.tsx'
import type { Mood } from '../data/reactions.ts'
import { canNight, canSelfAdopt, heldApplicants, homeCats, nextEventDay } from '../game/engine.ts'
import type { Action, GameState } from '../game/state.ts'

const HOME_MOODS: Record<CatId, Mood> = { mugi: 'normal', sumi: 'relaxed', kohaku: 'asleep' }

function whereabouts(s: GameState, cat: CatId): string {
  const place = s.places[cat]
  if (place === 'home') return '家にいる'
  if (place === 'self') return 'うちの猫になった'
  const t = s.trials.find((x) => x.cats.includes(cat) && x.status !== 'returned')!
  const name = APPLICANTS[t.applicant].name
  return place === 'trial' ? `${name}の家でトライアル中` : place === 'foster' ? `${name}に預かってもらっている` : `${name}の家で暮らしている`
}

export function Home({ s, act, toTitle }: { s: GameState; act: (a: Action) => void; toTitle: () => void }) {
  const [open, setOpen] = useState<'night' | 'self' | null>(null)
  const cats = homeCats(s)
  const next = nextEventDay(s)
  return (
    <>
      <h1>家</h1>
      <ul className="cats">
        {CAT_IDS.map((id) => (
          <li key={id} className={s.places[id] === 'home' || s.places[id] === 'self' ? '' : 'away'}>
            <CatPortrait cat={id} mood={HOME_MOODS[id]} />
            <div><strong>{CATS[id].name}</strong>{whereabouts(s, id)}</div>
          </li>
        ))}
      </ul>

      {heldApplicants(s).map((a) => (
        <button key={a} onClick={() => act({ type: 'reply', applicant: a })}>
          {APPLICANTS[a].name}に返事をする<small>{s.interviews[a].heldDay! + DAYS.hold}日目まで</small>
        </button>
      ))}

      {canNight(s) && (open === 'night' ? (
        <div className="box">
          <p>夜、誰と過ごす？</p>
          {cats.map((c) => <button key={c} onClick={() => act({ type: 'night', cat: c })}>{CATS[c].name}</button>)}
          <button onClick={() => setOpen(null)}>やめておく</button>
        </div>
      ) : <button onClick={() => setOpen('night')}>夜、猫と過ごす<small>夜の時間は、あと{s.nightsLeft}回。送り出した家を訪ねる時にも使う</small></button>)}

      {canSelfAdopt(s) && (open === 'self' ? (
        <div className="box">
          <p>自分の猫として迎えるのは、1匹だけ。迎えた猫は店には出ず、取り消せない。{-MONEY.selfAdopt}万円かかる。</p>
          {cats.map((c) => <button key={c} onClick={() => act({ type: 'startSelf', cat: c })}>{CATS[c].name}を引き取る</button>)}
          <button onClick={() => setOpen(null)}>やめておく</button>
        </div>
      ) : <button onClick={() => setOpen('self')}>自分で引き取る</button>)}

      <button className="primary" onClick={() => act({ type: 'advanceDay' })}>{next}日目へ進む</button>
      <button className="link" onClick={toTitle}>タイトルへ戻る（記録は残る）</button>
    </>
  )
}
