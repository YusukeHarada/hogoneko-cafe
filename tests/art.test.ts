import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import table from '../src/ui/art.json'
import { APPLICANT_IDS } from '../src/data/applicants.ts'
import { CAT_IDS } from '../src/data/cats.ts'
import { NEWCOMER_IDS } from '../src/data/chapters.ts'
import { GOODS_IDS } from '../src/data/rooms.ts'
import { FURNITURE_IDS } from '../src/data/furniture.ts'
import { CATS, FAMILIES, type Cat } from '../src/loop/data.ts'
import { PLAN_IDS } from '../src/loop/plans.ts'
import { POOL, type PoolCat } from '../src/loop/pool.ts'

const people = ['miura1', 'miura2', 'miura3', 'saeki', 'mizuno', 'noda1', 'noda2', 'kataoka1', 'kataoka2', 'neighbor', 'friend', 'guest1', 'guest2', 'takada', 'sakaki', 'mori', 'yamaguchi', 'ogawa1', 'ogawa2', 'hayashi', 'nakano']
const needed = [
  ...[...CAT_IDS, ...NEWCOMER_IDS, 'kiji', 'sora', 'chacha', 'gin'].flatMap((c) => ['normal', 'normaltail', 'blink', 'relaxed', 'relaxedtail', 'wary', 'asleep'].map((m) => `${c}-${m}`)),
  ...APPLICANT_IDS.flatMap((a) => ['dark', 'lit', 'open'].map((x) => `${a}-${x}`)),
  ...FURNITURE_IDS.map((f) => (f === 'box' ? 'boxback' : f)), 'boxfront',
  ...GOODS_IDS.map((g) => `g-${g}`),
  ...people.map((p) => `p-${p}`),
  // 施設の猫は、しぐさの絵も。秋の後に来る猫は、毛色ごとの絵を使う
  ...new Set((Object.keys(CATS) as Cat[]).map((c) => (c in POOL ? POOL[c as PoolCat].look! : c)).flatMap((c) => ['normal', 'normaltail', 'blink', 'relaxed', 'relaxedtail', 'wary', 'asleep', 'stretch', 'jump', 'reach', 'belly', 'rub'].map((m) => `${c}-${m}`))),
  ...Object.values(FAMILIES).flatMap((f) => f.looks),
  // 大きな計画の建物と、二つの形
  ...PLAN_IDS.flatMap((p) => ['', '-0', '-1'].map((x) => `loop-${p}${x}`)),
  'ground', 'far', 'home', 'shelf', 'partition', 'lowwall', 'shopfloor', 'sign', 'signopen', 'cup', 'carrier', 'bowl', 'blanket',
]

describe('絵', () => {
  it('画面で使う絵が、すべてそろっている', () => {
    expect(needed.filter((n) => !(n in table) || !existsSync(`public/art/${n}.webp`))).toEqual([])
  })
})
