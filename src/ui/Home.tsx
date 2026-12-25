import { useState } from 'react'
import { APPLICANTS } from '../data/applicants.ts'
import { CATS } from '../data/cats.ts'
import { MONEY } from '../data/money.ts'
import { DAYS } from '../data/schedule.ts'
import { SHOP_STAGES } from '../data/texts.ts'
import type { ApplicantId, CatId } from '../data/types.ts'
import { canNight, canSelfAdopt, cardText, heldApplicants, knownCards, money, nextEventDay } from '../game/engine.ts'
import type { Action, GameState } from '../game/state.ts'
import { Icon } from './Icon.tsx'
import { Sheet } from './Sheet.tsx'
import { plansOf } from './Plans.tsx'
import { houseStatus, shopStage, type Spot } from './view.ts'

interface PanelProps { s: GameState; act: (a: Action) => void }

function CatPanel({ s, act, id }: PanelProps & { id: CatId }) {
  const [asking, setAsking] = useState(false)
  const cat = CATS[id]
  const cards = knownCards(s, id).filter((c) => c !== 'paper')
  if (s.places[id] === 'self') return <><h1>{cat.name}</h1><p>うちの猫になった。</p></>
  if (asking) return (
    <>
      <h1>{cat.name}を引き取る</h1>
      <p>自分の猫として迎えるのは、1匹だけ。迎えた猫は店には出ず、取り消せない。{-MONEY.selfAdopt}万円かかる。</p>
      <button onClick={() => act({ type: 'startSelf', cat: id })}>友人に話を聞いてもらう</button>
      <button onClick={() => setAsking(false)}>やめておく</button>
    </>
  )
  return (
    <>
      <h1>{cat.name}</h1>
      <p className="note">{cat.look}</p>
      {cards.length > 0 ? <ul>{cards.map((c) => <li key={c}>{cardText(s, id, c)}</li>)}</ul> : <p>まだ癖を知らない。</p>}
      {canNight(s) ? <button onClick={() => act({ type: 'night', cat: id })}><Icon name="moon" />夜、{cat.name}と過ごす<small>夜の時間を1回使う。送り出した家を訪ねる時にも要る</small></button>
        : <p className="note">{s.nightsLeft > 0 ? '今日の夜の時間は、もう使った。' : '使える夜の時間は、もう残っていない。'}</p>}
      {canSelfAdopt(s) && <button onClick={() => setAsking(true)}><Icon name="home" />自分で引き取る</button>}
    </>
  )
}

function HousePanel({ s, act, id }: PanelProps & { id: ApplicantId }) {
  const p = APPLICANTS[id]
  const { trial: t } = houseStatus(s, id)
  const names = t?.cats.map((c) => CATS[c].name).join('と')
  const held = heldApplicants(s).includes(id)
  return (
    <>
      <h1>{p.name}の家</h1>
      <p className="note">{p.profile}</p>
      <p>{held ? `${s.interviews[id].heldDay! + DAYS.hold}日目まで、返事を待ってくれている。` : !t ? '今は、猫はいない。'
        : t.status === 'active' ? `${names}が、${t.startDay}日目からトライアル中。${t.startDay + DAYS.formal}日目に正式譲渡の予定。`
          : t.status === 'foster' ? `${names}を預かってもらっている。` : `${names}が暮らしている。`}</p>
      {held && <button className="primary" onClick={() => act({ type: 'reply', applicant: id })}>{p.name}に返事をする</button>}
    </>
  )
}

const ShopPanel = ({ s }: { s: GameState }) => (
  <>
    <h1>店の予定地</h1>
    <p>{SHOP_STAGES[shopStage(s.day)].text}</p>
    <p>月末の支払いの後に{MONEY.goal}万円が残れば、開店できる。</p>
    <p className="note">今の貯金は{money(s)}万円。</p>
  </>
)

export function Home({ s, act, spot, setSpot, openBook, openPlans, toTitle }: PanelProps & { spot: Spot | null; setSpot: (s: Spot | null) => void; openBook: () => void; openPlans: () => void; toTitle: () => void }) {
  const hint = heldApplicants(s).length > 0 ? '返事を待っている家がある。' : canNight(s) ? '猫に触れると、夜を一緒に過ごせる。' : null
  const next = plansOf(s)[0]
  return (
    <>
      <h2 className="visually-hidden">家</h2>
      <div aria-live="polite">
        {spot ? (
          <Sheet key={JSON.stringify(spot)} close={() => setSpot(null)}>
            {spot.kind === 'cat' ? <CatPanel s={s} act={act} id={spot.id} /> : spot.kind === 'house' ? <HousePanel s={s} act={act} id={spot.id} /> : <ShopPanel s={s} />}
          </Sheet>
        ) : (
          <>
            {next && <button className="todo" onClick={openPlans}><Icon name="calendar" /><span><small>あと{next.day - s.day}日</small>{next.text}</span></button>}
            {hint && <p className="hint">{hint}</p>}
          </>
        )}
      </div>
      <nav className="dock" aria-label="家でできること">
        <button onClick={openBook}><Icon name="book" />手がかり帳</button>
        <button onClick={openPlans}><Icon name="calendar" />予定</button>
        <button onClick={toTitle}><Icon name="door" />タイトル</button>
        <button className="primary" onClick={() => { setSpot(null); act({ type: 'advanceDay' }) }}>{nextEventDay(s)}日目へ進む</button>
      </nav>
    </>
  )
}
