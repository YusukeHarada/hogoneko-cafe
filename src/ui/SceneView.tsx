import { useEffect, useState } from 'react'
import { APPLICANTS, TOPICS } from '../data/applicants.ts'
import { CARE_LABELS, CAT_IDS, CATS } from '../data/cats.ts'
import { MONEY } from '../data/money.ts'
import { LIMITS } from '../data/schedule.ts'
import {
  FORMAL_NOTE, INTRO, ITEM_IDS, ITEMS, NEIGHBOR, REPORT, RESCUE, RETEST, SELF_QUESTIONS, SELF_START, SURGERY, TABBY, PREVIEW,
} from '../data/texts.ts'
import { REAL } from '../data/town.ts'
import { MOMENTS } from '../data/moments.ts'
import type { GoodsId } from '../data/rooms.ts'
import type { CareAct, CatId } from '../data/types.ts'
import {
  cardText, clueText, conditionName, currentMoment, foundConcerns, money, reportView, rescueChoices, trialById, trialRemaining, type CatScene, type ReportScene,
} from '../game/engine.ts'
import { fixOf } from '../game/arrange.ts'
import { Families } from '../loop/Records.tsx'
import { COINS, SEASONS } from '../loop/data.ts'
import { fundOf, fundShort, refundOf } from '../game/chapters.ts'
import { canGoOn, kindOf } from '../loop/engine.ts'
import { endingLines, letterFor, letterTargets, placedTrial } from '../game/letters.ts'
import { canOpen, hasRoom, keepCost } from '../game/rules.ts'
import type { Action, GameState } from '../game/state.ts'
import { ArrangeView } from './ArrangeView.tsx'
import { CatPortrait } from './CatArt.tsx'
import { Icon, type IconName } from './Icon.tsx'
import { InterviewView } from './InterviewView.tsx'
import { LaterView } from './LaterView.tsx'
import { toTop } from './Sheet.tsx'

interface Props { s: GameState; act: (a: Action) => void; restart: () => void; imagine: (cat: CatId | null) => void; held: GoodsId | null; setHeld: (g: GoodsId | null) => void }
const CARE_ICONS: Record<CareAct, IconName> = { wait: 'wait', reach: 'hand', watch: 'eye' }

const Lines = ({ lines }: { lines: string[] }) => <>{lines.map((l, i) => <p key={i}>{l}</p>)}</>
const names = (cats: (keyof typeof CATS)[]) => cats.map((c) => CATS[c].name).join('と')

export function SceneView({ s, act, restart, imagine, held, setHeld }: Props) {
  const scene = s.scene!
  const next = (label = '続ける') => <button className="primary" onClick={() => act({ type: 'next' })}>{label}</button>

  switch (scene.type) {
    case 'intro': return <div className="intro"><Lines lines={INTRO[scene.page]} />{next(scene.page + 1 < INTRO.length ? '続ける' : '猫の様子を見る')}</div>
    case 'notice': return <><h1>{scene.title}</h1><Lines lines={scene.lines} />{next()}</>
    case 'neighbor': return <><h1>夕方の客</h1><Lines lines={NEIGHBOR} />{next()}</>
    case 'cat': return <CatView s={s} scene={scene} act={act} />
    case 'interview': return <InterviewView s={s} scene={scene} act={act} imagine={imagine} />

    case 'sendoff': return (
      <>
        <h1>{CATS[scene.cat].name}に持たせる品</h1>
        <p>{scene.mode === 'foster' ? APPLICANTS[scene.applicant].foster : APPLICANTS[scene.applicant].accept}</p>
        <p>キャリーに、ひとつだけ入れる。</p>
        {ITEM_IDS.map((i) => <button key={i} onClick={() => act({ type: 'item', item: i })}>{ITEMS[i].name}<small>{ITEMS[i].note}</small></button>)}
        <button className="link" onClick={() => act({ type: 'back' })}>判断に戻る</button>
      </>
    )

    case 'arrange': return <ArrangeView s={s} scene={scene} act={act} held={held} setHeld={setHeld} />
    case 'report': return <ReportView s={s} scene={scene} act={act} />

    case 'formal': {
      const t = trialById(s, scene.trial)
      return (
        <>
          <h1>{names(t.cats)}の正式譲渡</h1>
          <p>{FORMAL_NOTE}</p>
          <p>{APPLICANTS[t.applicant].formal}</p>
          <p className="note">譲渡費用の受け取り：+{t.cats.length * MONEY.formal}万円</p>
          {next()}
        </>
      )
    }

    case 'return': {
      const t = trialById(s, scene.trial)
      const rest = trialRemaining(s, t).concerns
      return (
        <>
          <h1>{names(t.cats)}が帰ってきた</h1>
          {rest.map((c) => <p key={c.topic}>「{c.report}」</p>)}
          <p>話し合って、一度こちらへ戻ることになった。{CATS[t.cats[0]].name}は寝床の匂いをかいで、ごはんを食べた。</p>
          <p>{APPLICANTS[t.applicant].returning}</p>
          <div className="box">
            <p>{REPORT.homeAgain}</p>
            <ul>{rest.map((c) => <li key={c.topic}>{clueText(t.applicant, t.cats[0], c.topic)}</li>)}</ul>
          </div>
          {next()}
        </>
      )
    }

    case 'deadline': return (
      <>
        <h1>{APPLICANTS[scene.applicant].name}への返事</h1>
        <p>待ってもらえるのは、今日まで。</p>
        <button className="primary" onClick={() => act({ type: 'reply', applicant: scene.applicant })}>返事をする</button>
        <button onClick={() => act({ type: 'lapse' })}>返事をしないまま過ごす</button>
      </>
    )

    case 'retest': return (
      <>
        <h1>すみの再検査</h1>
        <Lines lines={RETEST.ask} />
        <button onClick={() => act({ type: 'retest', yes: true })}>再検査を受ける<small>薬と合わせて{-MONEY.retest}万円</small></button>
        <button onClick={() => act({ type: 'retest', yes: false })}>今は見合わせる<small>後から、家ですみに触れて受けることもできる</small></button>
      </>
    )

    case 'surgery': {
      const p = s.places.kohaku
      return <><h1>こはくの手術</h1><p>{SURGERY[p === 'home' || p === 'self' ? p : 'away']}</p><p className="note">手術：{MONEY.surgery}万円</p>{next()}</>
    }

    case 'rescue': {
      const room = hasRoom(s.places)
      const choices = rescueChoices(s)
      return (
        <>
          <h1>保護依頼の電話</h1>
          <Lines lines={RESCUE.call} />
          <p>{room ? RESCUE.room : RESCUE.full}</p>
          {choices.map((c) => <button key={c} onClick={() => act({ type: 'rescue', choice: c })}>{RESCUE.labels[c]}{c === 'accept' && <small>支度に{-MONEY.rescue}万円</small>}{(c === 'noda' || c === 'kataoka') && <small>返事を待ってもらっている。先に受診、{-MONEY.rescue}万円</small>}</button>)}
          {(['noda', 'kataoka'] as const).filter((a) => choices.includes(a) && s.interviews[a].asked.length > 0).map((a) => (
            <details key={a}><summary>{APPLICANTS[a].name}に聞いた話</summary><dl className="talk">{s.interviews[a].asked.map((t) => <div key={t}><dt>{TOPICS[t].question}</dt><dd>「{APPLICANTS[a].answers[t]}」</dd></div>)}</dl></details>
          ))}
        </>
      )
    }

    case 'tabby': return (
      <>
        <h1>{s.rescue === 'noda' || s.rescue === 'kataoka' ? `${APPLICANTS[s.rescue].name}からの知らせ` : 'キジトラのその後'}</h1>
        <p>{TABBY[s.rescue!].news}</p>
        {TABBY[s.rescue!].replies.map((r, i) => <button key={i} onClick={() => act({ type: 'tabby', index: i })}>{r.label}</button>)}
      </>
    )

    case 'preview': {
      const lines = [...CAT_IDS.filter((c) => s.places[c] === 'home').map((c) => PREVIEW.cat[c]), ...(s.rescue === 'accept' ? [PREVIEW.kiji] : [])]
      return <><h1>猫に会う日</h1><Lines lines={[PREVIEW.open, ...(lines.length ? lines.slice(0, 2) : [PREVIEW.none]), PREVIEW.close]} />{next()}</>
    }

    case 'payment': {
      const keep = keepCost(s.places)
      const after = money(s) + MONEY.living + keep
      return (
        <>
          <h1>月末の支払い</h1>
          <dl className="ledger">
            <dt>今の貯金</dt><dd>{money(s)}万円</dd>
            <dt>生活費と家賃</dt><dd>{MONEY.living}万円</dd>
            {keep !== 0 && <><dt>家と預かり先の猫</dt><dd>{keep}万円</dd></>}
            <dt>支払いの後</dt><dd><strong>{after}万円</strong></dd>
          </dl>
          <p>{canOpen(after) ? `施設づくりに必要な${MONEY.goal}万円が、手元に残る。` : `施設づくりに必要な${MONEY.goal}万円には、少し足りない。施設づくりは次の季節に延ばして、町の猫の基金を待つことにした。`}</p>
          <h2>施設の、最初のお金</h2>
          <dl className="ledger">
            <dt>残った貯金</dt><dd>{after}万円</dd>
            <dt>猫の医療費に、町の猫の基金から</dt><dd>＋{refundOf(s)}万円</dd>
            <dt>施設をつくるお金</dt><dd>−{MONEY.goal}万円</dd>
            {fundShort(s, after) && <><dt>町の人の、持ち寄り</dt><dd>＋{COINS.start / 10 - (after + refundOf(s) - MONEY.goal)}万円</dd></>}
            <dt>手元に残る</dt><dd><strong>{fundOf(s, after) / 10}万円</strong></dd>
          </dl>
          {s.trials.some((t) => t.status === 'active') && <p className="note">トライアル中の猫が家族になると、譲渡費用が、後から加わる。</p>}
          {next()}
        </>
      )
    }

    case 'self': {
      const n = scene.answers.length
      const q = SELF_QUESTIONS[n]
      return (
        <>
          <h1>{CATS[scene.cat].name}を引き取る</h1>
          <p>{n === 0 ? SELF_START : SELF_QUESTIONS[n - 1].answers[scene.answers[n - 1]].reply}</p>
          <p>「{q.question}」</p>
          {q.answers.map((a, i) => <button key={i} onClick={() => act({ type: 'selfAnswer', index: i })}>{a.text}</button>)}
          {n === 0 && <button className="link" onClick={() => act({ type: 'back' })}>やめておく</button>}
        </>
      )
    }

    case 'letters': {
      const all = letterTargets(s)
      const l = letterFor(s, all[scene.index])
      return (
        <>
          <h1>{CATS[l.cat].name}のお便り</h1>
          <p className="note">{APPLICANTS[l.trial.applicant].name}から（{scene.index + 1}/{all.length}通）</p>
          <blockquote>{l.body}</blockquote>
          {l.nest && <blockquote>{l.nest}</blockquote>}
          <p>振り返り：{l.reflection}</p>
          {next()}
        </>
      )
    }

    case 'ending': return <><h1>{s.opened ? '小さな保護施設' : '次の季節へ'}</h1><Lines lines={endingLines(s)} />{next('第2章へ')}</>
    case 'later': return <LaterView s={s} scene={scene} act={act} />
    case 'album': return <Album s={s} act={act} restart={restart} />
    default: throw new Error('知らない場面')
  }
}

function CatView({ s, scene, act }: { s: GameState; scene: CatScene; act: (a: Action) => void }) {
  const cat = CATS[scene.cat]
  const left = LIMITS.careTurns - scene.turns.length
  const result = scene.showing === 'result'
  const last = scene.turns.at(-1)
  const at = currentMoment(s, scene)
  const moment = at === null ? null : MOMENTS[scene.cat][at]
  const acted = last && last.moment !== null ? MOMENTS[scene.cat][last.moment] : null
  const place = `${scene.turns.length}${scene.showing}`
  useEffect(toTop, [place])
  const finished = left === 0 || (at === null && acted !== null)

  return (
    <>
      <h1>{scene.night ? `夜、${cat.name}と過ごす` : `${cat.name}と過ごす`}</h1>
      <div aria-live="polite">
        {!result ? <p>{moment?.cue ?? `${cat.name}の癖は、もうよく知っている。今日は、ただ一緒にいる。`}</p> : (
          <>
            <p><small className="tag">{CARE_LABELS[last!.act]}</small></p>
            <p>{acted ? acted.lines[last!.act] : cat.again[last!.act]}</p>
            {last!.hit && <p className="found"><small>手がかり帳に書いた</small><strong>{cardText(s, scene.cat, last!.act)}</strong></p>}
          </>
        )}
      </div>
      {result ? <button className="primary" onClick={() => act({ type: 'next' })}>{finished ? '続ける' : 'もう少し一緒にいる'}</button> : (
        <>
          <p className="note">どうする？（あと{left}回）</p>
          <div className="acts">{(Object.keys(CARE_LABELS) as CareAct[]).map((a) => <button key={a} onClick={() => act({ type: 'care', act: a })}><Icon name={CARE_ICONS[a]} />{CARE_LABELS[a]}</button>)}</div>
          {at === null && <button className="link" onClick={() => act({ type: 'next' })}>そっと部屋を出る</button>}
        </>
      )}
    </>
  )
}

function ReportView({ s, scene, act }: { s: GameState; scene: ReportScene; act: (a: Action) => void }) {
  const { trial, concern, addable, canVisit, advice } = reportView(s, scene)
  const cat = CATS[trial.cats[0]]
  const settled = scene.n === 2 ? cat.day7 : cat.day3
  const labels = { vet: '受診を勧める', watch: 'このまま見守る', condition: addable && fixOf(trial.applicant, trial.cats[0], addable.topic) ? '夜に訪ねて、置き直す' : '夜に訪ねて、条件を足す', pickup: '迎えに行く' }
  const known = scene.n === 2 && concern !== null && trial.revealed.includes(concern.topic)
  return (
    <>
      <h1>{APPLICANTS[trial.applicant].name}からの知らせ</h1>
      <p className="note">{names(trial.cats)}{trial.status === 'foster' ? 'の預かり' : 'のトライアル'}、{scene.n === 1 ? 3 : 7}日後</p>
      {scene.stage === 'afterVet' ? (
        <p>{trial.cats[0] === 'sumi' && s.ledger.some((l) => l.day === s.day && l.amount === MONEY.retest) ? REPORT.vetSumi : REPORT.vetFine}</p>
      ) : (
        <>
          <p>「{settled}{scene.notEating ? REPORT.notEatingSafe : cat.safe}」</p>
          {trial.cats.length > 1 && <p>「{REPORT.pairDay3}」</p>}
          {concern && !known && <p>「{concern.report}」</p>}
          {known && <p>「前にお話しした{concern.label}のことは、まだ試しているところです。」</p>}
          {scene.notEating && <><p>「{REPORT.notEating}」</p><p>{REPORT.notEatingNote}</p></>}
          {scene.n === 1 && !scene.notEating && !concern && <p>{REPORT.hidingNote}</p>}
        </>
      )}
      {scene.n === 1 && addable && !canVisit && <p className="note">訪ねて整えたいけれど、使える夜の時間がもう残っていない。</p>}
      {scene.n === 2 ? <button className="primary" onClick={() => act({ type: 'next' })}>続ける</button> : advice.map((k) => (
        <button key={k} className={scene.notEating && k === 'vet' ? 'primary' : ''} onClick={() => act({ type: 'advice', kind: k })}>
          {labels[k]}{k === 'condition' && <small>{!fixOf(trial.applicant, trial.cats[0], addable!.topic) && addable!.condition}（夜の時間を1回使う。あと{s.nightsLeft}回）</small>}
        </button>
      ))}
    </>
  )
}

function Album({ s, act, restart }: { s: GameState; act: (a: Action) => void; restart: () => void }) {
  const [sure, setSure] = useState(false)
  const cats = letterTargets(s)
  const back = s.trials.filter((t) => t.status === 'returned')
  return (
    <>
      <h1>送り出した記録</h1>
      {cats.length === 0 && <p>{s.later ? '第1章では、三匹とも手元で過ごした。' : '今回は、三匹とも手元で過ごした。合う家を、まだ探している。'}</p>}
      {cats.map((c) => {
        const t = placedTrial(s, c)!
        return (
          <section key={c} className="box">
            <div className="cathead"><CatPortrait cat={c} mood="relaxed" /><h2>{CATS[c].name}</h2></div>
            <p>{t.startDay}日目、{APPLICANTS[t.applicant].name}の家へ{t.status === 'foster' && '（預かり）'}</p>
            <p>持たせた品：{ITEMS[t.item].name}</p>
            {t.conditions.length > 0 && <p>整えたこと：{t.conditions.map((x) => conditionName(t, x)).join('、')}</p>}
            {foundConcerns(s, t.applicant, t.cats[0]).map((x) => <p key={x.topic}>気づいたこと：{x.insight}</p>)}
            <p>{letterFor(s, c).reflection}</p>
          </section>
        )
      })}
      {back.length > 0 && (
        <section>
          <h2>増えた手がかり</h2>
          <ul>{s.clues.filter((c) => c.kind === 'home').map((c) => c.kind === 'home' && <li key={c.applicant + c.cat + c.topic}>{clueText(c.applicant, c.cat, c.topic)}</li>)}</ul>
        </section>
      )}
      {s.later && <><h2>保護施設で出会った家族</h2><Families s={s.later.shelter} /></>}
      {s.later && <section className="box"><h2>{REAL.title}</h2>{REAL.lines.map((t) => <p key={t}>{t}</p>)}</section>}
      {!s.later && <button className="primary" onClick={() => act({ type: 'next' })}>第2章へ</button>}
      {s.later && canGoOn(s.later.shelter) && <button className="primary" onClick={() => act({ type: 'next' })}>施設を続ける<small>次は、{SEASONS[kindOf(s.later.shelter.season + 1)]}。建物も、スタッフも、記録も続く</small></button>}
      {sure ? <div className="card"><p>この記録は、消える。最初から、もう一度遊ぶ？</p><div className="two"><button onClick={restart}>消して、始める</button><button onClick={() => setSure(false)}>やめておく</button></div></div>
        : <button onClick={() => setSure(true)}>もう一度遊ぶ<small>この記録は、消える</small></button>}
    </>
  )
}
