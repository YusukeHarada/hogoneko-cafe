import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { HANDY, GRANT, LATE } from './funds.ts'
import { farHomes, NEAR_TEXT } from './near.ts'
import { PLAN, PLAN_FROM, PLAN_IDS } from './plans.ts'
import { preloadArt } from '../ui/Art.tsx'
import { lookOf } from '../ui/CatArt.tsx'
import { Icon, type IconName } from '../ui/Icon.tsx'
import type { Free } from '../ui/World.tsx'
import { AimCard, AimEnd, AimNews, AimPick, Flags } from './Aims.tsx'
import { CAME, CATS, COINS, FAMILIES, FINALE, LAST, LAST_DAY, LAST_SAY, LOAN, OUT, PREP, SEASONS, STAGE_SHORT, TEXT, TURNS, WAY_IDS, WAYS, type Way, yen, type Cat, type FamilyId } from './data.ts'
import { handy, treatOf, uneasy, duesOf, readyCoins, farReady, guestsOf, nearDone, nearMax, nearNext, fee, needNext, ahead, answerOf, askedOf, feels, unsettled, billOf, grantOf, sick, asksLeft, away, byPhoto, cafeCats, canBuild, canBuy, canPlan, madeOf, castOf, catsAt, firstDay, hiring, nightOf, canAim, finished, fromBefore, formalOf, handed, hasCafe, headline, introCats, isFair, kindOf, known, lentDays, lentPay, lively, mateOf, mySkill, namesOf, newFaces, onDuty, dutyOf, partner, civicCost, civics, onSale, onTrial, pairOf, postCats, readyCats, rounds, replyOf, siteLevel, sites, skillOf, spare, stayCats, tired, toFair, vetCats, vetCost, waiting, type Action, type Loop } from './engine.ts'
import { Facility, Gain, Ledger, Season } from './Site.tsx'
import { JOB, MINE, MINE_NOTE, SAID, STAFF, type Job } from './staff.ts'
import { ASKS } from './visit.ts'
import { COOL, DOES, FEELS, GO_HOME, HINT, likeOf, LOVE, mannerOf, NOT_YET, reactOf, taste, TEACH } from './heart.ts'
import { TOPICS, type Need } from './more.ts'
import { ACT_IDS, BRANCH, CIVIC, ROUNDS, rowOf, STAYS } from './civic.ts'
import { Start, Team } from './Team.tsx'
import { dated, Dated, Face, Who, nameOf, Records } from './Records.tsx'
import { useAnswer, useSettle } from '../ui/touch.ts'
import { fluffs, LoopWorld, type Spot } from './LoopWorld.tsx'

/** 文を読む間。長い文ほど、ゆっくり */
const readFor = (text: string): number => 1000 + text.length * 55
type Menu = 'stay' | 'letters' | 'calls' | 'cafe' | 'team' | 'out' | 'branch' | 'homes' | 'site' | 'me' | 'near' | 'aim' | 'far' | null
/** 同じ家へ行く、きょうだい */

/** 施設の絵を、先に読んでおく */
export const preloadShelter = (s: Loop) => preloadArt(new RegExp(`^(loop-|town-|p-(staff|friend|${Object.keys(STAFF).join('|')})$|(${[...castOf(s), ...guestsOf(s), ...(nearNext(s) ? [nearNext(s)!] : []), ...(s.over ? [s.over.cat] : [])].map(lookOf).join('|')})-|(${Object.values(FAMILIES).filter((f) => (f.season ?? 0) <= s.season && (s.season <= FINALE || (f.season ?? 0) > s.season - 4)).flatMap((f) => f.looks).join('|')})$)`))

interface Props {
  /** 施設の様子。本編の記録の一部 */
  s: Loop
  act: (a: Action) => void
  /** 季節が終わって、本編の続きへ */
  leave: () => void
  openBook: () => void
  toTitle: () => void
  failed: boolean
}
/** 第2章と第3章の、施設の一日。様子は本編が持ち、ここは見せ方だけを受け持つ */
export function LoopApp({ s, act: send, leave, openBook, toTitle, failed }: Props) {
  const [menu, setMenu] = useState<Menu>(null)
  /** 様子を見ている猫 */
  const [cat, setCat] = useState<Cat | null>(null)
  /** カフェの出来事の番号。最後まで見ると、掃除になる */
  const [index, setIndex] = useState(0)
  const [fast, setFast] = useState(false)
  const [swept, setSwept] = useState<ReadonlySet<number>>(new Set())
  const [dialog, setDialog] = useState<'book' | 'help' | null>(null)
  const [free, setFree] = useState<Free | null>(null)
  const [ready, setReady] = useState(false)
  const panel = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const el = panel.current!
    const measure = () => { const r = el.getBoundingClientRect(), side = innerWidth >= 900; setFree({ left: 0, top: 58, right: side ? r.left : innerWidth, bottom: side ? innerHeight - 12 : Math.max(r.top, 230) }) }
    measure()
    const o = new ResizeObserver(measure)
    o.observe(el); addEventListener('resize', measure)
    return () => { o.disconnect(); removeEventListener('resize', measure) }
  }, [])
  useEffect(() => { const t = setTimeout(() => setReady(true), 80); const u = setTimeout(() => preloadShelter(s), 900); return () => { clearTimeout(t); clearTimeout(u) } }, [s.season])

  const act = (a: Action) => { send(a); setMenu(null); setCat(null) }
  const cafe = s.scene?.k === 'cafe' ? s.scene : null
  // 過ごし方を選ぶまでは、その先へ進まない
  const asking = !!cafe?.ask && !cafe.ask.way && index >= cafe.ask.at, playing = !!cafe && !asking && index < cafe.steps.length, sweeping = !!cafe && !asking && !playing
  const total = useMemo(() => (sweeping ? fluffs(s).length : 0), [sweeping, s])
  const close = () => { act({ type: 'close' }); setIndex(0); setSwept(new Set()); setFast(false) }
  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => setIndex(index + 1), readFor(cafe.steps[index].text) * (fast ? .3 : 1))
    return () => clearTimeout(t)
  }, [playing, index, fast])
  const onSpot = (x: Spot) => { if (x.k === 'cat') { setMenu(null); setCat(x.cat) } else { setCat(null); setMenu(x.k) } }

  const page = hiring(s) ? 'start' : s.scene ? `${s.scene.k}${s.scene.k === 'fair' ? s.scene.said.length : ''}` : `${s.phase}${s.used}${menu}${cat}`
  const first = useRef(true)
  // 画面が変わると、押したボタンは消える。読み上げと、キーボードの続きを、新しい画面から始める
  useEffect(() => { panel.current?.querySelector('.sheet-body')?.scrollTo(0, 0); if (first.current) first.current = false; else if (!document.querySelector('dialog[open]')) panel.current?.focus({ preventScroll: true }) }, [page])
  const asked = s.scene?.k === 'meet' ? askedOf(s.scene).length : 0
  useAnswer(asked)
  const calm = useSettle(`${page}${s.day}${asked}${formalOf(s) ?? ''}${sweeping}`)
  return (
    <div className="game loop">
      {free && <LoopWorld s={s} free={free} ready={ready} room={menu === 'branch' && !s.scene && s.phase === 'day'} focus={cat} onSpot={s.phase === 'day' && !s.scene && menu !== 'branch' && !hiring(s) ? onSpot : null} step={playing ? cafe.steps[index] : null} beat={index} sweeping={sweeping} swept={swept} setSwept={setSwept} />}
      <header className="hud">
        <div className="chip"><Dated s={s} /></div>
        <button className="chip" aria-label={`お金、${yen(s.coins)}${s.debt ? `。あとで返すお金が、${yen(s.debt)}` : ''}。施設を見る`} disabled={s.phase !== 'day' || !!s.scene || !s.team.picked} onClick={() => { setCat(null); setMenu('site') }}>{!s.debt && <Icon name="coin" />}<div>{s.debt ? <><strong>{yen(s.coins)}</strong><small>返済 {yen(s.debt)}</small></> : <><small>施設 ›</small><strong>{yen(s.coins)}</strong></>}</div></button>
        <div className="chip"><div><small>個室</small><strong>空き{Math.max(0, spare(s).cell)}</strong></div></div>
        <button className="chip" onClick={() => setDialog('book')}><strong>記録</strong></button>
        <button className="chip" aria-label="遊び方" onClick={() => setDialog('help')}><strong>？</strong></button>
      </header>
      <div key={s.day} className="dayturn" aria-hidden="true"><span>{dated(s)}</span></div>
      <main className="panel" ref={panel} tabIndex={-1} onClickCapture={calm}>
        <div className="sheet"><div className="sheet-body">
          {failed && <p className="warn">この環境では記録を残せません。閉じると最初からになります。</p>}
          {cafe ? (asking ? <Host s={s} act={send} /> : playing ? <Playing step={cafe.steps[index]} fast={fast} setFast={setFast} next={() => setIndex(index + 1)} skip={() => setIndex(cafe.ask && !cafe.ask.way ? cafe.ask.at : cafe.steps.length)} /> : <Sweep s={s} done={swept.size >= total} all={() => setSwept(new Set(Array.from({ length: total }, (_, i) => i)))} close={close} />)
            : s.scene ? <SceneView key={page} s={s} act={act} close={close} />
              : s.phase === 'evening' ? <Evening s={s} act={send} />
                : s.phase === 'end' ? <Ending s={s} go={() => act({ type: 'season' })} leave={leave} book={() => setDialog('book')} />
                  : hiring(s) ? <Start s={s} act={act} />
                  : cat && s.cats[cat] ? <About s={s} cat={cat} act={act} back={() => setCat(null)} />
                    : menu === 'team' || menu === 'me' ? <Team key={menu} own={menu === 'me'} s={s} act={send} back={() => setMenu(null)} />
                    : menu === 'out' ? <Outing s={s} act={act} back={() => setMenu(null)} />
                    : menu === 'branch' ? <Room s={s} act={send} back={() => setMenu(null)} team={() => setMenu('team')} />
                    : menu === 'aim' ? <AimPick s={s} act={(a) => { act(a); setMenu(null) }} back={() => setMenu(null)} />
                    : menu === 'site' ? <Facility s={s} act={send} back={() => setMenu(null)} />
                    : menu ? <Pick s={s} menu={menu} act={act} back={() => setMenu(null)} look={setCat} />
                      : <Morning s={s} act={act} setMenu={setMenu} />}
        </div></div>
      </main>
      {dialog && <Pop close={() => setDialog(null)}>{dialog === 'book' ? <><h2 tabIndex={-1}>猫の記録</h2><Flags s={s} /><Records s={s} /><button onClick={() => { setDialog(null); openBook() }}>手がかり帳を読む<small>第1章のことと、決まりのメモ</small></button></> : <Help cafe={hasCafe(s)} toTitle={toTitle} />}</Pop>}
    </div>
  )
}

const Tile = ({ icon, title, note, onClick }: { icon: IconName; title: string; note: string; onClick: () => void }) => <button className="tile" onClick={onClick}><Icon name={icon} /><span><strong>{title}</strong><small>{note}</small></span></button>
/** 朝に、開いたまま見せる知らせの数。大事な順 */
const NEWS_SHOWN = 3
function Morning({ s, act, setMenu }: { s: Loop; act: (a: Action) => void; setMenu: (m: Menu) => void }) {
  const news = [...s.mail].sort((a, b) => b.rank - a.rank)
  const waits = waiting(s), vets = vetCats(s), stays = stayCats(s), cafes = cafeCats(s), left = toFair(s)
  const shyest = stays.filter((c) => s.cats[c]!.stage < 3).length
  const by = (job: Job, own: string) => { const w = handed(s, job); return !w ? own : job !== 'cafe' && s.coins < STAFF[w].wage ? `お給料が、あと${yen(STAFF[w].wage - s.coins)}足りない。今日は、${STAFF[w].name}に頼めない` : `${STAFF[w].name}に任せてある。はかどり${skillOf(s, w, job).pace}%` }
  // 開店の日だけ、いちばん上に出す
  const debut = s.season === 1 && s.day === s.starts[1], cafeTile = !s.opened && cafes.length > 0 && <Tile icon="door" title="カフェを開く" note={by('cafe', s.guests.map(nameOf).join('、'))} onClick={() => setMenu('cafe')} />
  const nothing = !waits.length && !vets.length && !stays.length && !s.letters.length && (s.opened || !cafes.length)
  const team = onDuty(s), first = firstDay(s)
  // 任せてある仕事は、その人の名前を先に出す。自分ですることもできる
  return (
    <>
      {s.day === s.starts[s.season] && s.used === 0 && <p className="lead">{s.season > FINALE ? TEXT.more[kindOf(s.season)][Math.floor((s.season - FINALE - 1) / 4)] : s.season ? TEXT.starts[s.season] : TEXT.first[s.cats.sumi && s.cats.sumi.stage < 3 && !fromBefore(s, 'sumi') ? 'sumi' : catsAt(s, 'hall').length ? 'elder' : 'none']}</p>}
      {s.day === s.starts[s.season] && s.used === 0 && kindOf(s.season) === 0 && s.season > FINALE && s.goods.town >= 6 && <p className="note">{TEXT.town.calls}</p>}
      {s.day === s.starts[PLAN_FROM] && s.used === 0 && <p className="learn"><strong>大きな計画が、始められる。</strong>{PLAN_IDS.map((p) => PLAN[p].name).join('、')}。「施設」で、どれから作るかを選べる。</p>}
      {s.used === 0 && s.site.fresh && <p className="learn"><strong>{madeOf(s, s.site.fresh).name}が、できた。</strong>{madeOf(s, s.site.fresh).done}</p>}
      {s.used === 0 && !!s.today.grant && <p className="learn"><strong>＋{yen(s.today.grant)}　</strong>{GRANT.got}</p>}
      {s.used === 0 && s.civic.news && <p className="learn"><small>町から</small>{s.civic.news}</p>}
      {first && s.used === 0 && catsAt(s, 'hall').length > 0 && <ul className="mail" aria-label="施設にいる猫">{catsAt(s, 'hall').map((c) => <li key={c}><Face cat={c} /><p><strong>{CATS[c].name}　</strong>{CAME[c].came}</p></li>)}</ul>}
      {s.used === 0 && s.mail.length > 0 && <ul className="mail" aria-label="朝の知らせ">{news.slice(0, NEWS_SHOWN).map((m, i) => <li key={i}><Face cat={m.cat} /><p><strong>{m.text.startsWith('相談') ? '' : `${CATS[m.cat].name}　`}</strong>{m.text}</p></li>)}</ul>}
      {s.used === 0 && news.length > NEWS_SHOWN && <details><summary>ほかの知らせ（{news.length - NEWS_SHOWN}）</summary><ul className="mail">{news.slice(NEWS_SHOWN).map((m, i) => <li key={i}><Face cat={m.cat} /><p><strong>{m.text.startsWith('相談') ? '' : `${CATS[m.cat].name}　`}</strong>{m.text}</p></li>)}</ul></details>}
      {s.used === 0 && <AimNews s={s} />}
      {canAim(s) && s.day === s.starts[s.season] && <AimAsk s={s} go={() => setMenu('aim')} />}
      <h1 className="when">{s.used === 0 ? '午前、何をする？' : '午後、何をする？'}</h1>
      <div className="tiles">
        {debut && cafeTile}
        {stays.length > 0 && <Tile icon="hand" title="そばにいる" note={shyest ? `まだ慣れていない猫が、${shyest}匹` : '写真を撮って、紹介する'} onClick={() => setMenu('stay')} />}
        {waits.length > 0 && <Tile icon="phone" title="迎えに行く" note={spare(s).cell > 0 ? by('fetch', `迎えを待つ猫が、${waits.length}匹`) : spare(s).foster > 0 ? '個室は満室。預かりさんに頼める' : '今は、部屋がいっぱい'} onClick={() => setMenu('calls')} />}
        {vets.length > 0 && <Tile icon="umbrella" title="検査をする" note={by('vet', `往診を頼む。${namesOf(vets)}で、${yen(vetCost(s))}${s.coins < vetCost(s) ? s.season >= LATE.from && s.debt < LATE.max ? '。足りない分は、病院が支払いを待ってくれる' : '。足りない分は、町の人が出してくれる' : ''}`)} onClick={() => act({ type: 'vet' })} />}
        {s.letters.length > 0 && <Tile icon="letter" title="面会をする" note={`会いたいという手紙が、${s.letters.length}通${s.letters.some((l, i) => s.letters.some((x, j) => j > i && x.cat === l.cat)) ? '。見比べられる猫がいる' : ''}`} onClick={() => setMenu('letters')} />}
        {isFair(s) && s.fairs < s.day / 7 && readyCats(s).length > 0 && <Tile icon="people" title="譲渡会へ行く" note={`今日だけ。${readyCats(s).filter((c) => !byPhoto(s, c)).length}匹${readyCats(s).some((c) => byPhoto(s, c)) ? `と、写真${readyCats(s).filter((c) => byPhoto(s, c)).length}枚` : 'が行ける'}`} onClick={() => act({ type: 'fair' })} />}
        {!debut && cafeTile}
        {farReady(s).length > 0 && <Tile icon="letter" title={NEAR_TEXT.send} note={`${namesOf(farReady(s))}に、手紙が届いている`} onClick={() => setMenu('far')} />}
        {nearNext(s) && <Tile icon="phone" title={NEAR_TEXT.tile} note={`個室が空いている。この季節は、あと${nearMax(s) - nearDone(s)}匹まで`} onClick={() => setMenu('near')} />}
        {grantOf(s) > 0 && <Tile icon="letter" title={GRANT.name} note={`今申し込むと、${yen(grantOf(s))}。季節に一度だけ`} onClick={() => act({ type: 'grant' })} />}
        {civics(s).length > 0 && <Tile icon="people" title="町へ出る" note={civics(s).map((a) => CIVIC[a].name).join('、')} onClick={() => setMenu('out')} />}
        {onTrial(s).length > 0 && <Tile icon="home" title="家を訪ねる" note={onTrial(s).length > 1 ? `トライアル中の家が、${onTrial(s).length}軒` : `トライアル中の、${namesOf(pairOf(s, onTrial(s)[0]))}${unsettled(s.cats[onTrial(s)[0]]!) ? '。まだ、落ち着かないようだ' : ''}`} onClick={() => (onTrial(s).length > 1 ? setMenu('homes') : act({ type: 'visit', cat: onTrial(s)[0] }))} />}
        {nothing && <Tile icon="home" title="施設の仕事" note="洗濯と見回りをして、夜まで過ごす" onClick={() => act({ type: 'rest', all: true })} />}
      </div>
      {!first && <button className="card row team" onClick={() => setMenu('team')}><strong>今日の人</strong>{team.length ? team.map((w) => <span key={w} className="mate" aria-label={`${STAFF[w].name}は、${JOB[dutyOf(s, w) as Job].name}`}><Who who={w} /><small>{JOB[dutyOf(s, w) as Job].name}</small><small>Lv{skillOf(s, w, dutyOf(s, w) as Job).lv}</small></span>) : <small>{newFaces(s).length ? '来てもらえる人がいる' : '今日は、だれも来ない'}</small>}</button>}
      {canAim(s) && s.day !== s.starts[s.season] && <AimAsk s={s} go={() => setMenu('aim')} />}
      <AimCard s={s} />
      {!first && <div className="tiles grow">
        <Tile icon="home" title={`施設　Lv${siteLevel(s)}`} note={siteNote(s, canGrow(s))} onClick={() => setMenu('site')} />
        <Tile icon="hand" title="自分の腕前" note={MINE.map((m) => `${MINE_NOTE[m][0]}Lv${mySkill(s, m).lv}`).join('　')} onClick={() => setMenu('me')} />
      </div>}
      {s.site.built.branch > 0 && <button className="card row" onClick={() => setMenu('branch')}><Icon name="door" /><span><strong>{BRANCH.name}</strong><small>{catsAt(s, 'branch').length ? `${namesOf(catsAt(s, 'branch'))}がいる` : postCats(s).length ? '今は空いている。行ける猫がいる' : '今は、空いている'}</small></span></button>}
      {!!s.grant?.coins && <p className="soon">助成金は、審査の途中。あと{s.grant.day - s.day}日で、{yen(s.grant.coins)}が届く。</p>}
      {!first && <p className="soon">{isFair(s) ? '今日は、町の集会所で譲渡会がある。' : `譲渡会まで、あと${left}日。`}{catsAt(s, 'trial').length > 0 && `　トライアル中、${namesOf(catsAt(s, 'trial'))}。`}{catsAt(s, 'foster').length > 0 && `　預かりさんの家に、${namesOf(catsAt(s, 'foster'))}。`}{s.over && `　しばらく預かっている、${CATS[s.over.cat].name}。`}</p>}
      {!nothing && s.day > 1 && <button className="link" onClick={() => act({ type: 'rest' })}>仲間と、施設の仕事をして過ごす</button>}
      {!nothing && s.used === 0 && team.length > 0 && <button className="link" onClick={() => act({ type: 'rest', all: true })}>夜まで、みんなに任せる</button>}
    </>
  )
}

const AimAsk = ({ s, go }: { s: Loop; go: () => void }) => <button className="card row" onClick={go}><Icon name="home" /><span><strong>{SEASONS[kindOf(s.season)]}の、目当てを選ぶ</strong><small>三つから一つ。届くと、カフェの壁に旗が増える</small></span></button>
const stageNote = (s: Loop, c: Cat) => (s.cats[c]!.stage < 3 ? STAGE_SHORT[s.cats[c]!.stage] : lively(s, c) ? '元気' : tired(s, c) ? 'お休み' : '慣れた')
const CatButton = ({ s, cat, on = false, note, onClick }: { s: Loop; cat: Cat; on?: boolean; note?: string; onClick: () => void }) => <button className={on ? 'out' : ''} aria-pressed={on} onClick={onClick}><Face cat={cat} /><small>{CATS[cat].name}</small><small className="how">{note ?? stageNote(s, cat)}</small></button>
/** 町への活動を選ぶ。一つの活動は、一つの季節に一回 */
function Outing({ s, act, back }: { s: Loop; act: (a: Action) => void; back: () => void }) {
  const can = civics(s)
  // 出かける先の人を、先に読んでおく
  useEffect(() => preloadArt(new RegExp(`^(${civics(s).flatMap((a) => rowOf(a, rounds(s, a)).map(([look]) => look)).join('|')})$`)), [])
  return (
    <>
      <h1>町へ、何をしに行く？</h1>
      {ACT_IDS.map((a) => {
        const n = rounds(s, a), cost = civicCost(s, a), open = can.includes(a)
        return <button key={a} className="card row" disabled={!open || s.coins < cost} onClick={() => act({ type: 'civic', act: a })}><span className="person"><span className="tagline"><strong>{CIVIC[a].name}</strong><small>{!open ? (n >= ROUNDS ? '町の人が続けている' : 'また、次の季節に') : cost ? yen(cost) : 'お金はかからない'}</small></span><small>{CIVIC[a].note}{open && cost > s.coins ? `。今あるお金は、${yen(s.coins)}` : ''}</small></span></button>
      })}
      <p className="note">一つの活動は、一つの季節に一回。行かない季節があってもいい。</p>
      <button className="link" onClick={back}>やめる</button>
    </>
  )
}
/** 駅前の部屋。だれに泊まってもらうかを決める。午前と午後の回数は使わない */
function Room({ s, act, back, team }: { s: Loop; act: (a: Action) => void; back: () => void; team: () => void }) {
  const here = catsAt(s, 'branch'), go = postCats(s), host = onDuty(s).find((w) => dutyOf(s, w) === 'branch'), left = here.filter((c) => { const m = mateOf(s, c); return !m || here.indexOf(c) < here.indexOf(m) || !here.includes(m) })
  return (
    <>
      <h1>{BRANCH.name}</h1>
      <p className="lead">{BRANCH.about}</p>
      {left.map((c) => <div key={c} className="card row stay"><Face cat={c} /><span><strong>{namesOf(mateOf(s, c) ? [c, mateOf(s, c)!] : [c])}</strong><small>{s.letters.some((l) => l.cat === c) ? '会いたいという手紙がある' : '予約の人を待っている'}</small></span><button disabled={spare(s).hall < (mateOf(s, c) ? 2 : 1)} onClick={() => act({ type: 'post', cat: c, to: 'hall' })}>施設へ戻す</button></div>)}
      {go.length > 0 && <><h2 className="ask">駅前へ移る猫</h2><div className="tray" role="group" aria-label="駅前へ移る猫">{go.map((c) => <CatButton key={c} s={s} cat={c} note={mateOf(s, c) ? '二匹一緒に' : CATS[c].shy ? '大勢は苦手' : undefined} onClick={() => act({ type: 'post', cat: c, to: 'branch' })} />)}</div></>}
      {!here.length && !go.length && <p className="note">検査が済んで、人に慣れた猫が行ける。</p>}
      <button className="card row" onClick={team}>{host ? <Who who={host} /> : <Icon name="people" />}<span><strong>{host ? `今日は、${STAFF[host].name}がいる` : '今日は、お休み'}</strong><small>{host ? '夜に、様子を聞ける' : 'だれにでも、担当を頼める'}</small></span></button>
      <p className="note">一度に{STAYS}匹まで。ごはんと掃除は、休みの日も仲間がする。</p>
      <button className="link" onClick={back}>施設へ帰る</button>
    </>
  )
}
function Pick({ s, menu, act, back, look }: { s: Loop; menu: Exclude<Menu, null | 'team' | 'out' | 'branch' | 'site' | 'me'>; act: (a: Action) => void; back: () => void; look: (c: Cat) => void }) {
  const [out, setOut] = useState<Cat[]>([])
  const end = <button className="link" onClick={back}>やめる</button>
  if (menu === 'stay') return <><h1>だれのそばにいる？</h1><div className="tray" role="group" aria-label="猫">{stayCats(s).map((c) => <CatButton key={c} s={s} cat={c} onClick={() => look(c)} />)}</div>{end}</>
  if (menu === 'calls') {
    const room = spare(s), to = room.cell > 0 ? '個室に迎える' : room.foster > 0 ? '預かりさんに頼む' : null
    return (
      <>
        <h1>相談の電話</h1>
        {waiting(s).map((c) => <div key={c} className="card"><div className="caption"><Face cat={c} />{mateOf(s, c) && <Face cat={mateOf(s, c)!} />}<p>{CAME[c].call}</p></div>{to && <button className="primary" onClick={() => act({ type: 'fetch', cat: c })}>迎えに行く<small>{mateOf(s, c) ? to.replace('個室', '二匹一緒に、個室') : to}</small></button>}</div>)}
        <p className="note">{to ? '待ってもらう間も、町の人が見守っている。' : '部屋が空くまで、町の人が見守っている。だれかに家族が決まるか、大部屋へ移ると、個室が空く。'}</p>
        {to && <p className="note">迎えた後の検査は、一匹{yen(fee(s))}。持病があると、治療に{yen(treatOf(s))}を足す。今あるお金は、{yen(s.coins)}。</p>}{end}
      </>
    )
  }
  if (menu === 'near') { const c = nearNext(s); return c && (
    <>
      <h1>{NEAR_TEXT.tile}</h1>
      <div className="card"><div className="caption"><Face cat={c} /><p>隣の町の団体に、届いた相談。{'\n'}{CAME[c].call}</p></div></div>
      <p className="note">{NEAR_TEXT.why}検査は、{yen(fee(s))}から。</p>
      <button className="primary" onClick={() => act({ type: 'take' })}>個室に迎える<small>この季節の{nearDone(s) + 1}匹目。{nearMax(s)}匹まで</small></button>
      <p className="note">{NEAR_TEXT.free}</p>{end}
    </>
  ) }
  if (menu === 'far') return <Letters s={s} act={act} end={end} />
  if (menu === 'homes') return (
    <>
      <h1>だれの家を訪ねる？</h1>
      {onTrial(s).map((c) => <button key={c} className="card row" onClick={() => act({ type: 'visit', cat: c })}><Face cat={c} /><span><strong>{nameOf(s.cats[c]!.family!)}</strong><small>{namesOf(pairOf(s, c))}。トライアル、{s.day - s.cats[c]!.since}日目{unsettled(s.cats[c]!) > 0 && '。まだ、落ち着かない'}</small></span></button>)}
      <p className="note">先に電話をして、短い時間だけ。落ち着かないわけがあれば、支度を手伝ったり、猫の好きな接し方を伝えたりできる。</p>
      {end}
    </>
  )
  if (menu === 'letters') return (
    <>
      <h1>だれに会ってもらう？</h1>
      {s.letters.map((l, i) => {
        const same = s.letters.filter((x) => x.cat === l.cat), two = same[1]
        // 同じ猫への二通は、一緒に会う。三通目からは、その次に
        if (two && l !== same[0]) return null
        return two && <button key={l.family + l.cat} className="card row" onClick={() => act({ type: 'meet', index: i })}><Face cat={l.cat} /><span><strong>{nameOf(l.family)}と、{nameOf(two.family)}</strong><small>二組とも、{CATS[l.cat].name}に会いたい。暮らしを、見比べられる</small>{same.length > 2 && <small>手紙は、あと{same.length - 2}通</small>}</span></button>
      })}
      {s.letters.map((l, i) => !s.letters.some((x) => x !== l && x.cat === l.cat) && <button key={l.family + l.cat} className="card row" onClick={() => act({ type: 'meet', index: i })}><Face cat={l.cat} /><span><strong>{nameOf(l.family)}</strong><small>{l.again ? '支度をして、' : ''}{CATS[l.cat].name}に会いたい</small><small>{FAMILIES[l.family].facts.join('。')}</small></span></button>)}
      {end}
    </>
  )
  const cats = cafeCats(s), pals = [...out, ...out.filter((c) => lively(s, c))]
  return (
    <>
      <h1>だれに、だれを会わせる？</h1>
      <ul className="facts pairs">{s.guests.map((f, i) => { const c = pals[i]; return <li key={f}>{c ? <Face cat={c} /> : <span className="face blank" />}<p><strong>{nameOf(f)}</strong>{FAMILIES[f].facts.join('。')}{c && <small>{CATS[c].name}　{known(s, c).join('。')}</small>}</p></li> })}</ul>
      <div className="tray" role="group" aria-label="カフェに出す猫">{cats.map((c) => <CatButton key={c} s={s} cat={c} on={out.includes(c)} note={s.cats[c]!.stage < 3 ? '顔を出す' : lively(s, c) ? '元気' : undefined} onClick={() => setOut(out.includes(c) ? out.filter((x) => x !== c) : out.length < OUT ? [...out, c] : out)} />)}</div>
      <p className="note">選んだ順に、上の人から会う。暮らしの合う猫だと、長くいてくれる。{cats.some((c) => lively(s, c)) ? '元気な猫は、二組に会える。' : ''}出た猫は、明日は休む。{cats.some((c) => s.cats[c]!.stage < 3) && '「顔を出す」猫は、箱から見ている。合う過ごし方を選ぶと、そこで慣れる。'}</p>
      <button className="primary" disabled={!out.length} onClick={() => act({ type: 'cafe', cats: out })}>カフェを開ける</button>{end}
    </>
  )
}

/** 隣の町から届いた二通を見比べて、猫の家族を決める */
function Letters({ s, act, end }: { s: Loop; act: (a: Action) => void; end: ReactNode }) {
  const all = farReady(s), [cat, setCat] = useState(all[0]), [pick, setPick] = useState<0 | 1 | null>(null), homes = farHomes(cat)
  return (
    <>
      <h1>{CATS[cat].name}の家族を、決める</h1>
      {all.length > 1 && <div className="tray" role="group" aria-label="猫">{all.map((c) => <CatButton key={c} s={s} cat={c} on={c === cat} onClick={() => { setCat(c); setPick(null) }} />)}</div>}
      <p className="note">{NEAR_TEXT.how}</p>
      <dl className="both"><dt>{CATS[cat].name}のこと</dt><dd>{known(s, cat).map((x) => <span key={x}>{x}</span>)}</dd></dl>
      <div className="card scheme" role="group" aria-label="手紙">{homes.map((h, i) => <button key={h.name} aria-pressed={pick === i} onClick={() => setPick(i as 0 | 1)}><strong>{h.name}</strong><small>{h.facts.join('。')}</small></button>)}</div>
      <button className="primary" disabled={pick === null} onClick={() => act({ type: 'send', cat, pick: pick! })}>{pick === null ? '手紙を選ぶ' : `${homes[pick].name}に、家族になってもらう`}</button>{end}
    </>
  )
}

type Meet = Extract<NonNullable<Loop['scene']>, { k: 'meet' }>
/** 面会で分かる、猫のこと */
function AboutCat({ s, sc }: { s: Loop; sc: Meet }) {
  const c = sc.letter.cat, seen = known(s, c), m = partner(s, c, sc.letter.family)
  return <>
    <dt>{CATS[c].name}のこと</dt><dd>{seen.map((x) => <span key={x}>{x}</span>)}{seen.length < 2 ? <span className="how">もう一つと、好きな接し方は、まだ分からない。人に慣れると、分かる。</span> : <span>{taste(c)}</span>}{sick(c) && !seen.some((x) => x.includes('薬') || x.includes('持病')) && <span>持病がある。薬や通院のことを、先に話した。</span>}{m && <span>きょうだいの{CATS[m].name}も、一緒に会う。二匹なら、留守の間もさみしくない。{known(s, m).length > 0 && `${CATS[m].name}のこと：${known(s, m).join('。')}`}</span>}</dd>
  </>
}
/** 猫に会ってもらった時の、家の人と猫の様子 */
function Reaction({ letter: l }: { letter: Meet['letter'] }) {
  const feel = feels(l)
  return <span className={`feel ${feel}`}>{nameOf(l.family)}は、{DOES[mannerOf(l.family)]}{reactOf(feel, l.cat, l.family)}<strong>{CATS[l.cat].name}とは、{FEELS[feel]}</strong></span>
}
const Asks = ({ asked, left, act, both = false }: { asked: Need[]; left: number; act: (a: Action) => void; both?: boolean }) => left > 0 ? <><h2 className="ask">{both ? '二組に、' : ''}{asked.length ? `あと${left}つ、聞ける` : `何を聞く？　${left}つまで`}</h2><div className="jobs topics">{(Object.keys(TOPICS) as Need[]).filter((n) => !asked.includes(n)).map((n) => <button key={n} onClick={() => act({ type: 'ask', need: n })}>{TOPICS[n]}</button>)}</div></> : null

/** 同じ猫に会いに来た二組の暮らしを、見比べる。一つの質問に、二組とも答える */
function Two({ s, sc, act, next }: { s: Loop; sc: Meet; act: (a: Action) => void; next: () => ReactNode }) {
  const c = sc.letter.cat
  if (sc.said) {
    const f = sc.letter.family, went = sc.both ? pairOf(s, c) : [c], p = sc.passed
    return (
      <>
        <h1>{sc.said === 'go' ? 'トライアルが、始まる' : `二組と、${CATS[c].name}`}</h1>
        {sc.said === 'go'
          ? <div className="caption"><Face cat={c} /><p>{namesOf(went)}は、毛布を一枚持って、{nameOf(f)}の家へ行った。まずは三日。</p></div>
          : [sc.letter, sc.rival!.letter].map((l) => <p key={l.family} className="lead">{s.letters.some((x) => x.family === l.family && x.cat === c) ? `${nameOf(l.family)}の暮らしは、もう合っていた。返事を、待ってくれるという。` : `${nameOf(l.family)}は、もう少し支度をしてから、また来ることになった。`}</p>)}
        {p && <div className="caption">{p.cat && <Face cat={p.cat} />}<p>{nameOf(p.family)}は、{p.cat ? `帰りに、${CATS[p.cat].name}の写真の前で立ち止まった。近いうちに、会いに来てくれるという。` : 'ほかの猫のことも、考えてみると言ってくれた。'}</p></div>}
        {next()}
      </>
    )
  }
  const pair = [sc.letter, sc.rival!.letter], asked = askedOf(sc), again = pair.some((l) => l.again), m = partner(s, c, pair[0].family) ?? partner(s, c, pair[1].family), met = asked.length > 0 || again
  return (
    <>
      <h1>{CATS[c].name}に、二組が会いに来た</h1>
      <dl className="both"><AboutCat s={s} sc={sc} /></dl>
      <div className="versus" aria-live="polite">
        {pair.map((l) => <div key={l.family} className="side"><strong>{nameOf(l.family)}</strong>{FAMILIES[l.family].facts.map((t) => <small key={t}>{t}</small>)}{l.again && <span>支度をして、また来た。{CATS[c].name}に合わせて、家を整えてある</span>}</div>)}
        {asked.map((n) => <Fragment key={n}><h3 className={n === asked.at(-1) ? 'newest' : undefined}>{TOPICS[n]}</h3>{pair.map((l) => <p key={l.family} className="side heard" aria-label={`${nameOf(l.family)}の答え`}>{l.again ? '支度は、済んでいる' : `「${answerOf(s, l.family, n)}」`}</p>)}</Fragment>)}
        {met && <><h3>猫に、会ってもらった</h3>{pair.map((l) => <p key={l.family} className="side"><Reaction letter={l} /></p>)}</>}
      </div>
      <Asks asked={asked} left={asksLeft(s)} act={act} both />
      {met && <>
        <h2 className="ask">どちらの家へ？　まずは、三日のトライアル</h2>
        <div className="versus">
          {pair.map((l, i) => <button key={l.family} className="primary" onClick={() => act({ type: 'reply', yes: true, both: !!partner(s, c, l.family), to: i as 0 | 1 })}>{nameOf(l.family)}<small>の家へ{partner(s, c, l.family) && '、二匹一緒に'}</small></button>)}
          {m && pair.map((l, i) => <button key={l.family} onClick={() => act({ type: 'reply', yes: true, to: i as 0 | 1 })}>{CATS[c].name}だけ</button>)}
        </div>
        <button onClick={() => act({ type: 'reply', yes: false })}>二組とも、また来てもらう<small>合わない所の支度をしてから</small></button>
      </>}
    </>
  )
}

/** 猫の今の様子。触れると、ここが開く */
function About({ s, cat, act, back }: { s: Loop; cat: Cat; act: (a: Action) => void; back: () => void }) {
  const l = s.cats[cat]!, can = stayCats(s).includes(cat), seen = known(s, cat)
  return (
    <>
      <div className="cathead"><Face cat={cat} /><div><h1>{CATS[cat].name}</h1><small>{s.over?.cat === cat ? 'しばらく預かっている' : l.at === 'cell' ? '個室' : '大部屋'}。{stageNote(s, cat)}{!l.vet && '。検査は、これから'}</small></div></div>
      <p className="lead">{l.stage < 3 ? TURNS[cat][l.stage].clue : tired(s, cat) ? CATS[cat].rest : `${CATS[cat].note}。`}</p>
      {seen.length > 0 && <ul className="knows">{seen.map((k) => <li key={k}>{k}</li>)}{l.stage === 3 && <li>{taste(cat)}</li>}</ul>}
      {can && <button className="primary" onClick={() => act({ type: 'stay', cat })}>そばにいる{l.stage === 3 && <small>{s.over?.cat === cat ? '写真を、家の人に送る' : '紹介の写真も撮る'}</small>}</button>}
      <button className="link" onClick={back}>戻る</button>
    </>
  )
}

function SceneView({ s, act, close }: { s: Loop; act: (a: Action) => void; close: () => void }) {
  const sc = s.scene!
  const next = (text = '続ける') => <><Gain s={s} /><button className="primary" onClick={close}>{text}</button></>
  if (sc.k === 'stay') {
    const l = s.cats[sc.cat]!
    if (!sc.way) return (
      <>
        <h1>{CATS[sc.cat].name}のそばで</h1>
        <div className="caption"><Face cat={sc.cat} /><p>{TURNS[sc.cat][l.stage].clue}</p></div>
        {WAY_IDS.map((w) => <button key={w} disabled={l.tried.includes(w) || l.hint === w} onClick={() => act({ type: 'way', way: w })}>{WAYS[w].name}{(l.tried.includes(w) || l.hint === w) && <small>まだ早い</small>}</button>)}
      </>
    )
    const grew = !!sc.near
    return (
      <>
        <h1>{grew ? `${CATS[sc.cat].name}が、一歩近づいた` : `${CATS[sc.cat].name}のそばで`}</h1>
        <div className="caption" aria-live="polite"><Face cat={sc.cat} /><p>{sc.text}</p></div>
        {grew && l.stage >= 2 && <p className="learn"><small>分かったこと</small>{known(s, sc.cat)[l.stage - 2]}</p>}
        {l.photo && <p className="note">いい写真が撮れた。施設の掲示に出しておこう。</p>}
        {next()}
      </>
    )
  }
  if (sc.k === 'fetch') return <><h1>{namesOf(pairOf(s, sc.cat))}が、来た</h1><div className="caption"><Face cat={sc.cat} />{pairOf(s, sc.cat)[1] && <Face cat={pairOf(s, sc.cat)[1]} />}<p>{CAME[sc.cat].came}</p></div><p className="note">{sc.to === 'cell' ? pairOf(s, sc.cat)[1] ? '一つの個室で、二匹一緒に過ごす。片方が慣れると、もう片方も後を追う。' : '個室で、ゆっくり休んでもらう。' : '部屋が空くまで、預かりさんの家で過ごす。'}</p>{next()}</>
  if (sc.k === 'send') {
    const home = farHomes(sc.cat)[sc.pick]
    return <><h1>{CATS[sc.cat].name}の、新しい家</h1><div className="caption"><Face cat={sc.cat} /><p>{NEAR_TEXT.went.replace('{cat}', CATS[sc.cat].name).replace('{family}', home.name)}</p></div><dl className="both"><dt>{home.name}の話</dt><dd>{home.says.map((x) => <span key={x}>「{x}」</span>)}</dd></dl><p className="note">{home.ok ? NEAR_TEXT.fit : NEAR_TEXT.gap}三日後に、便りが届く。譲渡費用、{yen(COINS.adopt)}。</p>{next()}</>
  }
  if (sc.k === 'vet') return <><h1>往診の先生が来た</h1>{sc.cats.map((c) => <div key={c} className="caption"><Face cat={c} /><p>{CATS[c].name}の検査が済んだ。{sick(c) && `持病が分かり、治療も始めた。治療は、家族が決まった後も、続くことがある。`}<small className="aside">{yen(billOf(s, c))}。{s.cats[c]!.at === 'hall' ? '大部屋へ移った。' : '大部屋が空くまで、個室で過ごす。'}</small></p></div>)}{next()}</>
  if (sc.k === 'meet' && (sc.rival || sc.passed)) return <Two s={s} sc={sc} act={act} next={next} />
  if (sc.k === 'meet') {
    const { family: f, cat: c } = sc.letter, m = partner(s, c, f), asked = askedOf(sc), left = asksLeft(s), met = asked.length > 0 || !!sc.letter.again, went = sc.both ? pairOf(s, c) : [c]
    if (sc.said) return (
      <>
        <h1>{sc.said === 'go' ? 'トライアルが、始まる' : `${nameOf(f)}と、${CATS[c].name}`}</h1>
        <div className="caption"><Face cat={c} /><p>{sc.said === 'go' ? `${namesOf(went)}は、毛布を一枚持って、${nameOf(f)}の家へ行った。まずは三日。` : s.letters.some((l) => l.family === f && l.cat === c) ? `${nameOf(f)}の暮らしは、もう合っていた。返事を、待ってくれるという。` : 'もう少し支度をしてから、また来ることになった。'}</p></div>
        {next()}
      </>
    )
    return (
      <>
        <h1>{nameOf(f)}と、{CATS[c].name}</h1>
        <dl className="both"><dt>{nameOf(f)}の暮らし</dt><dd>{FAMILIES[f].facts.map((x) => <span key={x}>{x}</span>)}</dd><AboutCat s={s} sc={sc} /></dl>
        {sc.letter.again ? <p className="lead">{replyOf(s, sc.letter, !!m)}</p> : <>
          {asked.length > 0 && <dl className="both heard" aria-live="polite">{asked.map((n) => [<dt key={n} className={n === asked.at(-1) ? 'newest' : undefined}>{TOPICS[n]}</dt>, <dd key={`${n}a`}>「{answerOf(s, f, n)}」</dd>])}</dl>}
        </>}
        {met && <dl className="both" aria-live="polite"><dt>猫に、会ってもらった</dt><dd><Reaction letter={sc.letter} /></dd></dl>}
        {!sc.letter.again && <Asks asked={asked} left={left} act={act} />}
        {met && <>
          {m && <button className="primary" onClick={() => act({ type: 'reply', yes: true, both: true })}>二匹一緒に、トライアルを始める</button>}
          <button className={m ? '' : 'primary'} onClick={() => act({ type: 'reply', yes: true })}>{m ? `${CATS[c].name}だけ、トライアルを始める` : 'トライアルを始める'}</button>
          <button onClick={() => act({ type: 'reply', yes: false })}>支度をして、また来てもらう</button>
        </>}
      </>
    )
  }
  if (sc.k === 'visit') {
    const q = ASKS[sc.ask], f = nameOf(s.cats[sc.cat]!.family!), both = pairOf(s, sc.cat), home = s.cats[sc.cat]!, cn = CATS[uneasy(s, sc.cat)].name
    return <>
      <div className="cathead">{both.map((c) => <Face key={c} cat={c} />)}<div><h1>{f}の家</h1><small>トライアル、{s.day - s.cats[sc.cat]!.since}日目</small></div></div>
      {sc.pick === null ? <>
        <p className="lead">{sc.text}</p>
        {s.cats[sc.cat]!.gap && <p className="learn"><small>{TOPICS[s.cats[sc.cat]!.gap!]}</small>「{answerOf(s, s.cats[sc.cat]!.family!, s.cats[sc.cat]!.gap!)}」猫と暮らす支度を、一緒にした。</p>}
        {home.cool ? <>
          <p className="learn"><small>{cn}の気持ち</small>{COOL[mannerOf(home.family!)].replace('{cat}', cn)}</p>
          <h2 className="ask">家の人に、どう過ごしてもらう？</h2>
          {WAY_IDS.map((w) => <button key={w} disabled={w === mannerOf(home.family!)} onClick={() => act({ type: 'teach', way: w })}>{TEACH[w].label}{w === mannerOf(home.family!) && <small>今の、過ごし方</small>}</button>)}
        </> : <>
          <p className="lead">{q.text}</p>
          {q.picks.map((p, i) => <button key={p.label} onClick={() => act({ type: 'say', pick: i as 0 | 1 })}>{p.label}</button>)}
        </>}
      </> : <>
        <p className="lead" aria-live="polite">{!sc.way ? q.picks[sc.pick].text : (home.cool ? NOT_YET : TEACH[sc.way].yes).replace('{cat}', cn)}</p>
        {next('施設へ帰る')}
      </>}
    </>
  }
  if (sc.k === 'civic') {
    const r = CIVIC[sc.act].rounds[sc.round]
    return sc.pick === null ? <>
      <h1>{r.title}</h1>
      <p className="lead">{r.text}</p>
      {r.picks.map((p, i) => <button key={p.label} onClick={() => act({ type: 'say', pick: i as 0 | 1 })}>{p.label}</button>)}
    </> : <>
      <h1>{CIVIC[sc.act].name}</h1>
      <p className="lead" aria-live="polite">{r.picks[sc.pick].text}</p>
      <p className="learn"><small>これから</small>{r.gain}</p>
      {next('施設へ帰る')}
    </>
  }
  if (sc.k !== 'fair') return null
  const past = sc.said.at(-1), done = sc.said.length >= sc.families.length || !introCats(s).length
  const f = sc.families[sc.said.length]
  return (
    <>
      {past && <div className="caption said" aria-live="polite">{past.cat ? <Face cat={past.cat} /> : null}<p><small className="aside">{nameOf(past.family)}{past.go && '。トライアルが始まる'}</small>{past.text}</p></div>}
      {done ? <><h1>譲渡会が、終わった</h1>{next('施設へ帰る')}</> : <>
        <h1>{nameOf(f)}が来た<small className="count">{sc.said.length + 1}/{sc.families.length}組目</small></h1>
        <ul className="facts">{FAMILIES[f].facts.map((x) => <li key={x}>{x}</li>)}</ul>
        <Intro s={s} act={act} family={f} />
      </>}
    </>
  )
}
function Intro({ s, act, family }: { s: Loop; act: (a: Action) => void; family: FamilyId }) {
  const [cat, setCat] = useState<Cat | null>(null)
  const cats = introCats(s), c = cat && cats.includes(cat) ? cat : null
  return (
    <>
      <div className="tray" role="group" aria-label={`${nameOf(family)}に紹介する猫`}>{cats.map((x) => <CatButton key={x} s={s} cat={x} on={c === x} note={byPhoto(s, x) ? '写真で' : '会場に'} onClick={() => setCat(x)} />)}</div>
      <p className="note">{c ? known(s, c).join('。') : 'だれを紹介する？'}</p>
      {c && <button className="primary" onClick={() => { setCat(null); act({ type: 'intro', cat: c }) }}>{CATS[c].name}を紹介する</button>}
      <button className="link" onClick={() => { setCat(null); act({ type: 'intro', cat: null }) }}>今日は、話だけにする</button>
    </>
  )
}

function Playing({ step, fast, setFast, next, skip }: { step: { text: string; family?: FamilyId; cat?: Cat }; fast: boolean; setFast: (f: boolean) => void; next: () => void; skip: () => void }) {
  return <div className="playing"><div className="caption" aria-live="polite">{step.cat && <Face cat={step.cat} />}<p>{step.text}</p></div><div className="three"><button onClick={next}>次へ</button><button onClick={() => setFast(!fast)}>{fast ? 'ゆっくり' : '早送り'}</button><button onClick={skip}>最後へ</button></div></div>
}
/** カフェが開いている間に、一度だけ選ぶ */
function Host({ s, act }: { s: Loop; act: (a: Action) => void }) {
  const { cat, family } = (s.scene as Extract<Loop['scene'], { k: 'cafe' }>).ask!, l = s.cats[cat]!, young = l.stage < 3, shut = (w: Way) => young && (l.tried.includes(w) || l.hint === w)
  return (
    <>
      <h1>どう過ごしてもらう？</h1>
      <div className="caption"><Face cat={cat} /><p>{nameOf(family)}が、{CATS[cat].name}のそばにいる。{young ? TURNS[cat][2].clue : HINT[likeOf(cat)].replace('{cat}', CATS[cat].name)}</p></div>
      {WAY_IDS.map((w) => <button key={w} disabled={shut(w)} onClick={() => act({ type: 'host', way: w })}>{TEACH[w].label}{shut(w) && <small>まだ早い</small>}</button>)}
      <p className="note">合うと、{CATS[cat].name}は疲れず、明日も店に出られる。</p>
    </>
  )
}
function Sweep({ s, done, all, close }: { s: Loop; done: boolean; all: () => void; close: () => void }) {
  const { letters, earned, suits = 0, ask } = s.scene as Extract<Loop['scene'], { k: 'cafe' }>
  if (!done) return <div className="playing"><div className="caption"><p>閉店。猫は、施設へ戻った。{'\n'}床をなぞって、掃除する。</p></div><button className="link" onClick={all}>まとめて掃除する</button></div>
  return <><h1>{letters.length ? '縁が、できた' : '静かな一日だった'}</h1>{letters.map((l) => <div key={l.family} className="caption"><Face cat={l.cat} /><p>{nameOf(l.family)}が、{CATS[l.cat].name}に会いたいと、手紙を残していった。</p></div>)}<p className="note">{suits > 0 ? `${suits}組が、暮らしの合う猫に会えて、長くいてくれた。` : '暮らしの合う猫に会えると、お客さんは、長くいてくれる。'}お茶代、{yen(earned)}。{ask?.ok && `${CATS[ask.cat].name}は、疲れていない。明日も、店に出られる。`}</p><Gain s={s} /><button className="primary" onClick={close}>続ける</button></>
}

/** 今、頼める設備か建物の数 */
const canGrow = (s: Loop): number => onSale(s).filter((g) => g !== 'town' && canBuy(s, g)).length + sites(s).filter((b) => canBuild(s, b)).length + PLAN_IDS.filter((p) => canPlan(s, p)).length
const siteNote = (s: Loop, ready: number): string => { const need = needNext(s), kind = kindOf(s.season + 1); return `${ready && handy(s) ? '町の人が、一つ手伝ってくれる' : s.debt ? `あとで返すお金が、${yen(s.debt)}` : ready ? `頼める物が、${ready}種類ある` : '設備と、これから増やせる物を見る'}${need ? `。${PREP.name[kind]}${duesOf(s) ? 'と返済' : ''}に、${need > readyCoins(s) ? `あと${yen(need - readyCoins(s))}` : `${yen(need)}は残す`}` : ''}` }

function Evening({ s, act }: { s: Loop; act: (a: Action) => void }) {
  const [plan, setPlan] = useState(false)
  useEffect(() => { document.querySelector('.sheet-body')?.scrollTo(0, 0) }, [plan])
  const formal = formalOf(s)
  if (formal) {
    const life = s.cats[formal]!, { told, gap, cool, love, taught } = life, left = unsettled(life), f = life.family!, both = pairOf(s, formal), names = namesOf(both), words = LAST_DAY[both.some((c) => s.cats[c]!.stage < 3) ? 'shy' : 'calm']
    const again = () => act({ type: 'formal', yes: false, back: true })
    return (
      <>
        <div className="cathead">{both.map((c) => <Face key={c} cat={c} />)}<div><h1>トライアル、最後の日</h1><small>{nameOf(f)}の家を訪ねた</small></div></div>
        <dl className="both"><dt>{nameOf(f)}の気持ち</dt><dd><span>{gap ? `「${answerOf(s, f, gap)}」` : (words === LAST_DAY.calm ? LAST_SAY[(CATS[formal].name.charCodeAt(0) + f.length) % 3] : words.family).replace('{names}', names)}</span>{told && <span>{ASKS[told.ask].picks[told.pick].last}</span>}{taught && !cool && <span>{TEACH[taught].last}</span>}</dd>
          <dt>{names}の気持ち</dt><dd><span>{left > 1 ? GO_HOME : cool ? COOL[mannerOf(f)].replace('{cat}', CATS[uneasy(s, formal)].name) : gap ? 'ごはんは食べている。まだ、部屋の隅で、家の音を聞いている。' : love ? LOVE : words.cat}</span></dd></dl>
        {left > 1 ? <>
          <p className="note">暮らしにも、接し方にも、{names}に合わない所が残っている。{names}は、施設に帰って、もう一度、家族を探す。{nameOf(f)}とは、支度ができたら、また会える。</p>
          <button className="primary" onClick={again}>{names}と、施設に帰る</button>
        </> : left ? <>
          <p className="note">{gap ? '暮らしに、合わない所が残っている。支度を手伝って' : '接し方が、まだ合っていない。過ごし方を一緒に考えて'}、もう三日続けるか、一度戻るか。</p>
          <div className="two"><button className="primary" onClick={() => act({ type: 'formal', yes: false })}>もう三日、続ける</button><button onClick={again}>一度、施設に戻る</button></div>
        </> : <>
          <button className="primary" onClick={() => act({ type: 'formal', yes: true })}>家族になってもらう</button>
          <div className="two"><button onClick={() => act({ type: 'formal', yes: false })}>もう少し、続ける</button><button onClick={again}>一度、施設に戻る</button></div>
        </>}
      </>
    )
  }
  const night = nightOf(s)
  if (night) return (
    <>
      <h1>{night.title}</h1>
      <p className="lead">{night.text}</p>
      <button className="primary" disabled={s.coins < night.coins} onClick={() => act({ type: 'warm', yes: true })}>{night.yes}<small>{yen(night.coins)}。今あるお金は、{yen(s.coins)}</small></button>
      <button onClick={() => act({ type: 'warm', yes: false })}>{night.no}</button>
    </>
  )
  if (plan) return <Facility s={s} act={act} back={() => setPlan(false)} />
  const ready = canGrow(s)
  const soon = finished(s) ? [] : ahead(s)
  const top = headline(s), more = s.notes.filter((n) => n.day === s.day && n !== top && n.rank > 1).sort((a, b) => b.rank - a.rank).filter((n, i, all) => all.findIndex((x) => x.text === n.text) === i && n.text !== top?.text).slice(0, soon.length > 1 || s.team.report.length ? 1 : 2)
  const face = newFaces(s).find((w) => !STAFF[w].wage && !s.team.asked.includes(w)), off = away(s)
  return (
    <>
      <small className="aside">今日いちばん、残ったこと</small>
      {top ? <div className="top"><Face cat={top.cat} /><div><h1>{CATS[top.cat].name}</h1><p>{top.text}</p></div></div> : <h1>みんな、いつもの場所で寝ている</h1>}
      {more.length > 0 && <ul className="mail">{more.map((n) => <li key={n.text}><Face cat={n.cat} /><p>{n.text}</p></li>)}</ul>}
      {s.team.report.length > 0 && <div className="ahead"><small className="aside">任せた仕事{s.team.paid > 0 && `。お給料、${yen(s.team.paid)}`}</small><ul>{s.team.report.map((x) => <li key={x.who}><Who who={x.who} /><p className="tell">{x.text}{x.up && <strong className="up">{x.up}</strong>}</p></li>)}</ul></div>}
      {(soon.length > 0 || off.length > 0 || firstDay(s)) && <div className="ahead"><small className="aside">明日</small><ul>{soon.map((x) => <li key={x.text}>{x.cat && <Face cat={x.cat} />}<p>{x.cat && <strong>{CATS[x.cat].name}　</strong>}{x.text}</p></li>)}{off.map((w) => <li key={w}><Who who={w} /><p>{SAID.away.replace('{name}', STAFF[w].name)}</p></li>)}{firstDay(s) && <li><Icon name="people" /><p>{TEXT.hands}</p></li>}</ul></div>}
      {!finished(s) && face && <div className="card"><div className="caption"><Who who={face} /><p><strong>{STAFF[face].name}</strong>　{STAFF[face].hello}<small className="aside">{STAFF[face].was}。ボランティア。来る日だけ</small></p></div><div className="two"><button onClick={() => act({ type: 'hire', who: face, yes: true })}>来てもらう</button><button onClick={() => act({ type: 'hire', who: face, yes: false })}>また今度</button></div></div>}
      {!firstDay(s) && <><small className="aside">今日のお金</small><Ledger book={s.today} /></>}
      {!finished(s) && !firstDay(s) && <button className="card row" onClick={() => setPlan(true)}><Icon name="home" /><span className="person"><span className="tagline"><strong>施設　Lv{siteLevel(s)}</strong><small>{yen(s.coins)}</small></span><small>{siteNote(s, ready)}</small></span></button>}
      <div className="foot"><button className="primary" onClick={() => act({ type: 'next' })}>{finished(s) ? 'みんなの、その後へ' : '次の朝へ'}</button></div>
    </>
  )
}

function Ending({ s, go, leave, book }: { s: Loop; go: () => void; leave: () => void; book: () => void }) {
  const more = s.season > FINALE, last = s.season === LAST, goes = s.season === 1 || (more && !last)
  return (
    <>
      <h1>{more ? `${'六七八九十'[s.far.filter((x) => x.season === s.season).length]}匹とも、家が決まった` : TEXT.ends[s.season]}</h1>
      <ul className="mail">{castOf(s).filter((c) => !fromBefore(s, c)).map((c) => <li key={c}><Face cat={c} /><p>{CATS[c].name}は、{nameOf(s.cats[c]!.family!)}と暮らしている。</p></li>)}{s.far.filter((x) => x.season === s.season).map((x) => <li key={x.cat}><Face cat={x.cat} /><p>{CATS[x.cat].name}は、隣の町の{farHomes(x.cat)[x.pick].name}と暮らしている。</p></li>)}</ul>
      <AimEnd s={s} />
      <Season s={s} days={lentDays(s)} pay={lentPay(s)} />
      <p className="lead">{last ? TEXT.close : more ? TEXT.then[kindOf(s.season)] : TEXT.next[s.season]}</p>
      <button onClick={book}>猫の記録を読む</button>
      <button className="primary" onClick={goes ? go : leave}>{s.season === 0 ? '町の相談へ' : goes ? `${SEASONS[kindOf(s.season + 1)]}へ` : last ? '送り出した記録へ' : '続ける'}{goes && <small>施設も、写真も、記録も続く</small>}</button>
      {more && !last && <button onClick={leave}>ここまでにする<small>記録から、いつでも続けられる</small></button>}
    </>
  )
}

function Pop({ close, children }: { close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} onClose={close} onClick={(e) => { if (e.target === ref.current) ref.current?.close() }}><div className="pop">{children}<div className="foot"><button className="primary" onClick={() => ref.current?.close()}>閉じる</button></div></div></dialog>
}
function Help({ cafe, toTitle }: { cafe: boolean; toTitle: () => void }) {
  return (
    <>
      <h2 tabIndex={-1}>遊び方</h2>
      <p><strong>猫を迎え、慣れるのを待ち、家族につなぐ。</strong>部屋が空くと、次の猫を迎えられる。</p>
      <details open><summary>一日の進み方</summary><ul>
        <li>一日にできることは、午前と午後の二つ。ごはんと掃除は、仲間がしている。</li>
        <li>来たばかりの猫は、個室で隠れている。様子を読んで、合う過ごし方をすると、一歩ずつ近づく。</li>
        <li>検査が済むと、大部屋へ移り、個室が空く。</li>
        <li>みんなの行き先が決まると、次の季節になる。施設も、写真も、記録も続く。</li>
        <li>行けない所は、仲間と町の人が助けてくれる。急がなくていい。</li>
      </ul></details>
      <details><summary>家族につなぐ</summary><ul>
        <li>慣れた猫のそばにいると、紹介の写真が撮れる。写真を見た人から、手紙が届く。</li>
        <li>慣れると、その猫のことが分かる。面会では、猫のことに合わせて、聞くことを二つ選ぶ。同じ猫に二組が来た時は、一つの質問に、二組とも答えてくれる。選ばなかった人も、ほかの猫の家族になれる。</li>
        <li>合うかどうかは、二つある。家の暮らしと、猫の気持ち。猫の気持ちは、家の人の接し方が、好きか、苦手かで決まる。自分から近づいた家なら、最後の日が、一日早く来る。</li>
        <li>どちらか一つが合わないと、最後の日に、もう三日かかる。二つとも合わないままだと、猫は、施設に帰ってくる。その後も、また家族を探せる。</li>
        <li>三日のトライアルは、ゲームの中の短さ。本当は、二週間ほどかけることが多い。</li>
        <li>トライアル中の家は、次の日から一度だけ訪ねられる。合わない所を、最後の日の前に整えられる。</li>
        <li>トライアルの最後に、家の人の気持ちと、猫の様子を見て、一緒に決める。続けても、一度戻ってもいい。</li>
        <li>七日ごとに、町で譲渡会がある。一度に、何組もの人に会える。</li>
        {cafe && <li>一つの家で暮らす猫は、二匹まで。秋の後は、季節ごとに、新しい人が越してくる。</li>}
        {cafe && <li>秋の後は、季節ごとに一つ、目当てを選べる。届くと、カフェの壁に旗が増える。旗は、全部で十二枚。</li>}
      </ul></details>
      {cafe && <details><summary>カフェと、町</summary><ul>
        <li>カフェを開けると、家族になる人と出会える。顔を出すようになった猫から、店に出られる。開いている間に一度、猫と、どう過ごしてもらうかを選ぶ。合うと、猫は疲れない。ほかの出た猫は、次の日は休む。大勢が苦手な猫は、出ない。写真で紹介して、静かに会ってもらう。</li>
        <li>カフェに出した順に、来た人と会う。暮らしの合う猫に会えた人は、長くいてくれて、お茶代が増える。</li>
        <li>グッズも売れる。種類で、買ってくれる人が違う。</li>
        <li>秋からは、町へ出て、預かりさんの輪、手術の日、学校での話を広げられる。どれを選んでも、いつ行ってもいい。</li>
        <li>冬からは、駅前に小さな部屋を持てる。慣れた猫が二匹まで泊まり、予約の人が一組ずつ会いに来る。</li>
        <li>秋が終わると、結びになる。その後も、四年分の季節を続けられる。五度目の秋で、一区切り。季節の終わりなら、いつでも休める。</li>
      </ul></details>}
      <details><summary>お金と、施設</summary><ul>
        <li>お金は「施設」で、設備や建物に使える。Lvが上がると、効き目が増える。</li>
        <li>毎朝、寄付が届き、ごはんと砂、家賃と光熱を払う。夏からは、家賃と建物の維持が足りない朝は、待ってもらって、後で返す。はじめのうち、いちばんかかるのは、猫の医療費。施設が大きくなると、建物の維持にもかかる。</li>
        <li>猫のごはんと医療は、お金が足りない日も、町の人が助けてくれる。</li>
        <li>寄付を続けてくれる人が、支え手。暮らしの合う家へ送り出したり、町へ出たりすると増えて、毎朝の寄付が増える。</li>
        <li>家族が決まると、かかった医療費の一部を、譲渡費用として出してもらう。家族からの寄付は、こちらからは頼まない。便りと一緒に、届く。</li>
        <li>夏からは、季節のはじめに、町の募金が{yen(COINS.box)}届く。はじめの一週間は医療費が続くので、使い切らずに残しておくと、借りずに済む。施設の画面で、この先の医療費の見込みが分かる。</li>
        <li>季節が変わる時に、次の季節の支度のお金がいる。足りない分は、町の人から借りられる。お礼に、一割を足して返す。毎朝、手元に{yen(LOAN.hold)}を残して、それより多い分を返す。{cafe && `医療費が足りない時は、病院が、${yen(LATE.max)}まで支払いを待ってくれる。`}返し終わるまで、増やせるのは、町の人が手伝ってくれる一つだけ。</li>
        {cafe && <li>夏からは、季節に一つ、町の人が設備か建物を手伝ってくれる。{HANDY.off * 10}割引きで、借りがあっても頼める。</li>}
        {cafe && <li>助成金は、払った医療費の半分、{yen(GRANT.max)}までが、後から届く。申し込むには、書類を書く時間がいる。</li>}
        {cafe && <li>秋からは、施設の画面から、信用金庫の融資を頼める。季節ごとに、少しずつ返す。返している間も、設備と建物を増やせる。</li>}
        {cafe && <li>個室と大部屋を増やすと、季節の猫のほかに、隣の町の猫も、四匹まで迎えられる。迎えるかどうかは、毎回選べる。慣れたら、二通の手紙を見比べて、家族を決める。</li>}
        <li>みんなの行き先が早く決まると、空いた個室で隣の町の猫を預かり、お礼がもらえる。</li>
      </ul></details>
      <details><summary>一緒に働く人と、腕前</summary><ul>
        <li>従業員は、はじめは二人まで。だれでも、どの仕事もできる。腕前のLvで、一日にはかどる分が変わる。はかどり40%の人の検査は、二、三日に一度済む。</li>
        <li>腕前は、その仕事をするほど上がる。自分と一緒の日は、二倍覚える。自分の腕前もあり、一度で合う過ごし方を選んだり、暮らしの合う家につないだりすると、早く上がる。</li>
        <li>手伝う人には、カフェ・検査・迎え・お世話を任せられる。会う人と、家族の返事は、自分で決める。</li>
      </ul></details>
      <p className="note">日数や手続き、お金の額は、遊びのために簡単にしています。お給料も、本当は最低賃金より多く払います。</p>
      <button onClick={toTitle}>タイトルへ戻る<small>記録は残る</small></button>
    </>
  )
}
