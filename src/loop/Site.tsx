import { useEffect, useRef, useState } from 'react'
import { Icon } from '../ui/Icon.tsx'
import { BRANCH } from './civic.ts'
import { HANDY, AID, BACKERS, KEEP, LATE, LEND, SHARES, WARE, WARE_IDS } from './funds.ts'
import { COINS, LOAN, PREP, SEASONS, SHOP, TEXT, yen, type Goods } from './data.ts'
import { MINE_NOTE } from './staff.ts'
import { vetAhead, handy, mayGrow, canLend, duesOf, giftFor, nearMax, lentNow, readyCoins, unvetted, keepOf, lendOpen, needNext, aidCost, backers, canAid, canMake, fee, hasCafe, madeNow, treatOf, mySkill, backNow, buildPrice, canBuild, canBuy, effectOf, foodOf, giftOf, kindOf, nextPrep, onSale, priceOf, rentOf, shortOf, siteLevel, sites, thanksOf, topOf, canPlan, madeOf, planPrice, type Action, type Book, type Flow, type Loop, type Skill } from './engine.ts'
import { BUILD, BUILD_IDS, type Build } from './staff.ts'
import { PLAN, PLAN_COST, PLAN_DAYS, PLAN_FROM, PLAN_IDS, PLAN_SEEN, type Plan } from './plans.ts'

/** 段階。● は済んだ分、○ はこれから */
export const Steps = ({ n, of }: { n: number; of: number }) => <span className="steps" aria-label={`${of}段階のうち、${n}`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>
/** 進み具合の帯 */
export const Gauge = ({ now, of }: { now: number; of: number }) => <span className="gauge" aria-hidden="true"><i style={{ width: `${Math.min(100, (now / of) * 100)}%` }} /></span>
/** 腕前。レベルと、はかどりと、次のレベルまで */
export const SkillBar = ({ k }: { k: Skill }) => <span className="skillbar"><b>Lv{k.lv}</b><Gauge now={k.next === null ? 1 : k.xp - k.from} of={k.next === null ? 1 : k.next - k.from} /><em>はかどり {k.pace}%</em></span>

/** 場面の終わりに、自分が覚えたこと */
export const Gain = ({ s }: { s: Loop }) => s.gain ? <div className="card gain"><small>{MINE_NOTE[s.gain.m][0]}の経験　＋{s.gain.n}{s.gain.up && <strong>　Lv{mySkill(s, s.gain.m).lv}になった</strong>}</small><SkillBar k={mySkill(s, s.gain.m)} /></div> : null

const FLOW: Record<Flow, string> = { gift: '寄付', box: '町の募金', cafe: 'カフェと駅前', thanks: '家族になった家からの寄付', adopt: '譲渡費用', ware: 'グッズの売り上げ', make: 'グッズを作るお金', grant: '助成金', aid: '隣の町の治療', help: '町の人の、持ち寄り', loan: '借りた分と、待ってもらった分', lent: '隣の町の猫を預かったお礼', food: 'ごはんと砂', rent: '家賃と光熱', keep: '建物の維持', bank: '信用金庫の融資', dues: '融資の返済', vet: '医療費', wage: 'お給料', made: '設備と建物', prep: '季節の支度', back: '返したお金', other: '町のことや、毛布' }
const signed = (n: number) => (n > 0 ? `＋${yen(n)}` : `−${yen(-n)}`)
/** お金の出入り。入った分を先に出す */
export function Ledger({ book }: { book: Book }) {
  const rows = (Object.keys(FLOW) as Flow[]).filter((k) => book[k]).sort((a, b) => Number(book[b]! > 0) - Number(book[a]! > 0)), sum = rows.reduce((n, k) => n + book[k]!, 0)
  return rows.length ? <dl className="purse">{rows.map((k) => [<dt key={k}>{FLOW[k]}</dt>, <dd key={`${k}n`} className={book[k]! > 0 ? 'plus' : ''}>{signed(book[k]!)}</dd>])}<dt className="total">差し引き</dt><dd className="total">{sum ? signed(sum) : yen(0)}</dd></dl> : null
}
/** 次の季節の支度。足りるかどうかが、いつでも分かる */
export function Prep({ s }: { s: Loop }) {
  const cost = needNext(s), dues = duesOf(s), kind = kindOf(s.season + 1), left = cost - readyCoins(s), cats = unvetted(s)
  return cost ? <div className="card prep"><span className="tagline"><strong>{PREP.name[kind]}{dues > 0 && 'と、融資の返済'}</strong><small>{yen(cost)}</small></span><Gauge now={readyCoins(s)} of={cost} /><small>{PREP.note[kind]}。{dues > 0 && `支度が${yen(nextPrep(s))}、返済が${yen(dues)}。`}{left > 0 ? `${SEASONS[kind]}になるまでに、あと${yen(left)}。足りない分は、町の人から借りる。` : `もう、用意できている。その分を残すと、${yen(-left)}ある。`}{s.phase !== 'end' && cats > 0 && `検査がまだの猫が、${cats}匹。一匹に、${yen(fee(s))}から。`}</small></div> : null
}
const Row = ({ name, n, of, price, short, text, can, busy, why, was, warn, onClick }: { /** 頼めるけれど、この先が苦しくなる訳 */ warn?: string; /** 町の人が手伝ってくれる前の値段 */ was?: number; /** 工事中 */ busy?: boolean; /** お金があっても、今は頼めない訳 */ why?: string; name: string; n: number; of: number; price: number | null; /** 足りないお金 */ short: number; text: string; can: boolean; onClick: () => void }) => (
  <button className={`card row up-row${price === null ? ' full' : ''}`} disabled={!can} onClick={onClick}><span className="person"><span className="tagline"><strong>{name}<Steps n={n} of={of} /></strong><small>{busy ? '工事中' : price === null ? '済み' : <>{was !== undefined && <s>{yen(was)}</s>}{`${yen(price)}${short > 0 ? `　あと${yen(short)}` : ''}`}</>}</small></span><small>{text}</small>{!can && !busy && price !== null && why && <small className="why">{why}</small>}{can && warn && <small className="why">{warn}</small>}</span></button>
)
/** お金の集め方と、隣の町の手伝い */
function Funds({ s, lack, why, act }: { s: Loop; why?: string; lack: (price: number | null) => number; act: (a: Action, text: string) => void }) {
  if (!hasCafe(s)) return null
  const { was, all, suit } = s.folk
  return (
    <>
      <h2 className="ask">カフェのグッズ</h2>
      {s.ware ? <div className="card"><span className="tagline"><strong>{WARE[s.ware.k].name}</strong><small>残り{s.ware.left}</small></span><Gauge now={s.ware.left} of={WARE[s.ware.k].stock} /><small className="aside">一つ{yen(WARE[s.ware.k].price)}。{WARE[s.ware.k].note}。売り切れると、次を作れる</small></div>
        : <><p className="note">作れるのは、一種類ずつ。値段には、寄付の分も入っている。{was ? `前の季節に来たのは、${was[0]}組。そのうち、暮らしの合う猫に会えたのは、${was[1]}組。` : `この季節に来たのは、${all}組。そのうち、暮らしの合う猫に会えたのは、${suit}組。`}</p>
          {WARE_IDS.filter((w) => madeNow(s, w)).map((w) => { const { name, note, cost, stock, price } = WARE[w]; return <Row key={w} name={name} n={0} of={0} price={cost} short={lack(cost)} can={canMake(s, w)} text={`${note}。${stock}個できて、一つ${yen(price)}。全部売れると、${yen(stock * price)}になる`} onClick={() => act({ type: 'ware', what: w }, `${name}を、${stock}個作った。`)} /> })}</>}
      {s.season >= AID.from && <><h2 className="ask">ほかの団体と</h2><Row name={AID.name} n={0} of={0} price={aidCost(s)} short={s.aid.includes(s.season) ? 0 : lack(aidCost(s))} can={canAid(s)} why={s.debt ? why : undefined} text={s.aid.includes(s.season) ? `この季節は、もう送った。${AID.done[(s.aid.length - 1) % AID.done.length]}` : `${AID.note}。一つの季節に一度。一年のあいだ、支え手が${BACKERS.aid}人増える`} onClick={() => act({ type: 'aid' }, AID.done[s.aid.length % AID.done.length])} /></>}
    </>
  )
}
/** 融資。大きくするために、自分から頼むお金 */
function Lend({ s, act }: { s: Loop; act: (a: Action, text: string) => void }) {
  if (s.season < LEND.from || (!s.bank && !lendOpen(s))) return null
  const kinds = <ul className="kinds"><li><strong>信用金庫の融資</strong>自分から頼む。大きくするために使う。返している間も、設備と建物を増やせる。</li><li><strong>町の人から借りる</strong>季節の支度と返済が、足りない時だけ。お礼に、一割を足して返す。返し終わるまで、増やせるのは、季節に一つ。</li><li><strong>支払いを待ってもらう</strong>医療費（{yen(LATE.max)}まで）と、家賃や建物の維持が、足りない時だけ。返し終わるまで、増やせるのは、季節に一つ。</li></ul>
  if (s.bank) return <div className="card"><span className="tagline"><strong>融資は、{s.bank.coins ? `あと${s.bank.day - s.day}日で、${yen(s.bank.coins)}が届く` : `あと${s.bank.left}回で、返し終わる`}</strong><Steps n={LEND.times - s.bank.left} of={LEND.times} /></span><small className="aside">季節が変わるたびに、{yen(s.bank.per)}を返す。返している間も、設備と建物を増やせる</small><details><summary>三つの借り方の、違い</summary>{kinds}</details></div>
  return (
    <details className="card lend"><summary>信用金庫に、融資を頼む</summary>
      <p>施設を大きくするために、先に借りるお金。信用金庫が、施設の続け方と、支え手の数を見て決める。{LEND.days}日後に届き、季節が変わるたびに、{LEND.times}回で返す。利息の分、少し多く返す。</p>
      {s.debt > 0 && <p><strong>町の人と病院への返済が済むと、頼める。</strong></p>}
      {LEND.plans.map(({ coins, per, need }, size) => { const few = need - backers(s); return <button key={coins} className="card row up-row" disabled={!canLend(s, size)} onClick={() => act({ type: 'lend', size }, `${yen(coins)}の融資を頼んだ。${LEND.days}日後に届く。`)}><span className="person"><span className="tagline"><strong>{yen(coins)}</strong><small>{few > 0 ? `支え手が、あと${few}人` : `全部で${yen(per * LEND.times)}を返す`}</small></span><small>季節が変わるたびに、{yen(per)}を返す{few > 0 && `。支え手が${need}人いると、頼める`}</small></span></button> })}
      <p>ほかの借り方との、違い</p>{kinds}
    </details>
  )
}
/** 頼むと増える、維持のお金 */
const more = (n: number) => (n ? `。建物の維持が、毎朝${yen(n)}増える` : '')
/** 内訳の帯。多い物から */
function Share({ title, book, of }: { title: string; book: Book; of: (typeof SHARES)['in'] }) {
  const rows = of.map(({ name, of: keys }) => ({ name, n: Math.abs(keys.reduce((a, k) => a + (book[k] ?? 0), 0)) })).filter((x) => x.n).sort((a, b) => b.n - a.n), sum = rows.reduce((a, x) => a + x.n, 0)
  return sum ? <div className="card share"><span className="tagline"><strong>{title}</strong><small>{yen(sum)}</small></span><ul>{rows.map((x) => <li key={x.name}><span>{x.name}</span><Gauge now={x.n} of={sum} /><small>{yen(x.n)}　{Math.round((x.n / sum) * 100)}%</small></li>)}</ul></div> : null
}
/** 大きな計画の一つ。二つ目の段階では、二つの形を並べて、一つを選ぶ */
function Scheme({ s, p, lack, why, act }: { s: Loop; p: Plan; why?: string; lack: (price: number | null) => number; act: (a: Action, text: string) => void }) {
  const [pick, setPick] = useState<0 | 1 | null>(null)
  const { n, way } = s.site.plan[p], { name, note, effect, ways } = PLAN[p], price = planPrice(s, p), now = s.site.now?.what === p, can = canPlan(s, p), form = way === null ? null : ways[way]
  const has = [...(n > 0 ? [effect] : []), ...(n > 1 && form ? [form.effect[n - 2]] : [])].join('。')
  if (n !== 1 || now) return <Row name={form ? `${name}の、${form.name}` : name} n={n} of={PLAN_COST.length} price={price} short={lack(price)} can={can} why={why} busy={now} text={now ? (has ? `今は、${has}` : `${note}。${effect}`) : price === null ? has : form ? `${form.effect[0]} → ${form.effect[1]}` : `${note}。${effect}`} onClick={() => act({ type: 'plan', what: p }, `${form ? form.name : name}の工事を、頼んだ。`)} />
  return (
    <div className="card scheme" role="group" aria-label={`${name}の形を選ぶ`}>
      <span className="tagline"><strong>{name}<Steps n={n} of={PLAN_COST.length} /></strong><small>{yen(price ?? 0)}{lack(price) > 0 && `　あと${yen(lack(price))}`}</small></span>
      <small>今は、{has}。次は、どちらかの形にする。後から、もう一つには変えられない。</small>
      {ways.map((w, i) => <button key={w.name} aria-pressed={pick === i} onClick={() => setPick(i as 0 | 1)}><strong>{w.name}</strong><small>{w.note}。{w.effect[0]}</small></button>)}
      <button className="primary" disabled={pick === null || !can} onClick={() => act({ type: 'plan', what: p, way: pick! }, `${ways[pick!].name}の工事を、頼んだ。`)}>{pick === null ? '形を選ぶ' : `${ways[pick].name}にする`}</button>
    </div>
  )
}
/** 施設をよくする。いつでも見られ、お金があれば、その場で頼める */
export function Facility({ s, act: send, back }: { s: Loop; act: (a: Action) => void; back: () => void }) {
  const [said, setSaid] = useState(''), head = useRef<HTMLHeadingElement>(null), last = useRef(0)
  // 続けて触れても、一つだけ頼む。済んだことは、上に重ねて出す。並びは動かさない
  const act = (a: Action, text: string) => { if (Date.now() - last.current < 600) return; last.current = Date.now(); send(a); setSaid(text); setTurn((n) => n + 1) }
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!turn) return
    // 頼んだ物が並びから消えて、触れていた場所がなくなったら、見出しへ戻す
    if (document.activeElement === document.body) head.current?.focus({ preventScroll: true })
    const t = setTimeout(() => setSaid(''), 5000)
    return () => clearTimeout(t)
  }, [turn])
  const lack = (price: number | null) => (price === null ? 0 : Math.max(0, price - s.coins))
  const owes = s.debt ? '町の人と病院に返し終わると、頼める' : undefined, held = mayGrow(s) ? undefined : owes, wait = (why?: string) => why ?? (s.site.now ? '今の工事が終わると、頼める' : undefined), blocked = wait(held), hand = handy(s)
  // 今いる猫の医療費に足りなくなる時は、頼む前に知らせる
  const ahead = s.season ? vetAhead(s) : 0, now = s.season ? vetAhead(s, true) : 0, warn = (price: number | null) => (price !== null && s.coins - price < now ? `頼むと、今いる猫の医療費に、${yen(now - Math.max(0, s.coins - price))}足りない` : undefined)
  const lv = siteLevel(s), goods = (Object.keys(SHOP) as Goods[]).filter((g) => g !== 'town' && (SHOP[g].season ?? 0) <= s.season), builds = BUILD_IDS.filter((b) => s.season >= BUILD[b].season), food = foodOf(s), gift = giftOf(s)
  const site = s.site.now, days = site ? site.until - s.day : 0, working = site && `${site.what === 'branch' ? '支度中' : '工事中'}の${(PLAN_IDS as string[]).includes(site.what) ? PLAN[site.what as Plan].name : madeOf(s, site.what).name}は、${days === 1 ? '明日の朝' : `あと${days}日で`}、できる。`
  const day = gift - food - rentOf(s) - keepOf(s)
  const later = (Object.keys(SHOP) as Goods[]).some((g) => g !== 'town' && !goods.includes(g))
  const plans = s.season >= PLAN_SEEN && <><h2 className="ask">大きな計画</h2>
      {s.season < PLAN_FROM ? <p className="note">三年目の春から、{PLAN_IDS.map((p) => PLAN[p].name).join('、')}に、取りかかれる。はじめは、一つ{yen(PLAN_COST[0])}。</p> : <>
        <p className="note">{s.site.now ? working : `どれからでも始められる。二つ目の段階で、形を一つ選ぶ。工事は${PLAN_DAYS}日で、建物と合わせて一度に一つ。一段階ごとに、建物の維持が、毎朝${yen(KEEP.plan)}増える。`}</p>
        {PLAN_IDS.map((p) => <Scheme key={p} s={s} p={p} lack={lack} why={wait(owes)} act={act} />)}</>}</>
  const goodsRow = (g: Goods) => { const n = s.goods[g], { name, note, prices } = SHOP[g], price = priceOf(s, g); return <Row key={g} name={name} n={n} of={prices.length} price={price} was={hand ? prices[n] : undefined} short={lack(price)} can={canBuy(s, g)} warn={warn(price)} why={held} text={price === null ? `${note}。今は、${effectOf(s, g, n)}` : `${note}。${effectOf(s, g, n)} → ${effectOf(s, g, n + 1)}${more(g === 'cell' || g === 'hall' ? KEEP[g] : 0)}`} onClick={() => act({ type: 'buy', what: g }, `${name}。${effectOf(s, g, n + 1)}になった。`)} /> }
  const buildRow = (b: Build) => <Row key={b} name={BUILD[b].name} n={s.site.built[b]} of={BUILD[b].prices.length} price={buildPrice(s, b)} was={hand ? BUILD[b].prices[s.site.built[b]] : undefined} short={lack(buildPrice(s, b))} can={canBuild(s, b)} warn={warn(buildPrice(s, b))} why={blocked} text={`${BUILD[b].note}。${buildPrice(s, b) === null ? '' : `${BUILD[b].days}日でできる${more(KEEP[b])}`}`} onClick={() => act({ type: 'build', what: b }, `${BUILD[b].name}を、頼んだ。`)} />
  const full = [...goods.filter((g) => priceOf(s, g) === null).map(goodsRow), ...builds.filter((b) => buildPrice(s, b) === null).map(buildRow)]
  return (
    <>
      <div className="toast" role="status">{said && <p className="learn told" key={turn}>{said}</p>}</div>
      <h1 tabIndex={-1} ref={head}>施設　Lv{lv}<small className="count">いちばん上は、Lv{topOf(s)}</small></h1>
      <p className="sum"><Icon name="coin" />今あるお金<strong>{yen(s.coins)}</strong></p>
      {ahead > 0 && <p className="note">この季節の医療費は、あと、およそ{yen(ahead)}。{now > 0 && `今いる猫の分が、${yen(now)}。`}寄付も入るので、少しずつ残しておけばいい。</p>}
      {s.debt > 0 && <div className="card"><p className="tight">町の人から借りた分と、支払いを待ってもらっている分が、合わせて<strong>{yen(s.debt)}</strong>。毎朝、手元に{yen(LOAN.hold)}を残して、それより多い分を返す。{handy(s) ? '町の人が手伝ってくれる一つは、借りがあっても増やせる。' : 'この季節の手伝いは、済んだ。返し終わると、また増やせる。'}</p><button className="primary" disabled={!backNow(s)} onClick={() => act({ type: 'repay' }, `${yen(backNow(s))}、返した。`)}>{backNow(s) ? `${yen(backNow(s))}、今返す` : '今は、返せるお金がない'}{backNow(s) < s.debt && <small>手元に{yen(LOAN.keep)}は残す</small>}</button></div>}
      {nearMax(s) > 0 && <p className="note">この広さなら、季節の猫のほかに、隣の町の猫を{nearMax(s)}匹まで迎えられる。</p>}
      <Prep s={s} />
      <Lend s={s} act={act} />
      <details className="card"><summary>毎朝の、お金の出入り<small>{day > 0 ? '＋' : day < 0 ? '−' : ''}{yen(Math.abs(day))}</small></summary>
      <dl className="purse"><dt>毎朝の寄付<small>支え手が、{backers(s)}人。{BACKERS.per}人ごとに、{yen(1)}増える</small></dt><dd className="plus">＋{yen(gift)}</dd><dt>ごはんと砂<small>施設にいる猫の数で決まる</small></dt><dd>−{yen(food)}</dd><dt>家賃と光熱{rentOf(s) === 0 && <small>{COINS.wait}日目まで、大家さんが待ってくれる。その後は、毎朝{yen(COINS.rent)}</small>}</dt><dd>{rentOf(s) ? `−${yen(rentOf(s))}` : yen(0)}</dd><dt>建物の維持<small>部屋や建物、計画の段階を増やすほど、増える</small></dt><dd>{keepOf(s) ? `−${yen(keepOf(s))}` : yen(0)}</dd><dt>譲渡費用<small>猫が家族になる時に、一匹分。医療費の一部にあてる</small></dt><dd className="plus">＋{yen(COINS.adopt)}</dd><dt>家族になった家からの寄付<small>三日後に届く。暮らしがよく合うと、多い</small></dt><dd className="plus">＋{yen(thanksOf(s, false))}〜{yen(thanksOf(s, true))}</dd><dt>一匹の医療費<small>検査とワクチンと手術。持病のある猫は、治療が＋{yen(treatOf(s))}</small></dt><dd>−{yen(fee(s))}</dd></dl>
      <p className="note">支え手は、寄付を続けてくれる人。暮らしの合う家へ送り出した時と、町へ出た時に増える。{s.season > 0 && '猫の家族は、一年のあいだ支えてくれる。'}</p>
      <p className="note">ほかに、働いた日のお給料がかかる。</p>
      </details>
      <Funds s={s} lack={lack} why={owes} act={act} />
      {hand && s.phase !== 'end' && <p className="learn hand"><strong>この季節の、町の人の手伝い</strong>設備か建物を一つ、{HANDY.off * 10}割引きで増やせる。{s.debt > 0 ? '借りがあっても、頼める。' : ''}使えるのは、季節に一度。残しても、次の季節へは持ち越せない。</p>}
      {/* 三年目からは、新しく始められる計画を先に出す */}
      {s.season >= PLAN_FROM && plans}
      <h2 className="ask">設備</h2>
      {goods.filter((g) => priceOf(s, g) !== null).map(goodsRow)}
      {later && <p className="note">夏にカフェを開けると、設備の種類が増える。</p>}
      {builds.length > 0 && <><h2 className="ask">建物と場所</h2>
        {s.site.now ? <p className="note">{working}</p> : sites(s).length > 0 && <p className="note">工事は、一度に一つ。町の人も手伝ってくれるので、かかるのは材料のお金だけ。施設は、その間もいつも通り。</p>}
        {builds.filter((b) => buildPrice(s, b) !== null).map(buildRow)}
        {builds.includes('branch') && !s.site.built.branch && <p className="note">{BRANCH.law}</p>}</>}
      {s.season < PLAN_FROM && plans}
      {onSale(s).includes('town') && <><h2 className="ask">町のこと</h2><Row name={SHOP.town.name} n={0} of={0} price={priceOf(s, 'town')} short={lack(priceOf(s, 'town'))} can={canBuy(s, 'town')} text={SHOP.town.note} onClick={() => act({ type: 'buy', what: 'town' }, TEXT.town.bought)} /></>}
      {full.length > 0 && <details><summary>済んだ物を見る（{full.length}）</summary>{full}</details>}
      <div className="foot"><button className="primary" onClick={back}>戻る</button></div>
    </>
  )
}
/** 季節の終わりの、お金と施設のまとめ */
export function Season({ s, days, pay }: { s: Loop; days: number; pay: number }) {
  const short = shortOf(s), lent = lentNow(s), cost = needNext(s), has = readyCoins(s), sum = Object.values(s.book).reduce((a, n) => a + n, 0)
  return (
    <>
      {pay > 0 && <p className="learn"><small>早く、部屋が空いた</small>次の季節までの{days}日、隣の町の猫を短く預かった。お礼に、{yen(pay)}。</p>}
      <h2 className="ask">この季節のお金</h2>
      <Share title="入ったお金の、内訳" book={s.book} of={SHARES.in} />
      <Share title="かかったお金の、内訳" book={s.book} of={SHARES.out} />
      <p className="sum">この季節の、差し引き<strong>{sum ? signed(sum) : yen(0)}</strong></p>
      <details className="card"><summary>すべての出入りを見る</summary><Ledger book={s.book} /></details>
      {cost > 0 && <p className="note">{PREP.name[kindOf(s.season + 1)]}{duesOf(s) > 0 && 'と、融資の返済'}に、{yen(cost)}を使う。{short ? `足りない${yen(cost - has)}と、手元に残す${yen(LOAN.keep)}${lent === short ? 'を、町の人から借りる' : lent ? `のうち、${yen(lent)}を町の人から借り、残りは持ち寄ってもらう` : 'は、町の人が持ち寄ってくれる'}。${s.debt + lent ? '返し終わるまで、増やせるのは、季節に一つ。' : ''}${lent ? `お礼を足して、返すのは${yen(lent + giftFor(lent))}。` : ''}` : `${yen(has - cost)}を、次の季節へ持っていける。`}{SEASONS[kindOf(s.season + 1)]}のはじめに、町の募金が、{yen(COINS.box)}届く。</p>}
    </>
  )
}
