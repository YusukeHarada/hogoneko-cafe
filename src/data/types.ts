export type CatId = 'mugi' | 'sumi' | 'kohaku'
export type ApplicantId = 'miura' | 'saeki' | 'mizuno' | 'noda' | 'kataoka'
export type TopicId = 'absent' | 'home' | 'household' | 'cost' | 'contact' | 'future'
export type CareAct = 'wait' | 'reach' | 'watch'
/** 考える時に使う猫の札。癖3つと書類 */
export type CardId = CareAct | 'paper'
export type ItemId = 'blanket' | 'scratcher' | 'box'
/** 保護依頼への答え。noda と kataoka は、返事を待ってもらっている家に声をかけた時 */
export type RescueChoice = 'accept' | 'wait' | 'foster' | 'noda' | 'kataoka'

export interface Concern {
  topic: TopicId
  label: string
  /** 条件の名前。null は「整えられない」 */
  condition: string | null
  /** 2匹で迎える条件の、もう1匹 */
  pairWith?: CatId
  /** この心配ごとに気づける猫の札 */
  cards: readonly CardId[]
  /** 気づいた時の言葉（下書き） */
  insight: string
  /** 振り返りで使う、条件を付けた時の言い方（下書き） */
  done: string | null
  /** 報告で明らかになる時の言葉（下書き） */
  report: string
  /** 残ったまま正式譲渡になった時のお便り（下書き） */
  ongoing: string
  /** 戻った時に手がかり帳へ加わる言葉（下書き） */
  clue: string
}

export interface Match {
  concerns: Concern[]
  /** 心配ごとが残らなかった時のお便り（下書き）。整えられない心配がある組は null */
  settled: string | null
  /** 癖が新しい家でどうなったか（下書き） */
  habit: string
}
