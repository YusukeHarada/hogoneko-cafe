import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { TAGLINE, TITLE } from '../data/texts.ts'
import type { GoodsId } from '../data/rooms.ts'
import { newGame, step } from '../game/engine.ts'
import { freeSlot, keyOf, lastSlot, listGames, readGame, saveGame, type Slot } from '../game/save.ts'
import type { Action, GameState } from '../game/state.ts'
import { isDays, type LaterStep } from '../game/chapters.ts'
import { LoopApp, preloadShelter } from '../loop/LoopApp.tsx'
import { LoopWorld } from '../loop/LoopWorld.tsx'
import { About } from './About.tsx'
import { preloadArt } from './Art.tsx'
import { ClueBook } from './ClueBook.tsx'
import { Home } from './Home.tsx'
import { Hud } from './Hud.tsx'
import { Plans } from './Plans.tsx'
import { SceneView } from './SceneView.tsx'
import { Saves, whereOf } from './Saves.tsx'
import { Sheet } from './Sheet.tsx'
import { useSettle } from './touch.ts'
import { viewOf, type Spot } from './view.ts'
import { World, type Free } from './World.tsx'

const SIDE = 900
/** 施設の中を見せる、語りの場面 */
const INSIDE: LaterStep[] = ['spring', 'bridge', 'autumn', 'finale']

const NONE: ReadonlySet<number> = new Set()

export function App() {
  /** 残っている記録と、いま遊んでいる（続きから遊ぶ）場所 */
  const [kept, setKept] = useState(listGames)
  const [slot, setSlot] = useState<Slot | null>(lastSlot)
  const [saved, setSaved] = useState<GameState | null>(() => kept.find((k) => k.slot === slot)?.game ?? null)
  const trouble = kept.find((k) => k.slot === slot)?.trouble ?? null
  /** 別の画面で、続きを遊んだ */
  const [elsewhere, setElsewhere] = useState(false)
  const [game, setGame] = useState<GameState | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [dialog, setDialog] = useState<'book' | 'plans' | 'about' | 'saves' | null>(null)
  const [spot, setSpot] = useState<Spot | null>(null)
  /** 相手の家で、手に持っている荷物 */
  const [held, setHeld] = useState<GoodsId | null>(null)
  const main = useRef<HTMLElement>(null)
  const playing = useRef(false)
  playing.current = game !== null
  const [free, setFree] = useState<Free | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => { if (game) setSaveFailed(!slot || !saveGame(game, slot)) }, [game, slot])

  /** 残っている記録を読み直して、表紙に出す */
  const look = (n: Slot | null = lastSlot()) => { const all = listGames(); setKept(all); setSlot(n); setSaved(all.find((k) => k.slot === n)?.game ?? null) }

  // 同じ記録を別の画面で進めたら、古い方で上書きしないように、表紙へ戻す。別の記録なら、そのまま遊べる
  useEffect(() => {
    const on = (e: StorageEvent) => { if (playing.current && slot && e.key !== keyOf(slot) && e.key !== null) return; if (playing.current) setElsewhere(true); look(playing.current ? slot : undefined); setGame(null) }
    addEventListener('storage', on)
    return () => removeEventListener('storage', on)
  }, [slot])

  // 世界が見える範囲。文章の面に隠れない所へ、カメラを寄せる
  useLayoutEffect(() => {
    const panel = main.current
    if (!panel) return
    const measure = () => {
      const r = panel.getBoundingClientRect()
      const side = innerWidth >= SIDE
      setFree({ left: 0, top: game ? 62 : 12, right: side ? r.left : innerWidth, bottom: side ? innerHeight - 12 : Math.max(r.top, 200) })
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(panel)
    addEventListener('resize', measure)
    return () => { watch.disconnect(); removeEventListener('resize', measure) }
  }, [game === null, game?.scene?.type === 'later' && isDays(game.scene.step)])
  // 施設の一日の間は、面を LoopApp が出す
  const days = game?.scene?.type === 'later' && isDays(game.scene.step)
  // 最初の1回は、カメラを動かさずに置く
  useEffect(() => { const t = setTimeout(() => setReady(true), 80); return () => clearTimeout(t) }, [])

  // 場面が変わったら先頭から読めるようにする
  const sc = game?.scene
  const place = !game ? 'title' : `${game.day}:${sc ? sc.type + ('step' in sc ? sc.step : '') + ('page' in sc ? sc.page : '')
    + ('index' in sc ? sc.index : '') + ('title' in sc ? sc.title : '') + ('stage' in sc ? sc.stage + sc.trial : '')
    + ('part' in sc ? `${sc.part}${sc.tries}` : '') + (sc.type === 'self' ? sc.answers.length : '') : 'home'}`
  useEffect(() => { setHeld(null); main.current?.focus({ preventScroll: true }) }, [place])

  const calm = useSettle(`${place}${JSON.stringify(spot)}${game?.nightsLeft}${sc?.type === 'interview' ? game!.interviews[sc.applicant].asked.length : ''}${sc && 'showing' in sc ? sc.showing + sc.turns.length : ''}`)

  const begin = (n: Slot, g: GameState) => { setElsewhere(false); setConfirming(false); setDialog(null); setSpot(null); setSlot(n); setSaved(g); setGame(g) }
  /** 空いている場所で、新しく始める。前の記録は残る */
  const start = () => {
    const to = freeSlot()
    // 残せない環境では、いま手元にある記録が消えるので、先に確かめる
    if (saveFailed && (game ?? saved) && !confirming) { setSaved(game ?? saved); setGame(null); setConfirming(true) }
    else if (to) begin(to, newGame(Math.floor(Math.random() * 1e9)))
    else { if (game) toTitle(); setDialog('saves') }
  }
  const act = (a: Action) => setGame((g) => (g ? step(g, a) : g))
  const toTitle = () => { setKept(listGames()); setSaved(game); setSpot(null); setGame(null) }

  const blank = useMemo(() => newGame(), [])
  const shown = game ?? saved ?? blank
  const atHome = game !== null && !game.scene
  const inside = game?.later && sc?.type === 'later' && INSIDE.includes(sc.step) ? game.later.shelter : null
  // 遊び始めたら、場面が変わった時に絵が遅れて出ないよう、先に読んでおく。表紙を見ているだけの間と、施設の一日の間は読まない
  const early = game !== null && !days && !inside
  useEffect(() => { if (!early) return; const t = setTimeout(preloadArt, 1200); return () => clearTimeout(t) }, [early])
  // 施設の絵は、第2章に入る前に読んでおく
  useEffect(() => { if (inside) preloadShelter(inside) }, [inside])
  const view = viewOf(shown, { title: !game, spot })

  const books = <>
    {!game && dialog === 'about' && <About close={() => setDialog(null)} />}
    {!game && dialog === 'saves' && <Saves list={kept} last={slot} open={(n) => { const g = readGame(n).game; if (g) begin(n, g); else look() }} look={() => look()} close={() => setDialog(null)} />}
    {game && dialog === 'book' && <ClueBook s={game} close={() => setDialog(null)} />}
    {game && dialog === 'plans' && <Plans s={game} close={() => setDialog(null)} />}
  </>
  if (days) return <><LoopApp s={game.later!.shelter} act={(a) => act({ type: 'shelter', do: a })} leave={() => act({ type: 'next' })} openBook={() => setDialog('book')} toTitle={toTitle} failed={saveFailed} />{books}</>

  return (
    <div className="game">
      {free && inside && <LoopWorld s={inside} free={free} ready={ready} focus={null} room={false} onSpot={null} step={null} beat={0} sweeping={false} swept={NONE} setSwept={() => {}} />}
      {free && !inside && <World held={held} onPut={(goods, at) => { act({ type: 'put', goods, spot: at }); setHeld(null) }} s={shown} view={view} free={free} ready={ready} selected={atHome ? spot : null} onSelect={atHome ? setSpot : undefined}
        onPlace={(item, cell) => { act({ type: 'decorate', item, cell }); setSpot({ kind: 'decor', held: null, last: item }) }} />}
      {game && <Hud s={game} />}
      {game && !game.epilogue && <div key={game.day} className="dayturn" aria-hidden="true"><span>{game.day}日目</span></div>}
      <main className="panel" ref={main} tabIndex={-1} onClickCapture={calm}>
        {!game ? (
          <Sheet>
            <h1 className="logo">{TITLE}</h1>
            <p>{TAGLINE}</p>
            {confirming ? (
              <>
                <p>この環境では記録を残せません。最初から始めると、今の続きは遊べなくなります。</p>
                <button onClick={start}>最初から始める</button>
                <button onClick={() => setConfirming(false)}>やめておく</button>
              </>
            ) : (
              <>
                {elsewhere && <p className="note">別の画面で、続きが進んでいます。ここからは、新しい方の続きを遊べます。</p>}
                {trouble === 'part' && <p className="note">施設の記録を読めなかったので、第1章の結果を残して、第2章の初めから続けます。</p>}
                {trouble === 'all' && !saved && <p className="note">前の記録を、読めませんでした。その記録は残したまま、新しく始められます。</p>}
                {saved && <button className="primary" onClick={() => begin(slot ?? 1, (slot && readGame(slot).game) || saved)}>続きから<small>{whereOf(saved)}</small></button>}
                <button className={saved ? '' : 'primary'} onClick={start}>{kept.length > 0 ? '新しく始める' : 'はじめる'}{kept.length > 0 && <small>前の記録は、残る</small>}</button>
                {kept.length > 0 && <button onClick={() => setDialog('saves')}>記録を選ぶ<small>{kept.length}つ残っている。写して、分けておくこともできる</small></button>}
                <button className="link" onClick={() => setDialog('about')}>このゲームについて</button>
              </>
            )}
          </Sheet>
        ) : (
          <>
            {saveFailed && <p className="warn">この環境では途中の記録を残せません。閉じると最初からになります。</p>}
            {game.scene
              ? <Sheet key={place} openBook={game.scene.type === 'intro' ? undefined : () => setDialog('book')}><SceneView s={game} act={act} restart={start} held={held} setHeld={setHeld} /></Sheet>
              : <Home s={game} act={act} spot={spot} setSpot={setSpot} openBook={() => setDialog('book')} openPlans={() => setDialog('plans')} toTitle={toTitle} />}
          </>
        )}
      </main>
      {books}
    </div>
  )
}
