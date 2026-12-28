// 夏と秋に来る猫と、新しく出会う人たち。ここにある言葉はすべて下書き
import type { Move, Place, Shape, State, Turn } from './data.ts'
import { POOL, POOL_FAMILIES, POOL_HOMES, TWIN, type PoolCat, type PoolFamily } from './pool.ts'

export type NewCat = 'goma' | 'arare' | 'kinako' | 'konbu' | 'shijimi' | 'monaka' | 'kurumi' | 'warabi' | 'yuzu' | 'tsukushi' | 'okoge' | 'ame'
/** 暮らしの中で、その猫に要ること。家の話は、これに答える */
export type Need = 'quiet' | 'company' | 'play' | 'care' | 'alone' | 'door'

export interface NewLife {
  name: string; /** 春 0 / 夏 1 / 秋 2 / 冬 3 */ season: number; usual: State; note: string; shy?: boolean
  acts: Partial<Record<Place, string>>; rest: string; fresh: string; night: string
  meets: Record<State, string>
  call: string; came: string
  turns: [Turn, Turn, Turn]
  known: [string, string]; needs: [Need, Need]
  /** 話が進む時の、猫の様子 */
  nod: string
  /** 家族になった後の便り。「◯◯の家の△△は、」に続く */
  after: string
  fur: string; eye: string
  poses?: Record<string, [Shape, Move]>
  /** 部品から組み立てた猫の、年ごろと毛色 */
  age?: 'k' | 'a' | 's'; look?: string
}
export const HAND: Record<NewCat, NewLife> = {
  goma: {
    name: 'ごま', season: 1, usual: 'play', note: 'いつも、あられの前を歩く',
    acts: { floor: '一周して、あられのいる所を確かめた。', tower: '塔の上から、下の道を案内している。', box: '箱に入り、すぐ出て、また入った。' }, rest: '寝ながら、足だけ走っている。', fresh: '助走をつけて、床をすべった。', night: '羽根を、自分の寝床まで運んでいった。',
    meets: { play: 'ひもを追って、鞄の中まで入った。', pet: 'なでる手を、頭で押し返した。', sleep: '遊ぶ順番を待つ間に、寝た。', calm: '客の靴を、一足ずつ調べた。' },
    call: '「倉庫を片付けたら、子猫が二匹いて。くっついて離れません」', came: '倉庫の奥で、二匹で丸くなっていた。灰色がごま、白の混じったほうがあられ。',
    turns: [{ clue: 'あられの前に立って、こちらをにらむ。動くと、二匹とも奥へ下がる。', way: 'still', ok: '動かずにいた。ごまが先に、皿まで来た。' }, { clue: '目は、羽根の入った引き出しから離れない。', way: 'toy', ok: '羽根に飛びついて、自分で驚いていた。' }, { clue: '羽根をくわえたまま、手の前で止まった。', way: 'hand', ok: '羽根を放して、手に頭をぶつけた。' }],
    known: ['ひとりにすると、あられを探して鳴く', '毎日、くたくたになるまで遊びたい'], needs: ['company', 'play'], nod: 'ごまは、もう鞄の中を調べている。', after: '朝になると、家じゅうの戸の前を見回る。', fur: '#8a9099', eye: '#d9b84e',
    poses: { 'goma:floor': ['jump', 'dash'], 'goma:tower': ['normal', 'call'], 'goma:box': ['jump', 'hop'], 'goma:fresh': ['jump', 'dash'], 'goma:night': ['reach', 'bat'] },
  },
  arare: {
    name: 'あられ', season: 1, usual: 'calm', note: 'ごまのすることを、よく見てからまねる',
    acts: { floor: 'ごまの歩いた所を、同じように歩いた。', cushion: '座布団の端に、小さく座った。', plant: '葉の陰から、順番を待っている。' }, rest: '鼻をしっぽで隠して寝ている。', fresh: '初めて、ごまより先に走り出した。', night: 'ひざに片足だけのせて、そのまま寝た。',
    meets: { play: 'ごまを見てから、そっと前足を出した。', pet: '二回まばたきをして、近くに来た。', sleep: '客の影の中で、丸くなった。', calm: '小さな声で、一度だけ鳴いた。' },
    call: '', came: '倉庫の奥で、ごまの背中に隠れていた。',
    turns: [{ clue: 'ごまの後ろから、耳だけ見える。皿の音で、耳も隠れた。', way: 'still', ok: '音を立てずにいた。耳が出て、鼻が出て、食べ始めた。' }, { clue: 'ごまが出ていくと、床に伏せて待つ。目は合うようになった。', way: 'still', ok: '一緒に、ごまを待った。体が、少し近くなった。' }, { clue: 'ごまのなでられる所を、横で見ている。', way: 'hand', ok: 'まねをして、手の下に入ってきた。' }],
    known: ['大きな音がすると、半日出てこない', 'ひとりにすると、ごまを待って食べない'], needs: ['quiet', 'company'], nod: 'あられは、目を細めて座り直した。', after: 'いちばん静かな椅子を見つけて、家の人に教えてくれた。', fur: '#f3efe8', eye: '#a7b85a',
    poses: { 'arare:cushion': ['relaxed', 'still'], 'arare:plant': ['wary', 'still'], 'arare:fresh': ['jump', 'dash'], 'arare@play': ['reach', 'still'] },
  },
  kinako: {
    name: 'きなこ', season: 1, usual: 'pet', note: 'ごはんの話には、必ず返事をする',
    acts: { floor: '飲み物の部屋の戸を、期待して見ている。', cushion: '座布団を温めて、だれかを待っている。', box: '箱に入って、ふたの重しになった。' }, rest: '口が、もぐもぐ動いている。', fresh: '台所まで走って、何もなくて戻ってきた。', night: '薬の後に、おやつがあることを覚えた。',
    meets: { play: 'ひもは追わず、持っている人を見ている。', pet: '頬も、背中も、順番に出してきた。', sleep: 'ひざに前足をかけて、寝た。', calm: '隣に座って、同じ窓を見た。' },
    call: '「お店の裏に、毎日来ていた猫が、このごろ痩せてきて」', came: '食堂の裏に、三年通っていた。腎臓の薬を始めた。九歳くらい。',
    turns: [{ clue: '皿の前まで来て、戸の外に人がいると引き返す。', way: 'still', ok: '背を向けて、待った。皿が、きれいになった。' }, { clue: 'ごはんを運ぶ手に、鼻が動く。', way: 'hand', ok: '手を嗅いで、それから指をなめた。' }, { clue: '食べ終わっても、帰らずに座っている。', way: 'still', ok: '隣に座ると、横になった。' }],
    known: ['腎臓の薬と、決まったごはんが要る', '人がいる部屋でないと、食べ残す'], needs: ['care', 'company'], nod: 'きなこは、話している人の口元を見ている。', after: '薬の時間になると、自分から台所で待っている。', fur: '#ecd0a2', eye: '#8fae66',
    poses: { 'kinako:cushion': ['asleep', 'still'], 'kinako:box': ['relaxed', 'still'], 'kinako@play': ['normal', 'still'] },
  },
  konbu: {
    name: 'こんぶ', season: 1, usual: 'calm', shy: true, note: '外の暮らしが長かった。風の音を聞いている',
    acts: { floor: '壁に沿って、ゆっくり一周した。' }, rest: '耳だけ、外を向いている。', fresh: '日なたの真ん中で、横になった。', night: '窓の外を、並んで眺めた。',
    meets: { play: 'ひもの動く先を、読んでいる。', pet: '一度だけ、手の甲に頬をつけた。', sleep: '人の足音を聞きながら、寝た。', calm: '離れた所に座って、帰らなかった。' },
    call: '「避妊の手術をした外猫が、けがをして動けないんです」', came: '町のみんなで見守ってきた猫。足のけがが治るまでに、冬毛が夏毛に変わった。',
    turns: [{ clue: '箱の奥で、背中を丸めている。目は、戸のすき間の風を見ている。', way: 'still', ok: '留め具をかけた網戸ごしに、一緒に風を聞いた。夜、食べた。' }, { clue: '人が座る場所を、毎日同じか確かめている。', way: 'still', ok: '昨日と同じ所に座った。箱から出て、横を通った。' }, { clue: '離れて座り、こちらの指先を見ている。', way: 'hand', ok: '長く嗅いで、頬を一度だけつけた。' }],
    known: ['戸のすき間を見つけると、外へ出ようとする', '人の声が重なると、隠れてしまう'], needs: ['door', 'quiet'], nod: 'こんぶは、窓の鍵の音を聞いて、目を閉じた。', after: '窓辺で風の音を聞いて、外へは行かずに寝る。', fur: '#7d664d', eye: '#c3b549',
  },
  shijimi: {
    name: 'しじみ', season: 1, usual: 'play', note: '開くものは、全部開けてみたい',
    acts: { floor: '戸の前で、開く順番を待っている。', tower: '塔から棚までの道を、目で測った。', books: '本を一冊、棚から押し出した。', box: '箱を、中から器用に閉めた。' }, rest: '戸の前で寝ている。開いたら、分かるように。', fresh: '跳んだまま、空中で向きを変えた。', night: '引き出しを開けて、得意そうに座った。',
    meets: { play: 'ひもの先でなく、ひもを持つ手を捕まえた。', pet: 'なでると、手首を抱えて放さない。', sleep: '客の鞄に、半分入って寝た。', calm: '客の上着の、ポケットの中を見た。' },
    call: '「うちの二階に、知らない猫が住んでいました」', came: '網戸を自分で開けて、よその家の二階にいた。飼い主の届けは、見つからなかった。',
    turns: [{ clue: '箱の中から、戸の金具をじっと見ている。人を見ると下がる。', way: 'still', ok: '戸から離れて座った。自分から出て、皿を見つけた。' }, { clue: '床の影に、前足を出しては引っ込める。', way: 'toy', ok: '羽根の影ごと、押さえつけた。' }, { clue: '遊びの途中で、羽根よりこちらの顔を見る。', way: 'toy', ok: '羽根を捕まえて、持ってきた。' }],
    known: ['網戸も引き戸も、自分で開ける', '退屈すると、棚の物を全部落とす'], needs: ['door', 'play'], nod: 'しじみは、家の間取りの紙に座った。', after: '新しい鍵を三日見つめて、開けるのをあきらめた。', fur: '#c5c8c4', eye: '#8dba7c',
    poses: { 'shijimi:tower': ['reach', 'still'], 'shijimi:books': ['reach', 'bat'], 'shijimi:fresh': ['jump', 'spin'], 'shijimi:night': ['reach', 'bat'] },
  },
  monaka: {
    name: 'もなか', season: 1, usual: 'pet', note: '人のひざを、一番に取りたい',
    acts: { floor: 'だれかが座るのを、隣で待っている。', cushion: '座布団を取られて、人のひざを見た。', plant: '葉の匂いを、時間をかけて嗅いだ。' }, rest: '人の座っていた所で、寝ている。', fresh: '会う人みんなに、体をつけて回った。', night: 'ひざの上で、朝の仕事の時間まで動かなかった。',
    meets: { play: 'ひもを踏んで、そのままひざに来た。', pet: 'ひざに乗って、場所を何度も直した。', sleep: 'ひざの上で、重くなった。', calm: '手の上に、前足を重ねた。' },
    call: '「引っ越し先に、連れて行けなくなってしまって」', came: '一緒に暮らした人が、好きな物の一覧を書いてくれた。三枚あった。',
    turns: [{ clue: '前の家の服の上で、丸くなっている。ほかの猫が鳴くと、体が固くなる。', way: 'still', ok: '戸を閉めて、二人になった。服の上で、少し食べた。' }, { clue: '袖の匂いを嗅いで、少し考えている。', way: 'hand', ok: '手首に、鼻をうずめた。' }, { clue: '立つと鳴き、座ると黙る。', way: 'still', ok: '座り続けた。ひざが、もなかの場所になった。' }],
    known: ['ほかの猫がいると、部屋から出てこない', '人のそばにいる時間が、いちばん大事'], needs: ['alone', 'company'], nod: 'もなかは、いつの間にかひざの上にいる。', after: '好きな物の一覧に、四枚目が増えた。', fur: '#b98a5e', eye: '#d6b04c',
    poses: { 'monaka:floor': ['rub', 'nuzzle'], 'monaka:cushion': ['normal', 'call'], 'monaka:fresh': ['rub', 'nuzzle'], 'monaka@play': ['rub', 'nuzzle'] },
  },
  kurumi: {
    name: 'くるみ', season: 2, usual: 'sleep', shy: true, note: '毛布の下が、いちばん好き',
    acts: { floor: '人の少ない道を選んで歩いた。' }, rest: '毛布の山が、ゆっくり上下している。', fresh: '毛布をかぶったまま、部屋を横切った。', night: '毛布の端を持ち上げて、入れてくれた。',
    meets: { play: '毛布の下から、前足だけで遊んだ。', pet: '毛布越しに、手に寄りかかった。', sleep: '毛布の下から、寝息が聞こえる。', calm: '毛布のすき間から、目が合った。' },
    call: '「たくさんの猫と暮らしていた人が、助けてほしいと言っています」', came: '猫が増えすぎた家から来た。町の人たちと、一匹ずつ迎えに通っている。',
    turns: [{ clue: '毛布の山が、足音のたびに小さくなる。', way: 'still', ok: '毛布と同じ低さに座った。山が動いて、皿へ向かった。' }, { clue: '毛布から鼻が出ている。ほかの猫が静かな日は、少し長い。', way: 'hand', ok: '毛布の端に置いた手を、嗅いだ。' }, { clue: '手を置く場所へ、毛布ごと寄ってくる。', way: 'hand', ok: '毛布の上からなでると、のどが鳴った。' }],
    known: ['ほかの猫に囲まれると、動けなくなる', '毛布に隠れられる、静かな所が要る'], needs: ['alone', 'quiet'], nod: 'くるみは、毛布から顔を全部出した。', after: '毛布の外で寝る日が、週に二日になった。', fur: '#8a7d7c', eye: '#c9b75a',
  },
  warabi: {
    name: 'わらび', season: 2, usual: 'play', note: '白い靴下で、よく働く',
    acts: { floor: '客のそばを通るたび、しっぽで触った。', box: '箱から、白い前足だけが出ている。', books: '棚の下を、端まで点検した。' }, rest: '白い前足を、きちんとそろえて寝ている。', fresh: '掃除の終わった床を、もう一度確かめた。', night: 'ほうきと、最後まで勝負した。',
    meets: { play: 'ひもを追って、白い足を真っ黒にした。', pet: '前足をそろえて、頭を下げた。', sleep: '客の荷物の番をしながら、寝た。', calm: '客の数を数えるように、見回した。' },
    call: '「台風の後から、公園の倉庫に猫がいます」', came: '台風の後、公園の倉庫にいた。警察と窓口に届けて、正式に、施設の猫になった。',
    turns: [{ clue: '風の音がすると、箱の奥で固まる。', way: 'still', ok: '風がやむまで、そこにいた。静かになって、食べた。' }, { clue: '床に落ちた葉を、箱から狙っている。', way: 'toy', ok: '葉より先に、羽根を捕まえた。' }, { clue: '仕事をする人の後ろを、少し離れてついてくる。', way: 'still', ok: 'しゃがんで待つと、横に並んだ。' }],
    known: ['人の仕事に、全部ついて回る', '風の夜に、ひとりだと眠れない'], needs: ['play', 'company'], nod: 'わらびは、書類の上に白い前足を置いた。', after: '家の仕事を、一つ残らず見張っている。', fur: '#8a9099', eye: '#c8b64f',
    poses: { 'warabi:floor': ['rub', 'still'], 'warabi:box': ['reach', 'bat'], 'warabi:night': ['jump', 'hop'], 'warabi:fresh': ['normal', 'still'] },
  },
  yuzu: {
    name: 'ゆず', season: 2, usual: 'play', note: '体は小さく、声は大きい',
    acts: { floor: '自分の倍はある影に、向かっていった。', cushion: '座布団の真ん中で、小さく沈んだ。', plant: '葉っぱを一枚、敵と決めた。', box: '箱の底で、出口を探している。' }, rest: '手のひらに乗る大きさで、寝ている。', fresh: '走りすぎて、曲がれなかった。', night: '目薬の後、手の中で寝た。',
    meets: { play: 'ひもに飛びついて、自分も飛んだ。', pet: '指を一本ずつ、確かめた。', sleep: '客の袖の中で、寝た。', calm: '大きな声で、小さなあくびをした。' },
    call: '「工場の隅に、子猫が一匹。目が開いていないみたいで」', came: '目の開かない子猫だった。薬を始めて、片方ずつ開いた。',
    turns: [{ clue: '見えにくいのか、音のするほうへ耳を回す。急に触ると、転ぶ。', way: 'still', ok: '小さな声で話し続けた。声のほうへ歩いて、皿に着いた。' }, { clue: '声を覚えた。鼻を高くして、匂いを探している。', way: 'hand', ok: '指を見つけて、両手で抱えた。' }, { clue: '目が開いた。動くものを、全部追いたい。', way: 'toy', ok: '初めて見た羽根に、体ごと飛んだ。' }],
    known: ['目の薬が、朝と夜に要る', '寝る時のほかは、ずっと遊んでいる'], needs: ['care', 'play'], nod: 'ゆずは、靴ひもと戦っている。', after: '両方の目で、家じゅうの虫を見つけてくる。', fur: '#f6e6c8', eye: '#7fb29a',
    poses: { 'yuzu:floor': ['jump', 'hop'], 'yuzu:cushion': ['asleep', 'still'], 'yuzu:plant': ['reach', 'bat'], 'yuzu:fresh': ['jump', 'dash'], 'yuzu@play': ['jump', 'hop'], 'yuzu:night': ['asleep', 'still'] },
  },
  tsukushi: {
    name: 'つくし', season: 2, usual: 'calm', note: '車の音を、聞き分けている',
    acts: { floor: '入口の見える所に、座り直した。', plant: '葉の間から、道を見ている。', tower: '塔の上で、通る車を数えた。' }, rest: '耳が、道のほうを向いている。', fresh: '入口に背を向けて、遊び始めた。', night: '車の音がしても、顔を上げなくなった。',
    meets: { play: 'ひもを追いかけて、途中で外を見た。', pet: '帰る人の足に、体をつけた。', sleep: '客の靴の横で、寝た。', calm: '客と一緒に、外を見た。' },
    call: '「道の駅に、車が来るたび走ってくる猫がいます」', came: '道の駅で、車が来るたびに走っていた。写真を貼って探したが、知る人はいなかった。',
    turns: [{ clue: '車の音で跳び起きて、戸へ走る。人には、近づかない。', way: 'still', ok: '一緒に、車の音を聞いた。行ってしまうと、皿へ戻った。' }, { clue: '車が過ぎると、こちらの顔を見る。近づいて、また戻る。', way: 'hand', ok: '袖の匂いを、奥まで嗅いだ。' }, { clue: '帰る支度をすると、鳴く。', way: 'still', ok: '荷物を置いて座り直した。ひざに、あごがのった。' }],
    known: ['車の音がすると、戸へ走ってしまう', '出かける人を、いつまでも待っている'], needs: ['door', 'company'], nod: 'つくしは、二人の車の音を覚えようとしている。', after: '車の音が帰ってくると、玄関に座って待っている。', fur: '#cfb591', eye: '#a3b65a',
    poses: { 'tsukushi:plant': ['wary', 'still'], 'tsukushi:tower': ['normal', 'still'], 'tsukushi@calm': ['normal', 'still'] },
  },
  okoge: {
    name: 'おこげ', season: 2, usual: 'sleep', note: '十四歳。日なたの場所を、時間ごとに知っている',
    acts: { floor: '日の当たる板を、一枚だけ選んだ。', cushion: '座布団が、おこげの形になっている。', box: '箱の縁に、あごをのせた。' }, rest: '寝返りに、三分かけた。', fresh: '急に走った。本人も、驚いている。', night: '背中をさすると、昔の話をするように鳴いた。',
    meets: { play: 'ひもを見て、思い出したように一度だけ跳んだ。', pet: '腰をなでると、しっぽが立った。', sleep: '客のひざで、日が動くまで寝た。', calm: '客の隣で、ゆっくり座り直した。' },
    call: '「一人暮らしの方が、亡くなりました。猫が、待っています」', came: '長く一緒にいた人を、見送った猫。近所の人が、毎日ごはんを届けていた。遠くの家族が、書面で託してくれた。',
    turns: [{ clue: '戸の開く音に顔を上げ、違う人だと分かると、また丸くなる。', way: 'still', ok: 'しばらく、何も言わずにいた。帰る前に、食べる音がした。' }, { clue: '低い声で話しかけると、耳が動く。', way: 'still', ok: '本を、声に出して読んだ。終わるまで、聞いていた。' }, { clue: '腰を、こちらへ向けて座る。', way: 'hand', ok: 'さすると、目を閉じた。' }],
    known: ['関節の薬が続く。段差は苦手', '静かな声の人が、そばにいると眠れる'], needs: ['care', 'quiet'], nod: 'おこげは、声のするほうへ顔を向けた。', after: '日なたの場所を、家の人に毎日教えている。', fur: '#5d4031', eye: '#dba940',
    poses: { 'okoge:floor': ['relaxed', 'still'], 'okoge:cushion': ['asleep', 'still'], 'okoge:box': ['relaxed', 'still'], 'okoge:fresh': ['jump', 'hop'], 'okoge@play': ['jump', 'hop'] },
  },
  ame: {
    name: 'あめ', season: 2, usual: 'play', note: '力が強い。甘え方も、強い',
    acts: { floor: '体ごと、客の足にぶつかった。', tower: '塔を揺らして、下りてきた。', cushion: '座布団を、くわえて運んだ。' }, rest: '大きな音で、寝ている。', fresh: '一人で追いかけっこをして、一人で勝った。', night: '遊び終わると、体を全部あずけてきた。',
    meets: { play: 'ひもごと、持っている人を引っ張った。', pet: '頭突きが、少し痛い。', sleep: '客の足を抱えて、寝た。', calm: '窓の外の鳥と、話している。' },
    call: '「うちの猫と、けんかが止まらなくて。どちらも、つらそうで」', came: '先にいた猫と、どうしても暮らせなかった。家の人が、一緒に送ってきた。',
    turns: [{ clue: '戸の向こうの猫に、低く唸る。人のことは、見ていない。', way: 'still', ok: '戸に布をかけて、座った。唸り声がやんで、一気に食べた。' }, { clue: '力が余って、敷物を何度も蹴っている。', way: 'toy', ok: '羽根と、二十分走った。初めて、横になった。' }, { clue: '遊んだ後、頭を低くして近づいてくる。', way: 'hand', ok: '思いきり、頭をぶつけてきた。' }],
    known: ['ほかの猫とは、暮らせない', '毎日、長く遊ぶと落ち着く'], needs: ['alone', 'play'], nod: 'あめは、頭突きであいさつをした。', after: '一日の最後に、家の人に頭突きをして寝る。', fur: '#e39245', eye: '#c79a35',
    poses: { 'ame:floor': ['rub', 'nuzzle'], 'ame:tower': ['jump', 'hop'], 'ame:fresh': ['jump', 'spin'], 'ame@pet': ['rub', 'nuzzle'] },
  },
}
/** 夏と秋の十二匹と、秋の後に来る猫 */
export const NEW: Record<NewCat | PoolCat, NewLife> = { ...HAND, ...POOL }
export const NEW_IDS = Object.keys(NEW) as (NewCat | PoolCat)[]
/** 一緒に来たきょうだい。個室は、一つで足りる */
export const SIBLINGS: Partial<Record<string, string>> = { goma: 'arare', arare: 'goma', ...TWIN }
export const NEW_PAIRS: { from: NewCat; to: NewCat; text: string }[] = [
  { from: 'goma', to: 'arare', text: 'ごまの通った道を、あられが確かめて歩いた。' },
  { from: 'kinako', to: 'goma', text: 'きなこの鼻先を、ごまが三回走り抜けた。' },
  { from: 'shijimi', to: 'kinako', text: 'しじみの開けた戸棚を、きなこがのぞいた。' },
  { from: 'okoge', to: 'yuzu', text: 'おこげのしっぽで、ゆずが遊んでいる。' },
  { from: 'warabi', to: 'tsukushi', text: 'わらびが来て、つくしが窓から離れた。' },
]

/** 夏と秋に、新しく出会う人 */
export type NewFamily = 'aoki' | 'terada' | 'fujii' | 'ono' | 'hori' | 'nishimura' | 'yang'
export const NEW_FAMILIES: Record<NewFamily | PoolFamily, { name: string; season: number; looks: string[]; facts: [string, string]; idle: string }> = {
  ...POOL_FAMILIES,
  aoki: { name: '青木さん', season: 1, looks: ['s-aoki'], facts: ['消防署に勤める。一日おきに、丸一日家にいる', '一人暮らし。体を動かすのが好き'], idle: '猫の高さまで、ずっと伏せていた。' },
  terada: { name: '寺田さん夫婦', season: 1, looks: ['s-terada1', 's-terada2'], facts: ['一階がパン屋。二階で暮らす', '朝が早く、夜も早い。戸の開け閉めが多い'], idle: '猫の形のパンの、相談をした。' },
  fujii: { name: '藤井さん姉弟', season: 1, looks: ['s-fujii1', 's-fujii2'], facts: ['大学生の姉と弟。交代で家にいる', '小さな部屋で、物が少ない'], idle: 'どちらに来るか、二人で待っていた。' },
  ono: { name: '大野さん', season: 2, looks: ['s-ono'], facts: ['先生を辞めて、一日中家にいる', '家じゅうが本。静かな声で話す'], idle: '猫の本を、猫に読んで聞かせた。' },
  hori: { name: '堀さん親子', season: 2, looks: ['s-hori1', 's-hori2'], facts: ['昼は仕事と学校で、夕方まで留守', '帰ると、寝るまで一緒に過ごす'], idle: '息子が、猫の種類を全部言った。' },
  nishimura: { name: '西村さん夫婦', season: 2, looks: ['s-nishimura1', 's-nishimura2'], facts: ['庭のある広い家。年を取った犬がいる', '部屋が余っている。病院は車で五分'], idle: '家の犬の、いびきの話をした。' },
  // 施設の案内を、ほかの言葉でも出すと、知り合える
  yang: { name: 'ヤンさん', season: 1, looks: ['s-yang'], facts: ['大学で、建築を教えている', '天井の高い部屋に、一人暮らし。週の半分は、家で仕事'], idle: '猫の塔の、柱の太さを測って帰った。' },
}
/** 家の話。＋は支度ができていること、－はこれから支度すること */
export const HOMES: Record<NewFamily | PoolFamily | 'yamaguchi' | 'ogawa' | 'hayashi' | 'sakaki' | 'nakano' | 'miura' | 'saeki' | 'mizuno' | 'noda' | 'kataoka', Record<Need, string>> = {
  ...POOL_HOMES,
  yamaguchi: { quiet: '+鳥の声くらいしか、しない家だよ', company: '-昼は畑で、ずっとは居てやれないな', play: '-走り回る相手は、この年だと難しいな', care: '+薬の時間なら、畑仕事より正確だよ', alone: '+猫は、この子だけにするよ', door: '-縁側を、開けたままにする癖があってね' },
  ogawa: { quiet: '-子どもの声が、朝から響くんです', company: '+家には、いつも誰かがいます', play: '+遊ぶ係は、もう決まっています', care: '+薬の表を作って、冷蔵庫に貼ります', alone: '-うちには、二歳の猫がいて', door: '+玄関の内側に、柵を付けてあります' },
  hayashi: { quiet: '+昼は、家じゅう寝静まっています', company: '-夜の間、ひとりにしてしまいます', play: '+帰った朝に、一時間遊べます', care: '-夜勤の日の薬を、どうしようか', alone: '+自分と猫、ひとりずつがいいです', door: '+窓には、全部鍵を足しました' },
  sakaki: { quiet: '+音の出る物は、時計くらいです', company: '+昼も夜も、だいたい家におります', play: '-ひざが悪くて、追いかけられません', care: '+薬は、わたしも毎日飲んでいます', alone: '+猫を迎えるのは、初めての一匹です', door: '-庭の戸が、古くて閉まりにくい' },
  nakano: { quiet: '+午後は、静かに寝ているだけです', company: '-朝は暗いうちに、出てしまうので', play: '+午後いっぱい、付き合えます', care: '-朝の薬の時間に、もう家にいなくて', alone: '+ほかに猫はいません', door: '-戸を開けると、すぐ階段なんです' },
  miura: { quiet: '-友だちが来ると、とてもにぎやかで', company: '+昼から、子どもが帰ってきます', play: '+遊ぶ時間なら、いくらでもあります', care: '-朝は戦争で、薬を忘れそうです', alone: '+ほかに猫はいません', door: '-玄関を、よく開けっぱなしにします' },
  saeki: { quiet: '+静かなのだけが、取り柄の部屋です', company: '-昼は、誰もいない部屋になります', play: '-帰りが遅い日は、遊べないかも', care: '+土曜に、必ず病院へ行けます', alone: '+一人と一匹が、ちょうどいいです', door: '+玄関は、二重になっています' },
  mizuno: { quiet: '+電話も、鳴らないようにしてあります', company: '+今は仕事部屋の戸を開けて、一日中、同じ部屋にいます', play: '+前と違って、一時間ごとに休んで、遊ぶようになりました', care: '+薬は、仕事の締め切りより守ります', alone: '+この部屋に、猫は一匹で十分です', door: '-風を通すのに、窓を開けるんです' },
  noda: { quiet: '+二人とも、声が小さいものですから', company: '+一日中、話し相手がおります', play: '-走る遊びには、もう付き合えませんで', care: '+病院なら、二人とも通い慣れております', alone: '+次の猫は、一匹だけと決めております', door: '+戸締まりは、二人で二回見ております' },
  kataoka: { quiet: '+年上の猫に合わせて、静かな家です', company: '+昼も、年上の猫がそばにいます', play: '-おばあちゃん猫が、びっくりするかしら', care: '+薬なら、毎日やっています', alone: '-猫のいる家では、つらいでしょうか', door: '+戸は、必ず閉める癖がついています' },
  aoki: { quiet: '+一人なので、家では静かです', company: '-勤めの日は、丸一日留守になります', play: '+休みの日は、一日付き合えます', care: '-勤めの日の薬を、頼む人を探します', alone: '+猫は、この子だけです', door: '+戸締まりの確認は、仕事みたいなものです' },
  terada: { quiet: '-朝四時から、機械の音がするんです', company: '+二階に上がれば、いつも誰かいます', play: '+店を閉めたら、二人で遊びます', care: '+時間を守るのは、パンで慣れています', alone: '+猫は、初めてです', door: '-店の戸が、一日中開いたり閉まったりで' },
  fujii: { quiet: '+物が少ないので、音も少ないです', company: '+どちらかは、必ず家にいます', play: '+遊ぶ順番で、もうけんかしました', care: '-病院のお金を、もう少し貯めてから', alone: '+二人と一匹が、ちょうどの部屋です', door: '+戸は一つだけ。合図を決めました' },
  ono: { quiet: '+大きな声は、教室に置いてきました', company: '+一日中、本を読んでいます', play: '-本の山が、崩れてしまうかしら', care: '+予定表を書くのは、得意なんです', alone: '+生徒は、一匹だけにします', door: '+戸の前に、本棚を動かしました' },
  hori: { quiet: '+昼は留守なので、とても静かです', company: '-夕方まで、誰もいなくて', play: '+宿題の後は、全部この子の時間です', care: '+朝と夜なら、二人とも家にいます', alone: '+ほかに猫はいません', door: '+出かける前に、二人で鍵を見ます' },
  nishimura: { quiet: '+離れた部屋を、一つ使えます', company: '+犬も、わたしたちも、一日中います', play: '+廊下が長くて、走り放題です', care: '+病院は、車で五分です', alone: '+犬は寝てばかりで、猫はいません', door: '-犬の出入りで、庭の戸を開けるんです' },
  yang: { quiet: '+図面を引くので、家は静かです', company: '-授業のある日は、夕方まで留守です', play: '+天井まで、猫の道を作りました', care: '+学校の隣が、動物病院なんです', alone: '+一人と一匹で、ちょうどいい部屋です', door: '+玄関の前に、もう一枚戸を作りました' },
}
/** 前の季節に迎えた猫が、もう家にいる時 */
export const HAVE = { alone: 'うちには、もう{cat}がいるから', company: '昼も、{cat}が一緒にいます' }
/** 春の猫に要ること。知っていること二つと、同じ順 */
export const NEEDS: Record<'mugi' | 'sumi' | 'kohaku' | 'kiji' | 'azuki' | 'shiratama' | 'hachi' | 'maru', [Need, Need]> = {
  mugi: ['company', 'quiet'], sumi: ['quiet', 'care'], kohaku: ['company', 'play'], kiji: ['quiet', 'company'], azuki: ['alone', 'quiet'], shiratama: ['door', 'quiet'], hachi: ['company', 'play'], maru: ['care', 'company'],
}
/** 面会で聞けること。猫のことから、どれを聞くかを選ぶ */
export const TOPICS: Record<Need, string> = { quiet: '家の、静かさ', company: '留守の、長さ', play: '遊べる、時間', care: '通院と、薬のこと', alone: 'ほかの猫のこと', door: '戸と、窓のこと' }
/** 二匹なら、留守の間も一緒にいられる */
export const TOGETHER = '二匹なら、留守の間もさみしくないかな'
export const LATER = '支度をして、また会いに来ることになった。'
/** きょうだいの片方が、先に慣れた時 */
export const FOLLOW = ['{mate}が食べる音を聞いて、皿まで来た。', '{mate}の後ろから、顔を出した。', '{mate}のまねをして、人の手に近づいた。']
/** 譲渡した家の人が、入院した時 */
export const OVER = { come: '{family}の家で、入院する人が出た。家が落ち着くまで、{cat}を預かる。', leave: '元気になったと、{family}が迎えに来た。{cat}は、自分から鞄に入った。', stay: '施設の匂いを、覚えていた。写真を撮って、{family}に送った。' }
