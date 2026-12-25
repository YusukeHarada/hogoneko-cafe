import { useEffect, useRef, useState } from 'react'
import { MONEY } from '../data/money.ts'
import { TAGLINE, TITLE } from '../data/texts.ts'
import { money, newGame, step } from '../game/engine.ts'
import { clearGame, loadGame, saveGame } from '../game/save.ts'
import type { Action, GameState } from '../game/state.ts'
import { CatStage } from './CatArt.tsx'
import { ClueBook } from './ClueBook.tsx'
import { Home } from './Home.tsx'
import { SceneView } from './SceneView.tsx'

export function App() {
  const [saved, setSaved] = useState<GameState | null>(loadGame)
  const [game, setGame] = useState<GameState | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [book, setBook] = useState(false)
  const main = useRef<HTMLElement>(null)

  useEffect(() => { if (game) setSaveFailed(!saveGame(game)) }, [game])

  // 場面が変わったら先頭から読めるようにする
  const sc = game?.scene
  const place = !game ? 'title' : `${game.day}:${sc ? sc.type + ('step' in sc ? sc.step : '') + ('page' in sc ? sc.page : '')
    + ('index' in sc ? sc.index : '') + ('title' in sc ? sc.title : '') + ('stage' in sc ? sc.stage + sc.trial : '')
    + (sc.type === 'self' ? sc.answers.length : '') : 'home'}`
  useEffect(() => { window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }) }, [place])

  const start = () => { setConfirming(false); setGame(newGame()) }

  if (!game) {
    return (
      <main className="page title" ref={main} tabIndex={-1}>
        <CatStage cats={[{ cat: 'mugi', mood: 'normal', gesture: 'still', prop: 'room' }, { cat: 'sumi', mood: 'relaxed', gesture: 'still', prop: 'room' }, { cat: 'kohaku', mood: 'normal', gesture: 'still', prop: 'room' }]} />
        <h1>{TITLE}</h1>
        <p>{TAGLINE}</p>
        {confirming ? (
          <div className="box">
            <p>途中の記録があります。最初から始めると、その記録は消えます。</p>
            <button onClick={start}>最初から始める</button>
            <button onClick={() => setConfirming(false)}>やめておく</button>
          </div>
        ) : (
          <>
            {saved && <button className="primary" onClick={() => setGame(saved)}>続きから</button>}
            <button className={saved ? '' : 'primary'} onClick={() => (saved ? setConfirming(true) : start())}>はじめる</button>
          </>
        )}
      </main>
    )
  }

  const act = (a: Action) => setGame((g) => (g ? step(g, a) : g))
  const toTitle = () => { setSaved(game); setGame(null) }
  const restart = () => { clearGame(); setSaved(null); setGame(null) }

  return (
    <>
      <header>
        <div className="status">
          <strong>{game.epilogue ? '約90日後' : `${game.day}日目`}</strong>
          <span>貯金 {money(game)}万円</span>
          <small>開店に必要 {MONEY.goal}万円</small>
        </div>
        <button className="small" onClick={() => setBook(true)}>手がかり帳</button>
      </header>
      <main className="page" ref={main} tabIndex={-1}>
        {saveFailed && <p className="warn">この環境では途中の記録を残せません。閉じると最初からになります。</p>}
        {game.scene
          ? <SceneView key={place} s={game} act={act} restart={restart} />
          : <Home s={game} act={act} toTitle={toTitle} />}
      </main>
      {book && <ClueBook s={game} close={() => setBook(false)} />}
    </>
  )
}
