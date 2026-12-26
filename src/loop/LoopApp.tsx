import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FurnitureId } from '../data/furniture.ts'
import { preloadArt } from '../ui/Art.tsx'
import { CatFigure } from '../ui/CatArt.tsx'
import { Icon } from '../ui/Icon.tsx'
import type { Free } from '../ui/World.tsx'
import { ARRIVALS, BALLS, BOND, CAT_IDS, CATS, GIVES, GOODS, GUESTS, MILESTONE, MOODS, SIGNAL_IDS, SIZES, TEXT, TOOLS, TREAT, type Cat, type Mood } from './data.ts'
import { arrival, askOf, ballOf, BOOK, canBuy, catsOf, entry, furOf, givesAt, goodsOf, isCat, laidCount, moodOf, newLoop, noticesOf, offers, outCount, priceOf, put, step as advance, talkOf, visitors, type Action, type Loop, type Offer, type Step } from './engine.ts'
import { loadLoop, saveLoop } from './save.ts'
import { fluffs, LoopWorld, SignalIcon, type Held } from './LoopWorld.tsx'

const Face = ({ cat }: { cat: Cat }) => <svg className="face" viewBox={cat === 'kohaku' || cat === 'hachi' ? '86 56 82 82' : '80 36 98 98'} aria-hidden="true"><CatFigure cat={cat} mood="normal" /></svg>
const MOOD_MARK: Record<Mood, string> = { plain: '', sleepy: 'ねむい', fidgety: 'そわそわ', chatty: 'おしゃべり' }
const fresh = () => newLoop((Date.now() % 1000000007) | 0)
const SPEED = { open: 750, cat: 850, smile: 800 }

export function LoopApp() {
  const [s, setS] = useState<Loop>(() => loadLoop() ?? fresh())
  const [held, setHeld] = useState<Held>(null)
  const [say, setSay] = useState<string | null>(null)
  /** 見ているつながりの番号。null は、見ていない時 */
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
    // つながるほど、少しずつ速くなる
    const wait = SPEED[steps[index].kind] * (fast ? .3 : Math.max(.55, 1 - steps[index].n * .06))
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
  const chain = now ? now.n : 0

  return (
    <div className="game loop">
      {free && <LoopWorld s={s} free={free} ready={ready} held={held} setHeld={(h) => { setHeld(h); setSay(null) }} onPut={onPut} step={now} playing={playing} sweeping={sweeping} swept={swept} setSwept={setSwept} tell={() => {}} />}
      <header className="hud">
        <div className="chip"><strong>{s.day}日目</strong></div>
        <div className="chip"><Icon name="coin" /><strong>{s.coins - (playing ? s.result!.earned : 0)}枚</strong></div>
        <button className="chip" onClick={() => setDialog('book')}><Icon name="book" /><strong>図鑑 {s.found.length - (playing ? s.result!.fresh.length : 0)}/{BOOK.length}</strong></button>
        <button className="chip" aria-label="遊び方" onClick={() => setDialog('help')}><strong>？</strong></button>
      </header>
      {chain > 1 && <div className="combo" key={`${now!.chain}-${chain}`} aria-hidden="true"><strong>{chain}</strong>つながり</div>}
      {sweeping && <div className="count" aria-hidden="true"><strong>{Math.round(s.result!.fur.reduce((a, t) => a + t.n, 0) * swept.size / Math.max(total, 1))}</strong>ふさ</div>}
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

const limit = (s: Loop, what: Cat | FurnitureId): string | null => isCat(what)
  ? s.cats[what] === null && outCount(s) >= SIZES[s.size].cats ? `店に出せるのは、${SIZES[s.size].cats}匹まで。` : null
  : s.goods[what] === null && laidCount(s) >= SIZES[s.size].goods ? `今の広さで置けるのは、${SIZES[s.size].goods}つまで。` : null

function Playing({ now, fast, setFast }: { now: Step; fast: boolean; setFast: (f: boolean) => void }) {
  return (
    <div className="playing">
      <div className="caption" aria-live="polite">
        {now.kind === 'cat' && <Face cat={now.cat} />}
        <p>{now.kind === 'open' ? <><strong>{GUESTS[now.guest].name}</strong>が来た。{GUESTS[now.guest].how}。</> : now.kind === 'cat' ? now.text : <><strong>{GUESTS[now.guest].name}</strong>が笑った。</>}</p>
      </div>
      <button className="link" onClick={() => setFast(!fast)}>{fast ? 'ゆっくり見る' : '早送り'}</button>
    </div>
  )
}

function Sweep({ s, done, all }: { s: Loop; done: boolean; all: () => void }) {
  const n = s.result!.fur.reduce((a, t) => a + t.n, 0)
  const robot = s.tool === TOOLS.length - 1
  return (
    <div className="playing">
      <div className="caption" aria-live="polite"><p>{done ? '床が、ぴかぴかになった。' : <>閉店。抜け毛が<strong>{n}ふさ</strong>。{robot ? 'ロボットが、走り出した。' : `${s.tool ? TOOLS[s.tool].name + 'で' : '指で'}なぞって、集める。`}</>}</p></div>
      {!done && <button className="link" onClick={all}>まとめて集める</button>}
    </div>
  )
}

function Morning({ s, held, setHeld, say, act, open, onPut }: { s: Loop; held: Held; setHeld: (h: Held) => void; say: string | null; act: (a: Action) => void; open: () => void; onPut: (w: Cat | FurnitureId, c: number | null) => void }) {
  const wish = s.today.wish ? entry(s.today.wish) : null
  const cat = held && isCat(held) ? held : null
  const good = held && !isCat(held) ? held : null
  const out = held && (cat ? s.cats[cat] : s.goods[good!]) != null
  return (
    <>
      <div className="brief" aria-live="polite">
        {say ? <p>{say}</p> : cat ? (
          <><p><strong>{CATS[cat].name}</strong>{MOOD_MARK[moodOf(s, cat)] && <span className="tag">{MOOD_MARK[moodOf(s, cat)]}</span>} {CATS[cat].note}。</p>
            <p className="sigs">気づく {noticesOf(s, cat).map((x) => <SignalIcon key={x} kind={x} />)}<span className="to">→</span>出す <SignalIcon kind={givesAt(s, cat, s.cats[cat] ?? null)} /></p></>
        ) : good ? (
          <><p><strong>{GOODS[good].name}</strong>　置きたいマスに触れる。</p><p className="sigs">猫が乗ると <SignalIcon kind={GIVES[good]} /></p></>
        ) : s.day === 1 ? <p>{TEXT.first[outCount(s) ? 1 : 0]}</p>
          : s.today.arrived ? <p>{TEXT.arrive}。<strong>{CATS[s.today.arrived].name}</strong>。{CATS[s.today.arrived].note}。</p>
            : wish ? <p><span className="tag">今日の願い</span> {CATS[wish.cat].name}が{wish.hint}、何をするか見たい。</p> : <p>猫か家具に触れて、置く。</p>}
      </div>
      {held ? (
        <div className="tools">
          {cat && s.treats > 0 && s.treated === null && <button onClick={() => act({ type: 'treat', cat })}>おやつをあげる<small>今日はなんにでも気づく。あと{s.treats}つ</small></button>}
          {out && <button onClick={() => { onPut(held, null); setHeld(null) }}>{cat ? '奥で休ませる' : 'しまう'}</button>}
          <button className="link" onClick={() => setHeld(null)}>やめる</button>
        </div>
      ) : (
        <>
          <div className="tray" role="group" aria-label="猫と家具">
            {catsOf(s).map((c) => <button key={c} className={s.cats[c] === null ? '' : 'out'} aria-label={`${CATS[c].name}。${s.cats[c] === null ? '奥にいる' : '店に出ている'}`} onClick={() => setHeld(c)}><Face cat={c} /><small>{s.treated === c ? 'おやつ' : MOOD_MARK[moodOf(s, c)] || CATS[c].name}</small></button>)}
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
        {ask.go ? <><button className="primary" onClick={() => act({ type: 'answer', yes: true })}>{CATS[ask.cat].name}を送り出す<small>{name}は、これからどんな様子にも笑う</small></button><button onClick={() => act({ type: 'answer', yes: false })}>もう少し、店にいてもらう</button></>
          : <button className="primary" onClick={() => act({ type: 'answer', yes: false })}>続ける</button>}
      </>
    )
  }
  const fur = r.fur.reduce((a, t) => a + t.n, 0), size = ballOf(furOf(s)), grew = size > ballOf(furOf(s) - fur)
  const gone = s.homes.find((h) => h.day === s.day)
  return (
    <>
      <h1>{r.best > 1 ? `いちばん長くて、${r.best}つながり` : TEXT.quiet}</h1>
      {s.day === MILESTONE && <p className="box">{TEXT.tenth}</p>}
      {gone && <p>{talkOf(gone.guest, gone.cat).after}</p>}
      {r.fresh.length > 0 && <ul className="fresh" aria-label="初めて見たしぐさ">{r.fresh.slice(0, 3).map((id) => <li key={id}><Face cat={entry(id).cat} /><p><small>{r.photos.includes(id) ? `${GUESTS[s.homes.find((h) => id.split(/[:>]/).includes(h.cat))!.guest].name}が見せてくれた写真` : '初めて見た'}</small>{entry(id).text}</p></li>)}{r.fresh.length > 3 && <li><p>ほかに{r.fresh.length - 3}つ、図鑑に載った。</p></li>}</ul>}
      <p className="sum"><Icon name="coin" />笑顔 {r.smiles}{r.fresh.length > 0 && `　新しいしぐさ ${r.fresh.length * 3}`}{r.wish && '　願い 6'}<strong>+{r.earned}枚</strong></p>
      {fur > 0 && <p className={grew ? 'ballnote grew' : 'ballnote'}>{grew ? <>毛玉が<strong>{BALLS[size - 1].name}</strong>の大きさになった！<strong className="gift">+{BALLS.slice(ballOf(furOf(s) - fur), size).reduce((a, b) => a + b.gift, 0)}枚</strong></> : <>毛玉 {furOf(s).toLocaleString()}ふさ{size < BALLS.length && <>。あと{(BALLS[size].at - furOf(s)).toLocaleString()}で、{BALLS[size].name}</>}</>}</p>}
      <div className="shop" role="group" aria-label="今夜の買い物">
        {offers(s).map((o) => {
          const t = offerText(s, o), mine = s.bought === o
          return <button key={o} disabled={!canBuy(s, o)} className={mine ? 'mine' : ''} onClick={() => act({ type: 'buy', offer: o })}><span className="tagline"><strong>{t.name}</strong><small>{mine ? '買った' : `${priceOf(s, o)}枚`}</small></span><small>{t.note ?? <>猫が乗ると <SignalIcon kind={GIVES[o as FurnitureId]} /></>}</small></button>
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
      {Object.keys(s.bonds).length > 0 && <section><h3>縁</h3><ul>{Object.entries(s.bonds).filter(([k]) => s.cats[k.split(':')[1] as Cat] !== undefined).map(([k, n]) => { const [g, c] = k.split(':'); return <li key={k}>{GUESTS[g as 'sakaki'].name}と{CATS[c as Cat].name}　{'●'.repeat(n)}{'○'.repeat(BOND - n)}</li> })}</ul></section>}
    </>
  )
}

function Help({ restart }: { restart: () => void }) {
  const [sure, setSure] = useState(false)
  return (
    <>
      <h2 tabIndex={-1}>遊び方</h2>
      <p>客が来ると、まわりのマスへ何かが伝わる。それに気づいた猫が動いて、また次へ伝える。</p>
      <p className="sigs">{SIGNAL_IDS.map((x) => <SignalIcon key={x} kind={x} />)}</p>
      <ul>
        <li>頭の上の大きな印は「出すもの」、下の小さな印は「気づくもの」。</li>
        <li>猫が出すものは、乗っている家具で変わる。{Object.values(MOODS).filter((m) => m.gives).map((m) => m.name).join('、')}の日は、気分のほうが勝つ。</li>
        <li>たくさんつながった後に客が笑うほど、売上が増える。</li>
        <li>長くつながるほど、抜け毛も増える。集めた毛は、敷物の上の毛玉になる。道具は夜に買える。</li>
        <li>同じ客を同じ猫が何度も笑わせると、縁が深まる。</li>
      </ul>
      {sure ? <button onClick={restart}>記録を消して、1日目から始める</button> : <button className="link" onClick={() => setSure(true)}>最初からやり直す</button>}
    </>
  )
}
