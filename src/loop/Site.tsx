import { Icon } from '../ui/Icon.tsx'
import { BRANCH } from './civic.ts'
import { COINS, FAME, LOAN, PREP, SEASONS, SHOP, type Goods } from './data.ts'
import { MINE_NOTE } from './staff.ts'
import { mySkill, buildPrice, canBuild, canBuy, foodOf, giftOf, kindOf, nextPrep, onSale, priceOf, shortOf, siteLevel, sites, topLevel, type Action, type Book, type Flow, type Loop, type Skill } from './engine.ts'
import { BUILD, BUILD_IDS } from './staff.ts'

/** 段階。● は済んだ分、○ はこれから */
export const Steps = ({ n, of }: { n: number; of: number }) => <span className="steps" aria-label={`${of}段階のうち、${n}`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>
/** 進み具合の帯 */
export const Gauge = ({ now, of }: { now: number; of: number }) => <span className="gauge" aria-hidden="true"><i style={{ width: `${Math.min(100, (now / of) * 100)}%` }} /></span>
/** 腕前。レベルと、はかどりと、次のレベルまで */
export const SkillBar = ({ k }: { k: Skill }) => <span className="skillbar"><b>Lv{k.lv}</b><Gauge now={k.next === null ? 1 : k.xp - k.from} of={k.next === null ? 1 : k.next - k.from} /><em>はかどり {k.pace}%</em></span>

/** 場面の終わりに、自分が覚えたこと */
export const Gain = ({ s }: { s: Loop }) => s.gain ? <div className="card gain"><small>{MINE_NOTE[s.gain.m][0]}の経験　＋{s.gain.n}{s.gain.up && <strong>　Lv{mySkill(s, s.gain.m).lv}になった</strong>}</small><SkillBar k={mySkill(s, s.gain.m)} /></div> : null

const FLOW: Record<Flow, string> = { gift: '寄付', cafe: 'カフェと駅前', thanks: '家族が決まった家から', lent: '隣の町の猫を預かったお礼', food: 'ごはんと砂', rent: '家賃と光熱', vet: '検査', wage: 'お給料', made: '設備と建物', prep: '季節の支度', back: '返したお金', other: '町のことや、毛布' }
const signed = (n: number) => (n > 0 ? `＋${n}枚` : `−${-n}枚`)
/** お金の出入り。入った分を先に出す */
export function Ledger({ book }: { book: Book }) {
  const rows = (Object.keys(FLOW) as Flow[]).filter((k) => book[k]).sort((a, b) => Number(book[b]! > 0) - Number(book[a]! > 0)), sum = rows.reduce((n, k) => n + book[k]!, 0)
  return rows.length ? <dl className="purse">{rows.map((k) => [<dt key={k}>{FLOW[k]}</dt>, <dd key={`${k}n`} className={book[k]! > 0 ? 'plus' : ''}>{signed(book[k]!)}</dd>])}<dt className="total">差し引き</dt><dd className="total">{sum ? signed(sum) : '0枚'}</dd></dl> : null
}
/** 次の季節の支度。足りるかどうかが、いつでも分かる */
export function Prep({ s }: { s: Loop }) {
  const cost = nextPrep(s), kind = kindOf(s.season + 1), left = cost + LOAN.keep - s.coins
  return cost ? <div className="card prep"><span className="tagline"><strong>{PREP.name[kind]}</strong><small>{cost}枚</small></span><Gauge now={s.coins} of={cost + LOAN.keep} /><small>{PREP.note[kind]}。{left > 0 ? `${SEASONS[kind]}になるまでに、あと${left}枚。足りない分は、町の人から借りる。` : 'もう、用意できている。残りは、施設に使える。'}</small></div> : null
}
const Row = ({ name, n, of, price, text, can, onClick }: { name: string; n: number; of: number; price: number | null; text: string; can: boolean; onClick: () => void }) => (
  <button className="card row up-row" disabled={!can} onClick={onClick}><span className="person"><span className="tagline"><strong>{name}<Steps n={n} of={of} /></strong><small>{price === null ? '済み' : `${price}枚`}</small></span><small>{text}</small></span></button>
)
/** 施設をよくする。いつでも見られ、お金があれば、その場で頼める */
export function Facility({ s, act, back }: { s: Loop; act: (a: Action) => void; back: () => void }) {
  const lv = siteLevel(s), goods = (Object.keys(SHOP) as Goods[]).filter((g) => g !== 'town' && (SHOP[g].season ?? 0) <= s.season).sort((a, b) => (priceOf(s, a) ?? 999) - (priceOf(s, b) ?? 999)), builds = BUILD_IDS.filter((b) => s.season >= BUILD[b].season), food = foodOf(s), gift = giftOf(s)
  const later = (Object.keys(SHOP) as Goods[]).some((g) => g !== 'town' && !goods.includes(g))
  return (
    <>
      <h1>施設　Lv{lv}<small className="count">いちばん上は、Lv{topLevel}</small></h1>
      <p className="sum"><Icon name="coin" />今あるお金<strong>{s.coins}枚</strong></p>
      {s.debt > 0 && <div className="card"><p className="tight">町の人から、<strong>{s.debt}枚</strong>借りている。毎朝{LOAN.back}枚ずつ返す。返し終わるまで、設備と建物は増やせない。</p><button className="primary" disabled={!s.coins} onClick={() => act({ type: 'repay' })}>{Math.min(s.debt, s.coins)}枚、今返す</button></div>}
      <Prep s={s} />
      <dl className="purse"><dt>毎朝の寄付<small>施設のLvが{FAME}上がるごとに、一枚増える</small></dt><dd className="plus">＋{gift}枚</dd><dt>ごはんと砂<small>施設にいる猫の数で決まる</small></dt><dd>−{food}枚</dd><dt>家賃と光熱</dt><dd>−{COINS.rent}枚</dd></dl>
      <h2 className="ask">設備</h2>
      {goods.map((g) => { const n = s.goods[g], { name, note, prices, effect } = SHOP[g], price = priceOf(s, g); return <Row key={g} name={name} n={n} of={prices.length} price={price} can={canBuy(s, g)} text={price === null ? `${note}。今は、${effect[n]}` : `${note}。${effect[n]} → ${effect[n + 1]}`} onClick={() => act({ type: 'buy', what: g })} /> })}
      {later && <p className="note">夏にカフェを開けると、設備の種類が増える。</p>}
      {builds.length > 0 && <><h2 className="ask">建物と場所</h2>
        {s.site.now ? <p className="note">{s.site.now.what === 'branch' ? '支度中' : '工事中'}の{BUILD[s.site.now.what].name}は、{s.site.now.until - s.day === 1 ? '明日の朝' : `あと${s.site.now.until - s.day}日で`}、できる。</p> : sites(s).length > 0 && <p className="note">工事は、一度に一つ。施設は、その間もいつも通り。</p>}
        {builds.map((b) => <Row key={b} name={BUILD[b].name} n={s.site.built[b]} of={BUILD[b].prices.length} price={buildPrice(s, b)} can={canBuild(s, b)} text={`${BUILD[b].note}。${buildPrice(s, b) === null ? '' : `${BUILD[b].days}日でできる`}`} onClick={() => act({ type: 'build', what: b })} />)}
        {builds.includes('branch') && !s.site.built.branch && <p className="note">{BRANCH.law}</p>}</>}
      {onSale(s).includes('town') && <><h2 className="ask">町のこと</h2><Row name={SHOP.town.name} n={0} of={0} price={priceOf(s, 'town')} can={canBuy(s, 'town')} text={SHOP.town.note} onClick={() => act({ type: 'buy', what: 'town' })} /></>}
      <button className="link" onClick={back}>戻る</button>
    </>
  )
}
/** 季節の終わりの、お金と施設のまとめ */
export function Season({ s, days, pay }: { s: Loop; days: number; pay: number }) {
  const short = shortOf(s), cost = nextPrep(s)
  return (
    <>
      {pay > 0 && <p className="learn"><small>早く、部屋が空いた</small>次の季節までの{days}日、隣の町の猫を短く預かった。お礼に、{pay}枚。</p>}
      <h2 className="ask">この季節のお金</h2>
      <Ledger book={s.book} />
      {cost > 0 && <p className="note">{PREP.name[kindOf(s.season + 1)]}に、{cost}枚を使う。{short ? `足りない${short}枚は、町の人から借りる。返し終わるまで、設備と建物は増やせない。` : `${s.coins - cost}枚を、次の季節へ持っていける。`}</p>}
    </>
  )
}
