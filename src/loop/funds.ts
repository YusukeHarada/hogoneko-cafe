// お金の集め方と、使い道の分け方。現実の保護団体の形に近づけ、遊びのために短くしている。言葉はすべて下書き
import type { Flow } from './engine.ts'

/** カフェと駅前に置くグッズ。一度に一種類。suit の物は、暮らしの合う猫に会えた組だけが買う。売り切れるまで、次の季節にも残る */
export type Ware = 'card' | 'towel' | 'calendar'
export const WARE: Record<Ware, { name: string; note: string; /** 作るお金と、できる数と、一つの値段 */ cost: number; stock: number; price: number; suit?: boolean; /** 作れる季節。売るのも、その季節だけ */ kinds?: number[] }> = {
  card: { name: '絵はがきの束', note: 'どの組も、一つ買っていく', cost: 14, stock: 14, price: 2 },
  towel: { name: '手ぬぐいの詰め合わせ', note: '暮らしの合う猫に会えた組だけが、記念に買っていく', cost: 20, stock: 7, price: 6, suit: true },
  calendar: { name: '写真集つきのカレンダー', note: '秋と冬だけ。どの組も買っていくけれど、春まで残った分は、売れない', cost: 30, stock: 16, price: 4, kinds: [2, 3] },
}
export const WARE_IDS = Object.keys(WARE) as Ware[]

/** 医療費が足りない時に、病院が支払いを待ってくれるのは、この季節から、借りているお金がこの額になるまで。はじめの春は、町の人が持ち寄る */
/** 夏から、季節に一つ、町の人が設備か建物を手伝ってくれる。借りがあっても頼めて、その分だけ安い */
export const HANDY = { from: 1, off: .3 }
export const LATE = { from: 1, max: 120 }

/** 助成金。その季節に払った医療費の、半分まで。書類を書くのに、枠を一つ使う。少なすぎる時は、申し込めない */
export const GRANT = { from: 1, share: .5, min: 20, max: 60, days: 6, name: '助成金の書類', got: '助成金が届いた。写しを取った領収書も、一緒に戻ってきた。' }

/** 寄付を続けてくれる人。暮らしの合う家とのつながりは、一年続く。per 人ごとに、毎朝の寄付が一つ増える */
export const BACKERS = { per: 6, seasons: 4, aid: 2 }

/** 建物を保つお金。毎朝かかる。部屋や建物を増やすほど、増える。計画は、一段階ごと */
export const KEEP = { cell: 1, hall: 1, cells: 4, clinic: 2, staff: 2, branch: 4, plan: 1 }

/** 信用金庫の融資。大きくするために、自分から頼むお金。一度に一つ。支え手の人数で、頼める額が変わる。季節が変わるたびに、決まった額を四回で返す */
export const LEND = { from: 2, days: 5, times: 4, plans: [{ coins: 100, per: 27, need: 6 }, { coins: 200, per: 55, need: 12 }, { coins: 300, per: 84, need: 18 }] }

/** 隣の町の猫の治療を、手伝う。一つの季節に一度。だんだん、大きな治療になる */
export const AID = {
  from: 4, price: 60, more: 30, name: '隣の町の猫の、治療を手伝う', note: '医療費の足りない団体へ、治療のお金を送る',
  done: ['歯の治療が済んで、隣の町の猫が、かたいごはんの音を立てた。', '目の手術をした猫が、窓の鳥を、顔ごと追いかけていた。', '骨折の治った猫が、いちばん低い棚に、自分で上がった。', '長い入院が終わった猫を、三人で迎えに行ったという。', '十匹分の検査が、一日で済んだ。帰りの車は、みんな寝ていた。', '心臓の薬が合って、猫がまた、窓のそばで過ごすようになった。', '手術の日、待合室に、折り紙の猫が増えていったという。', '車いすを作ってもらった猫が、廊下の端まで走った。'],
}

/** 季節の終わりに見せる、内訳。町の人の持ち寄りも、寄付に入れる */
export const SHARES: { in: { name: string; of: Flow[] }[]; out: { name: string; of: Flow[] }[] } = {
  in: [{ name: '寄付', of: ['gift', 'box', 'thanks', 'help'] }, { name: '譲渡費用', of: ['adopt'] }, { name: 'カフェとグッズ', of: ['cafe', 'ware'] }, { name: '助成金', of: ['grant'] }, { name: '預かりのお礼', of: ['lent'] }],
  out: [{ name: '医療費', of: ['vet', 'aid'] }, { name: 'ごはんと砂', of: ['food'] }, { name: '家賃と光熱', of: ['rent'] }, { name: '建物の維持', of: ['keep'] }, { name: 'お給料', of: ['wage'] }, { name: '季節の支度', of: ['prep'] }, { name: '融資の返済', of: ['dues'] }, { name: 'そのほか', of: ['make', 'other'] }],
}
