import { describe, expect, it } from 'vitest'
import { APPLICANT_IDS } from '../src/data/applicants.ts'
import { CAT_IDS } from '../src/data/cats.ts'
import { MATCHES } from '../src/data/matches.ts'
import type { ApplicantId, CatId, TopicId } from '../src/data/types.ts'
import { canOpen, conditionAvailable, hasRoom, moneyAtDay30, occupancy, outcomeOf, remainingConcerns, revealedConcern } from '../src/game/rules.ts'

describe('9章の検算表', () => {
  it.each([
    ['再検査なし、3匹とも残る', false, 0, 3, 0, 201],
    ['再検査なし、3匹とも譲渡', false, 3, 0, 0, 213],
    ['再検査あり、3匹とも譲渡', true, 3, 0, 0, 203],
    ['再検査あり、2匹譲渡、1匹残る', true, 2, 1, 0, 199],
    ['再検査なし、1匹引き取り、2匹譲渡', false, 2, 0, 1, 201],
    ['再検査あり、1匹引き取り、2匹譲渡', true, 2, 0, 1, 191],
  ])('%s', (_n, retest, formal, kept, self, expected) => {
    expect(moneyAtDay30({ retest, formal, kept, self })).toBe(expected)
  })
  it('200ちょうどで開店できる', () => {
    expect([199, 200].map(canOpen)).toEqual([false, true])
  })
})

// 仕様書6章の表をそのまま写したもの
type Row = [ApplicantId, CatId, TopicId, string | null, TopicId | null, string | null]
const TABLE: Row[] = [
  ['miura', 'mugi', 'contact', '触り方を約束する', 'home', '玄関前に柵を付ける'],
  ['miura', 'kohaku', 'contact', '手で遊ばせない約束', 'home', '玄関前に柵を付ける'],
  ['miura', 'sumi', 'household', null, 'home', '玄関前に柵を付ける'],
  ['saeki', 'mugi', 'absent', 'こはくと2匹で迎える', 'future', '引受先を決める'],
  ['saeki', 'kohaku', 'absent', 'むぎと2匹で迎える', 'future', '引受先を決める'],
  ['saeki', 'sumi', 'cost', '通院日の計画を立てる', 'future', '引受先を決める'],
  ['mizuno', 'mugi', 'contact', '仕事部屋に入れる', null, null],
  ['mizuno', 'kohaku', 'contact', null, 'home', '上下に動ける場所を作る'],
  ['mizuno', 'sumi', 'home', '隠れ場所を作る', null, null],
  ['noda', 'mugi', 'home', '脱走対策を一緒に行う', 'future', '娘さんに引受先を頼む'],
  ['noda', 'kohaku', 'household', null, 'future', '娘さんに引受先を頼む'],
  ['noda', 'sumi', 'cost', '往診と送迎を手配する', 'future', '娘さんに引受先を頼む'],
  ['kataoka', 'mugi', 'household', '部屋を分けて段階的に対面', 'contact', '触り方を約束する'],
  ['kataoka', 'kohaku', 'household', null, 'contact', '手で遊ばせない約束'],
  ['kataoka', 'sumi', 'household', '部屋を分けて段階的に対面', 'home', '隠れ場所を作る'],
]

describe('15通りの組み合わせ', () => {
  it('表は全組み合わせを網羅している', () => {
    expect(new Set(TABLE.map((r) => r[0] + r[1])).size).toBe(APPLICANT_IDS.length * CAT_IDS.length)
  })
  it.each(TABLE)('%s × %s', (a, c, t1, c1, t2, c2) => {
    const expected = [[t1, c1], ...(t2 ? [[t2, c2]] : [])]
    expect(MATCHES[a][c].concerns.map((x) => [x.topic, x.condition])).toEqual(expected)

    const count = (conds: TopicId[]) => remainingConcerns(a, c, conds, true).count
    const topics = expected.map((e) => e[0] as TopicId)
    const fixed1 = c1 ? 1 : 0
    const fixed2 = c2 ? 1 : 0
    expect(count([])).toBe(expected.length)
    expect(count([t1])).toBe(expected.length - fixed1)
    if (t2) expect(count([t2])).toBe(expected.length - fixed2)
    expect(count(topics)).toBe(expected.length - fixed1 - fixed2)

    // 病状が分からないのは、すみだけ
    expect(remainingConcerns(a, c, topics, false).count - count(topics)).toBe(c === 'sumi' ? 1 : 0)
    // 全部整えられる組だけが、落ち着いたお便りを持つ
    expect(MATCHES[a][c].settled !== null).toBe(count(topics) === 0)
  })
  it('残りの数で結果が決まる', () => {
    expect([0, 1, 2, 3].map(outcomeOf)).toEqual(['calm', 'uneasy', 'return', 'return'])
  })
})

describe('2匹で迎える条件と定員', () => {
  const absent = MATCHES.saeki.kohaku.concerns[0]
  it('もう1匹が家にいる時だけ選べる', () => {
    expect(conditionAvailable(absent, { mugi: 'home', sumi: 'home', kohaku: 'home' })).toBe(true)
    expect(conditionAvailable(absent, { mugi: 'trial', sumi: 'home', kohaku: 'home' })).toBe(false)
  })
  it('報告では、整えられる心配ごとを優先して見せる', () => {
    const places = { mugi: 'home', sumi: 'home', kohaku: 'trial' } as const
    expect(revealedConcern(MATCHES.noda.kohaku.concerns, places)?.topic).toBe('future')
    expect(revealedConcern(MATCHES.saeki.kohaku.concerns, { ...places, mugi: 'formal' })?.topic).toBe('future')
  })
  it('家・トライアル・引き取りを数え、譲渡と預かりは数えない', () => {
    const p = { mugi: 'home', sumi: 'trial', kohaku: 'self' } as const
    expect(occupancy(p)).toBe(3)
    expect(hasRoom(p)).toBe(false)
    expect(occupancy({ mugi: 'formal', sumi: 'foster', kohaku: 'home' })).toBe(1)
  })
})
