import { Component, type ReactNode } from 'react'
import { clearGame } from '../game/save.ts'

/** 保存データの中身が壊れて表示できない時も、最初から始められるようにする */
export class Recover extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="page">
        <h1>続きを読み込めませんでした</h1>
        <p>記録が壊れているようです。最初から始められます。</p>
        <button className="primary" onClick={() => { clearGame(); this.setState({ failed: false }) }}>タイトルへ戻る</button>
      </main>
    )
  }
}
