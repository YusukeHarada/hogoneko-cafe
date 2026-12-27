/** 単位は万円。遊びのための仮の値で、現実の相場ではない。goal は施設をつくるお金で、その先に残った分は、第2章の施設の、最初のお金になる */
export const MONEY = {
  start: 230,
  goal: 200,
  living: -20,
  surgery: -3,
  retest: -10,
  formal: 2,
  keepPerCat: -2,
  selfAdopt: -10,
  rescue: -2,
} as const

/** 猫の医療の支払い。施設をつくる時に、助成金で戻る。治療をした人ほど、始まりが苦しくなることはない */
export const MEDICAL = { retest: 'すみの再検査と薬', surgery: 'こはくの手術', rescue: '新しい猫の受け入れ', check: 'キジトラの受診' } as const
