import { Component, type ReactNode } from 'react'
import { leaveGame } from '../game/save.ts'

/** 記録の中身が壊れて表示できない時も、ほかの記録や、新しい記録で遊べるようにする */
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
        <button onClick={() => { leaveGame(); this.setState({ failed: false }) }}>この記録を閉じて、表紙へ<small>記録は残る。ほかの記録を選ぶか、新しく始められる</small></button>
      </main>
    )
  }
}
