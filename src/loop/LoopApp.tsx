import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FurnitureId } from '../data/furniture.ts'
import { preloadArt } from '../ui/Art.tsx'
import { CatFigure } from '../ui/CatArt.tsx'
import { Icon } from '../ui/Icon.tsx'
import type { Free } from '../ui/World.tsx'
import { CAT_IDS, CATS, CLEAN, FAVOR, GOODS, GUESTS, MILESTONE, NIGHT, SIZES, STATE_IDS, STATES, TEXT, TOOLS, type Cat } from './data.ts'
import { about, arrival, askOf, BOOK, canBuy, catsOf, closeOf, coming as comingOf, entry, extraOf, goodsOf, happy, intake, isCat, laidCount, lively, newLoop, newsOf, nightCats, offers, outCount, priceOf, put, rankOf, show, shy, stateOf, step as advance, talkOf, tired, type Action, type Loop, type Offer, type Seat, type Step } from './engine.ts'
import { loadLoop, saveLoop } from './save.ts'
import { fluffs, LoopWorld, StateTag, WishTag, type Held } from './LoopWorld.tsx'

const Face = ({ cat }: { cat: Cat }) => <svg className="face" viewBox={cat === 'kohaku' || cat === 'hachi' ? '86 56 82 82' : '80 36 98 98'} aria-hidden="true"><CatFigure cat={cat} mood="normal" /></svg>
const fresh = () => newLoop((Date.now() % 1000000007) | 0)
const SPEED = { open: 1000, cat: 1500, come: 1300, smile: 900, idle: 1100 }

export function LoopApp() {
  const [s, setS] = useState<Loop>(() => loadLoop() ?? fresh())
  const [held, setHeld] = useState<Held>(null)
  const [say, setSay] = useState<string | null>(null)
  /** 最後に触れた猫 */
  const [last, setLast] = useState<Cat | null>(null)
  /** 見ている出来事の番号。null は、見ていない時 */
  const [index, setIndex] = useState<number | null>(null)
  const [fast, setFast] = useState(false)
  const [swept, setSwept] = useState<ReadonlySet<number>>(new Set())
  const [dialog, setDialog] = useState<'book' | 'help' | null>(null)
  const [failed, setFailed] = useState(false)
  const [free, setFree] = useState<Free | null>(null)
  const [ready, setReady] = useState(false)
  const panel = useRef<HTMLElement>(null)

  useEffect(() => setFailed(!saveLoop(s)), [s])
  useLayoutEffect(() => {
    const el = panel.current!
    const measure = () => { const r = el.getBoundingClientRect(), side = innerWidth >= 900; setFree({ left: 0, top: 58, right: side ? r.left : innerWidth, bottom: side ? innerHeight - 12 : Math.max(r.top, 230) }) }
    measure()
    const o = new ResizeObserver(measure)
    o.observe(el); addEventListener('resize', measure)
    return () => { o.disconnect(); removeEventListener('resize', measure) }
  }, [])
  useEffect(() => { const t = setTimeout(() => setReady(true), 80); const u = setTimeout(() => { preloadArt(); preloadArt(/-(stretch|jump|reach|belly|rub)$/) }, 900); return () => { clearTimeout(t); clearTimeout(u) } }, [])

  const steps = s.result?.steps ?? []
  const playing = index !== null && index < steps.length
  const now: Step | null = playing ? steps[index] : null
  const sweeping = s.phase === 'evening' && !playing && !s.result!.swept
  const total = useMemo(() => (sweeping ? fluffs(s).length : 0), [sweeping, s])
  useEffect(() => {
    if (!sweeping || swept.size < total) return
    const t = setTimeout(() => act({ type: 'sweep' }), 900)
    return () => clearTimeout(t)
  }, [sweeping, swept, total])
  useEffect(() => {
    if (!playing) return
    const wait = SPEED[steps[index].kind] * (fast ? .3 : 1)
    const t = setTimeout(() => setIndex(index + 1), wait)
    return () => clearTimeout(t)
  }, [playing, index, fast])

  const act = (a: Action) => setS((x) => advance(x, a))
  const onPut = (what: FurnitureId, cell: number | null) => {
    const next = put(s, what, cell)
    if (next) { setS(next); setSay(null) } else setSay(s.goods[what] === null && laidCount(s) >= SIZES[s.size].goods ? `家具を置けるのは、${SIZES[s.size].goods}つまで。` : null)
  }
  const onShow = (cat: Cat) => {
    const next = show(s, cat)
    setHeld(null)
    if (next) { setS(next); setSay(null); setLast(cat) } else if (tired(s, cat)) { setLast(cat); setSay(`${CATS[cat].name}は、昨日カフェに出た。\n今日は、施設でゆっくり休む。`) } else setSay(`カフェに出せるのは、${SIZES[s.size].cats}匹まで。\nだれかを施設に戻すと、出せる。`)
  }
  const open = () => { setHeld(null); setSay(null); setFast(false); setSwept(new Set()); setIndex(0); act({ type: 'open' }) }
  const nextDay = () => { setLast(null); setIndex(null); setHeld(null); setSay(null); act({ type: 'next' }) }

  return (
    <div className="game loop">
      {free && <LoopWorld s={s} free={free} ready={ready} held={held} setHeld={(h) => { setHeld(h); setSay(null) }} onPut={onPut} onShow={onShow} step={now} playing={playing} beat={index ?? 0} sweeping={sweeping} swept={swept} setSwept={setSwept} />}
      <header className="hud">
        <div className="chip"><strong>{s.day}日目</strong></div>
        <div className="chip"><Icon name="coin" /><strong>{s.coins - (playing ? s.result!.earned : 0)}枚</strong></div>
        <button className="chip" onClick={() => setDialog('book')}><Icon name="book" /><strong>図鑑 {s.found.length - (playing ? s.result!.fresh.length : 0)}/{BOOK.length}</strong></button>
        <button className="chip" aria-label="遊び方" onClick={() => setDialog('help')}><strong>？</strong></button>
      </header>
      <div key={s.day} className="dayturn" aria-hidden="true"><span>{s.day}日目</span></div>
      <main className="panel" ref={panel} tabIndex={-1}>
        <div className="sheet"><div className="sheet-body">
          {failed && <p className="warn">この環境では記録を残せません。閉じると最初からになります。</p>}
          {playing ? <Playing now={now!} fast={fast} setFast={setFast} />
            : s.phase === 'morning' ? <Morning s={s} held={held} setHeld={setHeld} say={say} last={last} open={open} onPut={onPut} onShow={onShow} />
              : sweeping ? <Sweep s={s} done={swept.size >= total} all={() => setSwept(new Set(Array.from({ length: total }, (_, i) => i)))} />
              : <Evening s={s} act={act} next={nextDay} replay={() => { setFast(false); setIndex(0) }} />}
        </div></div>
      </main>
      {dialog && <Pop close={() => setDialog(null)}>{dialog === 'book' ? <Book s={s} /> : <Help restart={() => { setS(fresh()); setIndex(null); setHeld(null); setDialog(null) }} />}</Pop>}
    </div>
  )
}

/** その家具が店にあると、どの猫がどう変わるか */
const fans = (s: Loop, f: FurnitureId) => { const c = CAT_IDS.find((x) => FAVOR[x].good === f)!; return s.cats[c] === undefined ? 'これが好きな猫は、まだいない' : `${CATS[c].name}が、${STATES[FAVOR[c].state].guest}人にも合う` }
/** 絵だけでは伝わりにくい望みを、一文で言う */
const longWish = ({ wish: w }: Pick<Seat, 'wish'>) => (w.k === 'many' ? '猫がたくさんいる所を見たい' : w.k === 'cat' ? `${CATS[w.cat].name}に会いたい` : 'どの猫にも会いたい')

function Playing({ now, fast, setFast }: { now: Step; fast: boolean; setFast: (f: boolean) => void }) {
  return (
    <div className="playing">
      <div className="caption" aria-live="polite">
        {'cat' in now && <Face cat={now.cat} />}
        <p>{'text' in now ? now.text : now.kind === 'idle' ? GUESTS[now.guest].idle : <><strong>{GUESTS[now.guest].name}</strong>が{now.kind === 'open' ? '来た' : '笑った'}。</>}</p>
      </div>
      <button className="link" onClick={() => setFast(!fast)}>{fast ? 'ゆっくり見る' : '早送り'}</button>
    </div>
  )
}

function Sweep({ s, done, all }: { s: Loop; done: boolean; all: () => void }) {
  const robot = s.tool === TOOLS.length - 1
  return (
    <div className="playing">
      <div className="caption" aria-live="polite"><p>{done ? '床が、さっぱりした。' : robot ? '閉店。猫は施設へ戻った。\nロボットが、床を走り出した。' : `閉店。猫は施設へ戻った。\n${TOOLS[s.tool].name}で、床をなぞる。`}</p></div>
      {!done && <button className="link" onClick={all}>まとめて掃除する</button>}
    </div>
  )
}

function Morning({ s, held, setHeld, say, last, open, onPut, onShow }: { s: Loop; held: Held; setHeld: (h: Held) => void; say: string | null; last: Cat | null; open: () => void; onPut: (w: FurnitureId, c: number | null) => void; onShow: (c: Cat) => void }) {
  const glad = s.today.guests.filter((g) => happy(s, g)).length, odd = s.today.guests.find((g) => g.wish.k !== 'state' && !happy(s, g)), every = glad === s.today.guests.length
  const good = held && !isCat(held) ? held : null
  const { arrived } = s.today, cell = intake(s)
  return (
    <>
      <div className="brief" aria-live="polite">
        {say ? <p>{say}</p> : good ? <><p><strong>{GOODS[good].name}</strong>　置きたいマスに触れる。</p><p className="sigs">{fans(s, good)}</p></>
          : every ? <p>{s.day === 1 ? TEXT.first[2] : 'みんな、喜んでくれそう。'}</p>
            : s.day === 1 ? <p>{TEXT.first[outCount(s) ? 1 : 0]}</p>
              : last && s.cats[last] !== undefined ? <><p><strong>{CATS[last].name}</strong>　{CATS[last].note}。</p><p className="sigs">{shy(s, last) ? '今日は猫が多くて、休んでいる' : <>{lively(s, last) && <strong>元気いっぱい。二人まで</strong>}<StateTag kind={stateOf(s, last)} />{extraOf(s, last) && <><StateTag kind={extraOf(s, last)!} /><small>{GOODS[FAVOR[last].good].name}があるので</small></>}</>}</p></>
                : s.day === 2 ? <p>{TEXT.second}</p>
                  : s.day === 3 ? <p>{TEXT.third}</p>
                  : arrived ? <p>{TEXT.arrive}。<strong>{CATS[arrived].name}</strong>。{CATS[arrived].note}。</p>
                    : cell && cell.day - s.day === 2 ? <p>個室に、新しい猫がいる。<strong>{CATS[cell.cat].name}</strong>。検査をして、ここに慣れるのを待つ。</p>
                    : <p>{odd ? `${GUESTS[odd.id].name}は、${longWish(odd)}。` : '今日は、だれをカフェに出す？'}</p>}
      </div>
      {good ? (
        <div className="tools">
          {s.goods[good] !== null && <button onClick={() => { onPut(good, null); setHeld(null) }}>しまう</button>}
          <button className="link" onClick={() => setHeld(null)}>やめる</button>
        </div>
      ) : (
        <>
          <div className="tray" role="group" aria-label="猫と家具">
            {catsOf(s).map((c) => {
              const off = tired(s, c), state = stateOf(s, c), extra = extraOf(s, c), up = lively(s, c)
              return <button key={c} className={s.cats[c] ? 'out' : off ? 'off' : ''} aria-pressed={s.cats[c]} aria-disabled={off} aria-label={`${CATS[c].name}。${off ? '昨日カフェに出たので、今日はお休み' : `${STATES[state].cat}${extra ? `、${STATES[extra].cat}` : ''}${up ? '。元気いっぱい、二人まで' : ''}。カフェに出す`}`} onClick={() => onShow(c)}>
                {s.cats[c] ? <span className="here">カフェ</span> : up && <span className="here up">元気</span>}<Face cat={c} /><small>{CATS[c].name}</small>
                <small className={`stword st-${state}`}>{off ? 'お休み' : STATES[state].cat}</small>{extra && <small className={`stword st-${extra}`}>{STATES[extra].cat}</small>}</button>
            })}
            {cell && <button className="off" disabled aria-label={`${CATS[cell.cat].name}。個室で過ごしている`}><Face cat={cell.cat} /><small>{CATS[cell.cat].name}</small><small>個室</small></button>}
            {goodsOf(s).filter((f) => s.goods[f] === null).map((f) => <button key={f} onClick={() => setHeld(f)}><span className="new">家具</span><small>{GOODS[f].name}</small></button>)}
          </div>
          {s.day > 1 && <p className="soon"><span>明日</span>{s.plan.map((g) => <WishTag key={g.id} g={g} />)}</p>}
          <button className="primary" disabled={s.day === 1 && outCount(s) === 0} onClick={open}>店を開ける{outCount(s) === 0 && s.day > 1 && <small>だれも出さず、ガラス越しに会う日</small>}</button>
        </>
      )}
    </>
  )
}

const offerText = (s: Loop, o: Offer) => o === 'tool' ? { name: TOOLS[s.tool + (s.bought === 'tool' ? 0 : 1)].name, note: TOOLS[s.tool + (s.bought === 'tool' ? 0 : 1)].note }
  : o === 'room' ? { name: '席を増やす', note: s.bought === 'room' ? '明日から増える' : `猫は${SIZES[s.size + 1].cats}匹、家具は${SIZES[s.size + 1].goods}つまで${SIZES[s.size + 1].guests > SIZES[s.size].guests ? '。客も増える' : ''}` }
    : { name: GOODS[o].name, note: null }

function Evening({ s, act, next, replay }: { s: Loop; act: (a: Action) => void; next: () => void; replay: () => void }) {
  const r = s.result!
  /** 買い物の後、施設の猫に会いに行ったか */
  const [visit, setVisit] = useState(false)
  const ask = askOf(s)
  const coming = arrival(s, s.day + 1)
  const cell = comingOf(s), news = newsOf(s), rests = nightCats(s)
  if (ask) {
    const t = talkOf(ask.guest, ask.cat)
    const { name } = GUESTS[ask.guest], cat = CATS[ask.cat].name
    if (ask.formal) return (
      <>
        <h1>{cat}のトライアル、最後の日</h1>
        <div className="caption"><Face cat={ask.cat} /><p>{name}が、店に来た。「{cat}と、これからも一緒に暮らしたいです」</p></div>
        <button className="primary" onClick={() => act({ type: 'answer', yes: true })}>家族になってもらう</button>
        <button onClick={() => act({ type: 'answer', yes: false })}>トライアルを、もう少し続ける</button>
      </>
    )
    return (
      <>
        <h1>{name}と、{cat}</h1>
        <div className="caption"><Face cat={ask.cat} /><p>{ask.go ? `${name}が、閉店まで残っていた。「${cat}と、家族になりたいんです」` : `${name}は、${cat}のことを考えて来たという。`}</p></div>
        {ask.go && <p className="lead">家の話を聞いた。</p>}
        <p>{ask.go ? t.go : t.later}</p>
        {ask.go ? <><button className="primary" onClick={() => act({ type: 'answer', yes: true })}>トライアルを始める<small>まずは三日、{name}の家で過ごす</small></button><button onClick={() => act({ type: 'answer', yes: false })}>もう少し、待ってもらう</button></>
          : <button className="primary" onClick={() => act({ type: 'answer', yes: false })}>続ける</button>}
      </>
    )
  }
  const rank = rankOf(s.clean), was = rankOf(s.clean - r.shine), grew = rank > was
  const gone = s.homes.find((h) => h.day === s.day)
  const close = closeOf(s).find((x) => r.smiles.includes(x.guest))
  if (visit) return (
    <>
      <h1>{s.night ? `${CATS[s.night].name}のそばで` : '夜のひととき'}</h1>
      {rests.length === 0 ? <p>みんな、もう寝ている。</p>
        : s.night ? <div className="caption"><Face cat={s.night} /><p>{NIGHT[s.night]}<small className="aside">明日は、元気いっぱい。</small></p></div>
          : <><p>今日休んだ猫の、だれのそばにいる？<small className="aside">その猫は、明日は元気いっぱい。二人まで相手ができる。</small></p>
            <div className="tray" role="group" aria-label="そばにいる猫">{rests.map((c) => <button key={c} onClick={() => act({ type: 'night', cat: c })}><Face cat={c} /><small>{CATS[c].name}</small><small className={`stword st-${CATS[c].usual}`}>{STATES[CATS[c].usual].cat}</small></button>)}</div></>}
      <p className="soon"><span>明日</span>{s.plan.map((g) => <WishTag key={g.id} g={g} />)}</p>
      {(coming || cell?.day === s.day + 3) && <p>{coming ? <>明日、<strong>{CATS[coming].name}</strong>が仲間に入る。{CATS[coming].note}。</> : '明日、新しい猫が個室に入る。'}</p>}
      <div className="foot"><button className="primary" onClick={next}>次の朝へ</button></div>
    </>
  )
  return (
    <>
      <h1>{r.smiles.length === 0 ? TEXT.quiet : r.smiles.length === s.today.guests.length && r.smiles.length > 1 ? 'みんなが笑った' : `${r.smiles.length === 1 ? GUESTS[r.smiles[0]].name : `${r.smiles.length}人`}が笑った`}</h1>
      {s.day === MILESTONE && <p className="box">{TEXT.tenth}</p>}
      {gone && <p>{talkOf(gone.guest, gone.cat).after}</p>}
      {r.fresh.length > 0 && <ul className="fresh" aria-label="初めて見たしぐさ">{r.fresh.slice(0, 3).map((id) => <li key={id}><Face cat={entry(id).cat} /><p><small>{r.photos.includes(id) ? `${GUESTS[s.homes.find((h) => about(id, h.cat))!.guest].name}が見せてくれた写真` : '初めて見た'}</small>{entry(id).text}</p></li>)}{r.fresh.length > 3 && <li><p>ほかに{r.fresh.length - 3}つ、図鑑に載った。</p></li>}</ul>}
      {news && <div className="caption news"><Face cat={news.cat} /><p><small>{GUESTS[news.guest].name}の家の、{CATS[news.cat].name}</small>{news.text}</p></div>}
      {close && <p>{GUESTS[close.guest].name}は、{CATS[close.cat].name}に会いに来ているようだ。</p>}
      <p className="sum"><Icon name="coin" />今日の売上<strong>+{r.earned}枚</strong></p>
      {grew && <p className="cleannote grew"><strong>「{CLEAN[rank - 1].name}」</strong>と言われた。<strong className="gift">+{CLEAN.slice(was, rank).reduce((a, b) => a + b.gift, 0)}枚</strong></p>}
      <div className="shop" role="group" aria-label="今夜の買い物">
        {offers(s).map((o) => {
          const t = offerText(s, o), mine = s.bought === o
          return <button key={o} disabled={!canBuy(s, o)} className={mine ? 'mine' : ''} onClick={() => act({ type: 'buy', offer: o })}><span className="tagline"><strong>{t.name}</strong><small>{mine ? '買った' : `${priceOf(s, o)}枚`}</small></span><small>{t.note ?? fans(s, o as FurnitureId)}</small></button>
        })}
      </div>
      <button className="link" onClick={replay}>今日をもう一度見る</button>
      <div className="foot"><button className="primary" onClick={() => setVisit(true)}>施設の猫に会いに行く</button></div>
    </>
  )
}

function Pop({ close, children }: { close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} onClose={close}>{children}<button className="primary" onClick={() => ref.current?.close()}>閉じる</button></dialog>
}

function Book({ s }: { s: Loop }) {
  return (
    <>
      <h2 tabIndex={-1}>しぐさ図鑑</h2>
      {CAT_IDS.map((c) => {
        const met = s.cats[c] !== undefined || s.homes.some((h) => h.cat === c) || s.trials.some((h) => h.cat === c)
        const home = s.homes.find((h) => h.cat === c), trial = s.trials.find((h) => h.cat === c)
        return (
          <section key={c} className={met ? '' : 'unmet'}>
            <div className="cathead"><Face cat={c} /><div><h3>{met ? CATS[c].name : 'まだ会っていない猫'}</h3>{home && <small>{GUESTS[home.guest].name}の家族になった</small>}{trial && <small>{GUESTS[trial.guest].name}の家で、トライアル中</small>}</div></div>
            {met && <ul>{BOOK.filter((b) => b.cat === c).map((b) => <li key={b.id} className={s.found.includes(b.id) ? '' : 'yet'}>{s.found.includes(b.id) ? b.text : `？　${b.hint}`}</li>)}</ul>}
          </section>
        )
      })}
      {closeOf(s).length > 0 && <section><h3>縁</h3><ul>{closeOf(s).map((x) => <li key={x.guest + x.cat}>{GUESTS[x.guest].name}は、{CATS[x.cat].name}に会いに来ているようだ。</li>)}</ul></section>}
    </>
  )
}

function Help({ restart }: { restart: () => void }) {
  const [sure, setSure] = useState(false)
  return (
    <>
      <h2 tabIndex={-1}>遊び方</h2>
      <p><strong>お客さんに合う猫をカフェに出すと、喜ぶ。</strong>居場所は、猫が自分で決める。</p>
      <ul className="fits">{STATE_IDS.map((x) => <li key={x}><StateTag kind={x} text={STATES[x].guest} />人に、{STATES[x].cat}猫</li>)}</ul>
      <ul>
        <li>一匹が相手をするのは、一人。</li>
        <li>カフェに出た猫は、次の日は休む。寝顔は、ガラス越しに見てもらえる。</li>
        <li>二日続けて休むか、夜そばにいると、元気いっぱい。二人まで相手をする。</li>
        <li>好きな家具があると、もう一つの印が付く。</li>
        <li>新しい猫は、個室で二日過ごしてから仲間に入る。</li>
        <li>閉店後に床を掃くと、きれいな店として評判が上がる。</li>
        <li>同じ猫に何度も会いに来た人は、家族になりたいと言うことがある。家の話を聞き、三日のトライアルをしてから決める。</li>
      </ul>
      {sure ? <button onClick={restart}>記録を消して、1日目から始める</button> : <button className="link" onClick={() => setSure(true)}>最初からやり直す</button>}
    </>
  )
}
