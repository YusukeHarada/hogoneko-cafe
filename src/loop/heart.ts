// 猫から見た「合う、合わない」。猫の好きな接し方と、家の人の接し方で決まる。運では決まらない。言葉はすべて下書き
import { CATS, FAMILY_IDS, TURNS, type Cat, type FamilyId, type State, type Way } from './data.ts'
import { HOMES, type Need } from './more.ts'

/** like 自分から寄っていく / ok 様子を見ている / no 近づかない */
export type Feel = 'like' | 'ok' | 'no'
const LIKES: Record<State, Way> = { play: 'toy', pet: 'hand', sleep: 'still', calm: 'still' }
/** 苦手な接し方の候補。慣れるまでの間に心を開いた接し方は、苦手にしない */
const DISLIKES: Record<State, [Way, Way]> = { play: ['still', 'hand'], pet: ['toy', 'still'], sleep: ['hand', 'toy'], calm: ['toy', 'hand'] }
export const likeOf = (c: Cat): Way => LIKES[CATS[c].usual]
export const hateOf = (c: Cat): Way => { const [, b, d] = TURNS[c], two = DISLIKES[CATS[c].usual]; return two.find((w) => w !== b.way && w !== d.way) ?? two[0] }

const NAMED: Partial<Record<FamilyId, Way>> = {
  yamaguchi: 'still', ogawa: 'toy', hayashi: 'hand', sakaki: 'still', nakano: 'toy', miura: 'toy', saeki: 'still', mizuno: 'still', noda: 'hand', kataoka: 'hand',
  aoki: 'toy', terada: 'hand', fujii: 'toy', ono: 'still', hori: 'toy', nishimura: 'hand', yang: 'hand',
}
/** 家の人の接し方。遊べない家が羽根を振ったり、にぎやかな家が黙って座ったりは、しない */
export function mannerOf(f: FamilyId): Way {
  if (NAMED[f]) return NAMED[f]
  const { quiet, play } = HOMES[f], ways = (['still', 'hand', 'toy'] as Way[]).filter((w) => !(w === 'toy' && play[0] === '-') && !(w === 'still' && quiet[0] === '-'))
  return ways[FAMILY_IDS.indexOf(f) % ways.length]
}
export const feelOf = (c: Cat, f: FamilyId): Feel => { const w = mannerOf(f); return w === likeOf(c) ? 'like' : w === hateOf(c) ? 'no' : 'ok' }

/** 面会で、家の人がしたこと */
export const DOES: Record<Way, string> = { still: '少し離れて、黙って座った。', hand: '低い所から、そっと手を出した。', toy: '羽根を持って、楽しそうに動かした。' }
/** それに、猫がどうしたか */
export const REACTS: Record<Feel, string> = { like: '{cat}は、自分から近づいて、匂いを確かめた。', ok: '{cat}は、座ったまま、様子を見ている。', no: '{cat}は、後ろに下がって、出てこない。' }
/** 家と猫の組み合わせごとに、少し違うしぐさ */
const ALSO: Record<Feel, [string, string]> = {
  like: ['{cat}は、足元まで来て、靴の匂いを嗅いだ。', '{cat}は、しばらく見てから、隣に座った。'],
  ok: ['{cat}は、少し離れて、顔を洗い始めた。', '{cat}は、寝床の縁から、じっと見ている。'],
  no: ['{cat}は、棚の陰に入って、こちらを見ている。', '{cat}は、背中を低くして、離れていった。'],
}
export const reactOf = (feel: Feel, c: Cat, f: FamilyId): string => [REACTS[feel], ...ALSO[feel]][(CATS[c].name.charCodeAt(0) + FAMILY_IDS.indexOf(f)) % 3].replace('{cat}', CATS[c].name)
/** 譲渡会で、苦手な接し方をされた時 */
export const SHY_AWAY = '{cat}は、キャリーの奥へ下がって、出てこない。'
export const FEELS: Record<Feel, string> = { like: '合いそう', ok: 'まだ、分からない', no: '合わなそう' }
/** 慣れると分かる、猫の好みと苦手 */
export const LIKE: Record<Way, string> = { still: '黙って、隣に座る人が好き', hand: '手を出して、なでてくれる人が好き', toy: '羽根で、遊んでくれる人が好き' }
/** カフェで見せる、好みの分かるしぐさ */
export const HINT: Record<Way, string> = { still: '{cat}は、人の隣の、空いた席を見ている。', hand: '{cat}は、人の指先に、鼻を近づけてくる。', toy: '{cat}は、揺れる鞄の紐から、目を離さない。' }
export const HATE: Record<Way, string> = { still: '見ているだけの人には、近づかない', hand: '急に出された手は、苦手', toy: '目の前で物を振られるのは、苦手' }
export const taste = (c: Cat): string => `${LIKE[likeOf(c)]}。${HATE[hateOf(c)]}`

/** トライアルの間に届く、合わない所の知らせ */
export const SIGN: Record<Need, string> = {
  quiet: '家の中が騒がしいと、箱の奥へ戻ってしまう。', company: '留守の間、戸の前でずっと鳴いていたらしい。', play: '夜中に、家じゅうを走り回っている。',
  care: '薬の時間になると、隠れてしまう。', alone: '前からいる猫を気にして、ごはんを残した。', door: '戸が開くたびに、外へ出ようとする。',
}
export const COOL: Record<Way, string> = { still: '家の人が静かに見ていると、{cat}は、つまらなそうに背を向ける。', hand: '家の人が手を伸ばすと、{cat}は、さっと離れてしまう。', toy: '家の人が羽根を振ると、{cat}は、家具の裏へ入ってしまう。' }
export const LOVE = '家の人が座ると、自分から隣へ来る。もう、その家の猫の顔をしている。'

/** 訪ねた時に、接し方を伝える */
export const TEACH: Record<Way, { label: string; yes: string; last: string }> = {
  still: { label: '黙って、隣に座ってもらう', yes: '家の人が、本を開いて座った。しばらくして、{cat}が、その隣に座った。', last: '「何もしないで座っていると、隣に来てくれます」' },
  hand: { label: '低い所から、手を出してもらう', yes: '家の人が、床に手を置いた。{cat}が匂いを嗅いで、頬をつけた。', last: '「手を床に置くと、頭をのせてくれます」' },
  toy: { label: '羽根で、遊んでもらう', yes: '家の人が、羽根を床にはわせた。{cat}が、箱から飛び出した。', last: '「羽根を出すと、もう走ってきます」' },
}
export const NOT_YET = '{cat}は、少しだけ顔を出して、また戻った。今日は、ここまで。'

/** 最後の日に、猫が施設に帰ることを選んだ時 */
export const GO_HOME = '迎えのキャリーを見ると、自分から入った。今は、施設のほうが落ち着くようだ。'
export const RETURN = '{family}の家から、施設に帰ってきた。この家では、落ち着けなかった。'
