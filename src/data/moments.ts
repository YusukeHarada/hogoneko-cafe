import type { Reaction } from './reactions.ts'
import type { CareAct, CatId } from './types.ts'

/** 猫の様子。合う行動を選ぶと、その行動の癖が見つかる。文章はすべて下書き */
export interface Moment {
  cue: string
  pose: Reaction
  /** 癖が見つかる行動 */
  right: CareAct
  lines: Record<CareAct, string>
  /** 合わなかった行動の時の姿 */
  miss: Reaction
}

const p = (mood: Reaction['mood'], gesture: Reaction['gesture'] = 'still', prop: Reaction['prop'] = 'room'): Reaction => ({ mood, gesture, prop })

export const MOMENTS: Record<CatId, Moment[]> = {
  mugi: [
    { cue: 'トイレに立つと、足音がついてきた。扉を閉めると、外が静かになった。', pose: p('normal', 'arrive', 'door'), right: 'wait', miss: p('normal', 'still', 'door'), lines: {
      wait: 'しばらくそのまま待って、扉を開ける。むぎがいた。扉の正面で、前足をそろえている。',
      reach: 'すぐに扉を開けて手を出した。むぎは、さっと脇へよけた。何をしようとしていたのだろう。',
      watch: '扉の隙間からのぞく。見えるのは、しっぽの先だけだ。むぎは動く気配がない。' } },
    { cue: 'むぎが足に体をこすりつけて、こちらを見上げてくる。', pose: p('normal', 'rub'), right: 'reach', miss: p('normal', 'rub'), lines: {
      wait: 'じっとしていると、むぎは足の甲に座った。まだ、こちらを見上げている。',
      reach: '抱き上げてみる。胸に前足を当てて、ぐっと押された。腕がゆるむと、すぐ床へ降りた。',
      watch: '一歩下がると、むぎも一歩ついてきた。離れてはくれないらしい。' } },
    { cue: 'むぎが、誰もいない部屋のほうへ歩いていく。', pose: p('normal', 'leave'), right: 'watch', miss: p('normal', 'arrive'), lines: {
      wait: '廊下で待つ。むぎはこちらに気づいて、部屋に入らず戻ってきた。',
      reach: '追いかけて手を出すと、むぎは遊びだと思ったらしい。部屋のことは忘れてしまった。',
      watch: '柱の陰から見る。空の部屋を行ったり来たりして、短く鳴く声が続いた。' } },
  ],
  sumi: [
    { cue: 'すみが棚から降りて、お皿のほうへ歩いていく。こちらを気にしている。', pose: p('normal', 'arrive', 'bowl'), right: 'watch', miss: p('wary', 'still', 'bowl'), lines: {
      wait: 'その場で待つ。すみは皿の手前で止まって、こちらを見ている。近すぎるのかもしれない。',
      reach: '皿を寄せてやると、すみは後ずさった。近づかないほうがよさそうだ。',
      watch: '部屋の端まで下がって見る。食べ始めた時、外で自転車が止まる音がした。すみは顔を上げ、もう皿には戻らなかった。' } },
    { cue: 'すみが、棚の前の床に座っている。手を伸ばせば、届きそうだ。', pose: p('normal'), right: 'reach', miss: p('normal'), lines: {
      wait: '待っていると、すみは少しだけ目を細めた。触られるのは、どうなのだろう。',
      reach: '手を伸ばす。すみは音もなく立って、棚の下へ入った。',
      watch: '離れて見る。すみは同じ場所で毛づくろいをしている。手を出したら、どうするのだろう。' } },
    { cue: 'すみは棚の下にいる。目だけが、こちらを見ている。', pose: p('wary', 'still', 'under'), right: 'wait', miss: p('wary', 'shrink', 'under'), lines: {
      wait: '背を向けて、本を開く。何ページかめくったころ、隣に黒い背中があった。',
      reach: '床に手を置く。すみは、もう少し奥へ下がった。急がないほうがいい。',
      watch: '離れて見る。すみもこちらを見ていて、にらめっこになった。見られているのが、気になるらしい。' } },
  ],
  kohaku: [
    { cue: 'こはくが、上着の裾のあたりをじっと見ている。お尻が揺れている。', pose: p('normal', 'wiggle', 'cord'), right: 'wait', miss: p('normal', 'wiggle', 'cord'), lines: {
      wait: '動かずに待つ。こはくは裾の紐に飛びついた。結び直しても、ほどいても、離れない。紐は引き出しにしまった。',
      reach: '手を出すと、こはくは指の匂いをかいで、また裾に目を戻した。',
      watch: '離れると、裾を追って走ってきた。じっとしていたら、どうするのだろう。' } },
    { cue: 'こはくが喉を鳴らして、頭を押しつけてくる。', pose: p('relaxed', 'rub'), right: 'reach', miss: p('normal', 'play'), lines: {
      wait: 'じっとしていると、喉の音が大きくなった。撫でてほしそうだ。',
      reach: '手を出す。目を細めて、頬をこすりつけてきた。そのままの顔で、親指を噛んだ。',
      watch: '離れると、鳴いて追いかけてきた。まだ甘えたいらしい。' } },
    { cue: 'こはくの足取りが、急に遅くなった。もう眠いらしい。', pose: p('relaxed', 'arrive'), right: 'watch', miss: p('normal', 'play'), lines: {
      wait: 'そばで待つと、こはくはこちらに気づいて、また遊び始めた。',
      reach: '手を出すと、目を覚まして走り出した。もう一度、眠くなるのを待つ。',
      watch: '遠くから見る。こはくは部屋を一周して、眠る場所を探し始めた。' } },
  ],
}
