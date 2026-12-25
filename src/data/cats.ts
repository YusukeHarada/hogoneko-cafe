import type { CareAct, CatId } from './types.ts'

export interface Cat {
  id: CatId
  name: string
  look: string
  papers: string
  /** 仕様書の癖 */
  habits: Record<CareAct, string>
  /** むぎが家にいない時の言い換え（下書き） */
  habitWithoutMugi?: Partial<Record<CareAct, string>>
  /** 以下はすべて下書き */
  opening: string
  scenes: Record<CareAct, string>
  again: Record<CareAct, string>
  day3: string
  day7: string
  safe: string
}

export const CAT_IDS: CatId[] = ['mugi', 'sumi', 'kohaku']

export const CARE_LABELS: Record<CareAct, string> = {
  wait: '待つ',
  reach: '手を出す',
  watch: '離れて見る',
}

export const CATS: Record<CatId, Cat> = {
  mugi: {
    id: 'mugi',
    name: 'むぎ',
    look: '茶トラ、オス、推定3歳',
    papers: '検査、ワクチン、手術済み。人気が出そう',
    habits: {
      wait: 'トイレの前で、出てくるまで待っている',
      reach: '抱き上げると足を突っ張って逃げる',
      watch: '誰もいない部屋に入ると、鳴いて人を探す',
    },
    opening: 'むぎは、廊下のまん中に座っている。',
    scenes: {
      wait: 'トイレから出ると、むぎがいた。扉の正面で、前足をそろえている。',
      reach: '抱き上げてみる。胸に前足を当てて、ぐっと押された。腕がゆるむと、すぐ床へ降りた。',
      watch: '台所から見ていると、むぎが空の部屋へ入っていった。少しして、短く鳴く声が続いた。',
    },
    again: {
      wait: '座って待つ。むぎは、手の届かないあたりで毛づくろいを始めた。',
      reach: '指を一本だけ出す。むぎは匂いをかいで、頬をこすりつけた。',
      watch: '柱の陰から見る。目が合うと、むぎは尻尾を立てて歩いてきた。',
    },
    day3: '誰もいない部屋から、時々、呼ぶように鳴いています。',
    day7: '朝起きると、廊下で待っているようになりました。',
    safe: 'ごはんは残さず食べて、トイレも済ませています。',
  },
  sumi: {
    id: 'sumi',
    name: 'すみ',
    look: '黒猫、メス、推定8歳',
    papers: '手術済み。持病の疑いがあり再検査待ち',
    habits: {
      wait: '背を向けて座ると、いつの間にか隣にいる',
      reach: '手を伸ばすと棚の下へ隠れる',
      watch: '物音がすると食事をやめる',
    },
    opening: 'すみは、棚の上の段から部屋を見ている。',
    scenes: {
      wait: '背を向けて、本を開く。何ページかめくったころ、隣に黒い背中があった。',
      reach: '手を伸ばす。すみは音もなく床へ降りて、棚の下へ入った。',
      watch: 'すみが皿に向かう。外で自転車が止まる音がした。すみは顔を上げ、もう皿には戻らなかった。',
    },
    again: {
      wait: 'もう一度、背を向ける。衣ずれのような、小さな足音がした。',
      reach: '床に手を置く。棚の下で、目だけがこちらを見ている。',
      watch: '息をひそめて見る。すみは窓の外の雀を、長いあいだ眺めていた。',
    },
    day3: '家具の下に隠れて、まだ出てきません。',
    day7: '気がつくと、少し離れたところに座っています。',
    safe: '夜のうちにお皿は空になっていて、トイレも済んでいます。',
  },
  kohaku: {
    id: 'kohaku',
    name: 'こはく',
    look: '三毛、メス、約5か月',
    papers: '検査、ワクチン済み。手術は12日目',
    habits: {
      wait: '紐を見つけると止まらなくなる',
      reach: '甘えた顔のまま噛む',
      watch: '眠る時だけ、むぎにぴったりくっつく',
    },
    habitWithoutMugi: { watch: '眠る時だけ、むぎの毛布にぴったりくっつく' },
    opening: 'こはくは、部屋の中を三周して、まだ止まらない。',
    scenes: {
      wait: '待っていると、こはくが上着の紐を見つけた。結び直しても、ほどいても、離れない。紐は引き出しにしまった。',
      reach: '手を出すと、喉を鳴らして頭を押しつけてきた。そのままの顔で、親指を噛んだ。',
      watch: '遠くから見る。走り疲れたこはくは、急に静かになって、眠る場所を探し始めた。',
    },
    again: {
      wait: 'じっと待つ。こはくは、こちらの靴下を獲物と決めたらしい。',
      reach: '猫じゃらしに持ち替えて出す。今度は手ではなく、羽根のほうへ飛んだ。',
      watch: '離れて見る。こはくは自分の尻尾に驚いて、横へ跳んだ。',
    },
    day3: '部屋の端から端まで、匂いを確かめて回っています。',
    day7: '昼は走り回って、夜はことんと眠っています。',
    safe: 'ごはんはよく食べて、トイレも覚えました。',
  },
}
