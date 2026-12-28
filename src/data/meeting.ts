import { DOES, FEELS, REACTS, type Feel } from '../loop/heart.ts'
import { APPLICANTS } from './applicants.ts'
import { CATS } from './cats.ts'
import { fixOf } from '../game/arrange.ts'
import { FIXED, matchOf, otherOf, type Fate } from '../game/fate.ts'
import type { ApplicantId, CatId, TopicId } from './types.ts'

// 第1章の面会でも、施設と同じ形で、猫の反応を見せる。心配ごとの表から決まるので、反応と、その後の暮らしは食い違わない。言葉は下書き
const DID: Record<ApplicantId, string> = { miura: '息子さんが、うれしそうに両手を伸ばした。', saeki: DOES.still, mizuno: DOES.still, noda: DOES.hand, kataoka: DOES.hand }
/** 会った時に、猫が嫌がること。心配ごとの名前で引く */
const NO: Record<string, string> = {
  抱っこ: '{cat}は、足を突っ張って、腕から抜け出した。', 触り方: REACTS.no, 噛み癖: '{cat}は、寄っていって、その手を甘噛みした。', にぎやかさ: REACTS.no,
  先住猫: '{cat}は、服についた、ほかの猫の匂いを嗅いで、離れた。', 先住猫と子猫: '{cat}は、服についた、ほかの猫の匂いを嗅いで、走り出した。',
}
/** promised は、面会で約束してもらうこと。hard は、前もって整えられない心配に、もう気づいていること */
export function meeting(a: ApplicantId, cat: CatId, promised: readonly TopicId[], f: Fate = FIXED, hard = false): { feel: Feel; text: string; says: string } {
  // 引受先のことは、猫の気持ちとは別
  const all = matchOf(a, cat, f).concerns.filter((c) => c.topic !== 'future'), did = otherOf(a, f)?.did, no = all.find((c) => c.label in NO), feel: Feel = no ? 'no' : all.length < 2 && all.every((c) => c.topic === 'home') ? 'like' : 'ok'
  return { feel, text: `${did ?? `${a === 'miura' ? '' : `${APPLICANTS[a].name}は、`}${DID[a]}`}${(no ? NO[no.label] : REACTS[feel]).replace('{cat}', CATS[cat].name)}`, says: no && !hard && promised.includes(no.topic) ? '約束があれば、合いそう' : no && !hard && fixOf(a, cat, no.topic, f) ? '支度をすれば、合いそう' : FEELS[feel] }
}
