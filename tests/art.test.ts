import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import table from '../src/ui/art.json'
import { APPLICANT_IDS } from '../src/data/applicants.ts'
import { CAT_IDS } from '../src/data/cats.ts'
import { NEWCOMER_IDS } from '../src/data/chapters.ts'
import { GOODS_IDS } from '../src/data/rooms.ts'
import { FURNITURE_IDS } from '../src/data/furniture.ts'

const people = ['miura1', 'miura2', 'miura3', 'saeki', 'mizuno', 'noda1', 'noda2', 'kataoka1', 'kataoka2', 'neighbor', 'friend', 'guest1', 'guest2', 'takada', 'sakaki', 'mori', 'yamaguchi', 'ogawa1', 'ogawa2', 'hayashi', 'nakano']
const needed = [
  ...[...CAT_IDS, ...NEWCOMER_IDS, 'kiji', 'sora', 'chacha', 'gin'].flatMap((c) => ['normal', 'normaltail', 'blink', 'relaxed', 'relaxedtail', 'wary', 'asleep'].map((m) => `${c}-${m}`)),
  ...APPLICANT_IDS.flatMap((a) => ['dark', 'lit', 'open'].map((x) => `${a}-${x}`)),
  ...FURNITURE_IDS.map((f) => (f === 'box' ? 'boxback' : f)), 'boxfront',
  ...GOODS_IDS.map((g) => `g-${g}`),
  ...people.map((p) => `p-${p}`),
  'ground', 'far', 'home', 'shelf', 'partition', 'lowwall', 'shopfloor', 'sign', 'signopen', 'cup', 'carrier', 'bowl', 'blanket',
]

describe('絵', () => {
  it('画面で使う絵が、すべてそろっている', () => {
    expect(needed.filter((n) => !(n in table) || !existsSync(`public/art/${n}.webp`))).toEqual([])
  })
})
