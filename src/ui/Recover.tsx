import { Component, type ReactNode } from 'react'
import { clearGame, keepAside } from '../game/save.ts'

/** 保存データの中身が壊れて表示できない時も、最初から始められるようにする */
export class Recover extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="page">
        <h1>続きを読み込めませんでした</h1>
        <p>画面を出す時に、問題が起きました。もう一度読み込むと、直ることがあります。</p>
        <button className="primary" onClick={() => location.reload()}>もう一度読み込む</button>
        <button onClick={() => { keepAside(); clearGame(); this.setState({ failed: false }) }}>最初から始める<small>今の記録は、消える</small></button>
      </main>
    )
  }
}
