import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FurnitureId } from '../data/furniture.ts'
import { preloadArt } from '../ui/Art.tsx'
import { CatFigure } from '../ui/CatArt.tsx'
import { Icon } from '../ui/Icon.tsx'
import type { Free } from '../ui/World.tsx'
import { ARRIVALS, CAT_IDS, CATS, CLEAN, GOODS, GUESTS, MILESTONE, SEATS, SIZES, STATE_IDS, STATES, TEXT, TOOLS, TREAT, TURNS, type Cat } from './data.ts'
import { arrival, askOf, BOOK, canBuy, catsOf, closeOf, entry, goodsOf, happy, isCat, laidCount, newLoop, offers, outCount, priceOf, put, rankOf, shy, stateOf, step as advance, talkOf, visitors, type Action, type Loop, type Offer, type Seat, type Step } from './engine.ts'
import { loadLoop, saveLoop } from './save.ts'
import { fluffs, LoopWorld, StateTag, wishText, type Held } from './LoopWorld.tsx'

const Face = ({ cat }: { cat: Cat }) => <svg className="face" viewBox={cat === 'kohaku' || cat === 'hachi' ? '86 56 82 82' : '80 36 98 98'} aria-hidden="true"><CatFigure cat={cat} mood="normal" /></svg>
const fresh = () => newLoop((Date.now() % 1000000007) | 0)
const SPEED = { open: 1000, cat: 1500, smile: 900, idle: 1100 }

export function LoopApp() {
  const [s, setS] = useState<Loop>(() => loadLoop() ?? fresh())
  const [held, setHeld] = useState<Held>(null)
  const [say, setSay] = useState<string | null>(null)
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
  useEffect(() => { const t = setTimeout(() => setReady(true), 80); const u = setTimeout(preloadArt, 900); return () => { clearTimeout(t); clearTimeout(u) } }, [])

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
  const onPut = (what: Cat | FurnitureId, cell: number | null) => {
    const next = put(s, what, cell)
    if (next) { setS(next); setSay(null) } else setSay(limit(s, what))
  }
  const open = () => { setHeld(null); setSay(null); setFast(false); setSwept(new Set()); setIndex(0); act({ type: 'open' }) }
  const nextDay = () => { setIndex(null); setHeld(null); setSay(null); act({ type: 'next' }) }

  return (
    <div className="game loop">
      {free && <LoopWorld s={s} free={free} ready={ready} held={held} setHeld={(h) => { setHeld(h); setSay(null) }} onPut={onPut} step={now} playing={playing} beat={index ?? 0} sweeping={sweeping} swept={swept} setSwept={setSwept} tell={() => {}} />}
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
            : s.phase === 'morning' ? <Morning s={s} held={held} setHeld={setHeld} say={say} act={act} open={open} onPut={onPut} />
              : sweeping ? <Sweep s={s} done={swept.size >= total} all={() => setSwept(new Set(Array.from({ length: total }, (_, i) => i)))} />
              : <Evening s={s} act={act} next={nextDay} replay={() => { setFast(false); setIndex(0) }} />}
        </div></div>
      </main>
      {dialog && <Pop close={() => setDialog(null)}>{dialog === 'book' ? <Book s={s} /> : <Help restart={() => { setS(fresh()); setIndex(null); setHeld(null); setDialog(null) }} />}</Pop>}
    </div>
  )
}

const turnText = (f: FurnitureId) => `猫が${SEATS.includes(f) ? '乗る' : 'そばにいる'}と、${STATES[TURNS[f]].become}`
/** 絵だけでは伝わりにくい望みを、一文で言う */
const longWish = ({ wish: w }: Pick<Seat, 'wish'>) => (w.k === 'place' ? `${wishText({ wish: w })}を見たい` : w.k === 'two' ? '二匹一緒の所を見たい' : w.k === 'cat' ? `${CATS[w.cat].name}に会いたい` : 'どの猫にも会いたい')
const limit = (s: Loop, what: Cat | FurnitureId): string | null => isCat(what)
  ? s.cats[what] === null && outCount(s) >= SIZES[s.size].cats ? `店に出せるのは、${SIZES[s.size].cats}匹まで。` : null
  : s.goods[what] === null && laidCount(s) >= SIZES[s.size].goods ? `今の広さで置けるのは、${SIZES[s.size].goods}つまで。` : null

function Playing({ now, fast, setFast }: { now: Step; fast: boolean; setFast: (f: boolean) => void }) {
  return (
    <div className="playing">
      <div className="caption" aria-live="polite">
        {now.kind === 'cat' && <Face cat={now.cat} />}
        <p>{now.kind === 'cat' ? now.text : now.kind === 'idle' ? GUESTS[now.guest].idle : <><strong>{GUESTS[now.guest].name}</strong>が{now.kind === 'open' ? '来た' : '笑った'}。</>}</p>
      </div>
      <button className="link" onClick={() => setFast(!fast)}>{fast ? 'ゆっくり見る' : '早送り'}</button>
    </div>
  )
}

function Sweep({ s, done, all }: { s: Loop; done: boolean; all: () => void }) {
  const robot = s.tool === TOOLS.length - 1
  return (
    <div className="playing">
      <div className="caption" aria-live="polite"><p>{done ? '床が、さっぱりした。' : robot ? '閉店。ロボットが、床を走り出した。' : `閉店。${TOOLS[s.tool].name}で、床をなぞって掃除する。`}</p></div>
      {!done && <button className="link" onClick={all}>まとめて掃除する</button>}
    </div>
  )
}

function Morning({ s, held, setHeld, say, act, open, onPut }: { s: Loop; held: Held; setHeld: (h: Held) => void; say: string | null; act: (a: Action) => void; open: () => void; onPut: (w: Cat | FurnitureId, c: number | null) => void }) {
  const glad = s.today.guests.filter((g) => happy(s, g)).length, odd = s.today.guests.find((g) => g.wish.k !== 'state' && !happy(s, g)), every = glad === s.today.guests.length
  const cat = held && isCat(held) ? held : null
  const good = held && !isCat(held) ? held : null
  const out = held && (cat ? s.cats[cat] : s.goods[good!]) != null
  return (
    <>
      <div className="brief" aria-live="polite">
        {say ? <p>{say}</p> : cat ? (
          <><p><strong>{CATS[cat].name}</strong>　{CATS[cat].note}。</p><p className="sigs">今日は <StateTag kind={stateOf(s, cat)} />{shy(s, cat) && '　猫が隣にいて、ひとりになりたい'}</p></>
        ) : good ? (
          <><p><strong>{GOODS[good].name}</strong>　置きたいマスに触れる。</p><p className="sigs">{turnText(good)}</p></>
        ) : s.day === 1 ? <p>{TEXT.first[every ? 2 : outCount(s) ? 1 : 0]}</p>
          : s.today.arrived && s.cats[s.today.arrived] === null ? <p>{TEXT.arrive}。<strong>{CATS[s.today.arrived].name}</strong>。{CATS[s.today.arrived].note}。</p>
            : <p>{odd ? `${GUESTS[odd.id].name}は、${longWish(odd)}。` : every ? 'みんな、喜んでくれそう。' : glad ? `${glad}人が、喜んでくれそう。` : s.day === 2 ? TEXT.second : 'お客さんの隣に、合う猫を置く。'}</p>}
      </div>
      {held ? (
        <div className="tools">
          {cat && s.treats > 0 && s.treated === null && <button onClick={() => act({ type: 'treat', cat })}>おやつをあげる<small>今日はだれとでも合う。あと{s.treats}つ</small></button>}
          {out && <button onClick={() => { onPut(held, null); setHeld(null) }}>{cat ? '奥で休ませる' : 'しまう'}</button>}
          <button className="link" onClick={() => setHeld(null)}>やめる</button>
        </div>
      ) : (
        <>
          <div className="tray" role="group" aria-label="猫と家具">
            {catsOf(s).map((c) => <button key={c} className={s.cats[c] === null ? '' : 'out'} aria-label={`${CATS[c].name}。${STATES[stateOf(s, c)].cat}。${s.cats[c] === null ? '奥にいる' : '店に出ている'}`} onClick={() => setHeld(c)}><Face cat={c} /><small>{CATS[c].name}</small><small className={`stword st-${stateOf(s, c)}`}>{s.treated === c ? 'だれとでも' : STATES[stateOf(s, c)].cat}</small></button>)}
            {goodsOf(s).filter((f) => s.goods[f] === null).map((f) => <button key={f} onClick={() => setHeld(f)}><span className="new">家具</span><small>{GOODS[f].name}</small></button>)}
          </div>
          <button className="primary" disabled={outCount(s) === 0} onClick={open}>店を開ける</button>
        </>
      )}
    </>
  )
}

const offerText = (s: Loop, o: Offer) => o === 'tool' ? { name: TOOLS[s.tool + (s.bought === 'tool' ? 0 : 1)].name, note: TOOLS[s.tool + (s.bought === 'tool' ? 0 : 1)].note }
  : o === 'treat' ? { name: TREAT.name, note: TREAT.note }
  : o === 'room' ? { name: '店を広げる', note: s.bought === 'room' ? '明日から広くなる' : `マスが2つ増え、猫は${SIZES[s.size + 1].cats}匹まで${SIZES[s.size + 1].guests > SIZES[s.size].guests ? '。客も増える' : ''}` }
    : { name: GOODS[o].name, note: null }

function Evening({ s, act, next, replay }: { s: Loop; act: (a: Action) => void; next: () => void; replay: () => void }) {
  const r = s.result!
  const ask = askOf(s)
  const coming = arrival(s, s.day + 1)
  const names = visitors(s, s.day + 1).map((g) => GUESTS[g].name)
  const wait = ARRIVALS[s.arrivals]
  if (ask) {
    const t = talkOf(ask.guest, ask.cat)
    const { name } = GUESTS[ask.guest]
    return (
      <>
        <h1>{name}と、{CATS[ask.cat].name}</h1>
        <div className="caption"><Face cat={ask.cat} /><p>{ask.go ? `${name}が、閉店まで残っていた。「${CATS[ask.cat].name}と、家族になりたいんです」` : `${name}は、${CATS[ask.cat].name}のことを考えて来たという。`}</p></div>
        <p>{ask.go ? t.go : t.later}</p>
        {ask.go ? <><button className="primary" onClick={() => act({ type: 'answer', yes: true })}>{CATS[ask.cat].name}を送り出す<small>{name}は、これからどの猫にも笑う</small></button><button onClick={() => act({ type: 'answer', yes: false })}>もう少し、店にいてもらう</button></>
          : <button className="primary" onClick={() => act({ type: 'answer', yes: false })}>続ける</button>}
      </>
    )
  }
  const rank = rankOf(s.clean), was = rankOf(s.clean - r.shine), grew = rank > was
  const gone = s.homes.find((h) => h.day === s.day)
  const close = closeOf(s).find((x) => r.smiles.includes(x.guest))
  return (
    <>
      <h1>{r.smiles.length === 0 ? TEXT.quiet : r.smiles.length === s.today.guests.length && r.smiles.length > 1 ? 'みんなが笑った' : `${r.smiles.length === 1 ? GUESTS[r.smiles[0]].name : `${r.smiles.length}人`}が笑った`}</h1>
      {s.day === MILESTONE && <p className="box">{TEXT.tenth}</p>}
      {gone && <p>{talkOf(gone.guest, gone.cat).after}</p>}
      {r.fresh.length > 0 && <ul className="fresh" aria-label="初めて見たしぐさ">{r.fresh.slice(0, 3).map((id) => <li key={id}><Face cat={entry(id).cat} /><p><small>{r.photos.includes(id) ? `${GUESTS[s.homes.find((h) => id.split(/[:>]/).includes(h.cat))!.guest].name}が見せてくれた写真` : '初めて見た'}</small>{entry(id).text}</p></li>)}{r.fresh.length > 3 && <li><p>ほかに{r.fresh.length - 3}つ、図鑑に載った。</p></li>}</ul>}
      {close && <p>{GUESTS[close.guest].name}は、{CATS[close.cat].name}に会いに来ているようだ。</p>}
      <p className="sum"><Icon name="coin" />今日の売上<strong>+{r.earned}枚</strong></p>
      {grew && <p className="cleannote grew"><strong>「{CLEAN[rank - 1].name}」</strong>と言われた。<strong className="gift">+{CLEAN.slice(was, rank).reduce((a, b) => a + b.gift, 0)}枚</strong></p>}
      <div className="shop" role="group" aria-label="今夜の買い物">
        {offers(s).map((o) => {
          const t = offerText(s, o), mine = s.bought === o
          return <button key={o} disabled={!canBuy(s, o)} className={mine ? 'mine' : ''} onClick={() => act({ type: 'buy', offer: o })}><span className="tagline"><strong>{t.name}</strong><small>{mine ? '買った' : `${priceOf(s, o)}枚`}</small></span><small>{t.note ?? turnText(o as FurnitureId)}</small></button>
        })}
      </div>
      <p className="tomorrow"><span className="tag">明日</span> {coming ? <><strong>新しい猫が来る。</strong>{CATS[coming].note}らしい。</> : <>{names.join('、')}が来る。{wait !== undefined && `新しい猫は、${wait - s.day}日後。`}</>}</p>
      <button className="link" onClick={replay}>今日をもう一度見る</button>
      <div className="foot"><button className="primary" onClick={next}>次の朝へ</button></div>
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
        const met = s.cats[c] !== undefined || s.homes.some((h) => h.cat === c)
        const home = s.homes.find((h) => h.cat === c)
        return (
          <section key={c} className={met ? '' : 'unmet'}>
            <div className="cathead"><Face cat={c} /><div><h3>{met ? CATS[c].name : 'まだ会っていない猫'}</h3>{home && <small>{GUESTS[home.guest].name}の家族になった</small>}</div></div>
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
      <p><strong>お客さんの隣に、合う猫を置くと、喜ぶ。</strong>斜めも隣。</p>
      <ul className="fits">{STATE_IDS.map((x) => <li key={x}><StateTag kind={x} text={STATES[x].guest} />人に、{STATES[x].cat}猫</li>)}</ul>
      <ul>
        <li>猫の様子は、日によって変わる。家具に乗せても変わる。</li>
        <li>閉店後に床を掃くと、きれいな店として評判が上がる。</li>
        <li>同じ猫に何度も会いに来た人は、家族になりたいと言うことがある。</li>
      </ul>
      {sure ? <button onClick={restart}>記録を消して、1日目から始める</button> : <button className="link" onClick={() => setSure(true)}>最初からやり直す</button>}
    </>
  )
}
