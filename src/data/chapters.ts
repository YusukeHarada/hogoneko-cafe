// 第2章「保護施設」と第3章「保護猫カフェ」。ここにある言葉はすべて下書き
export type Newcomer = 'azuki' | 'shiratama' | 'hachi' | 'maru'
export type Room = 'sunny' | 'wide' | 'small'
export type Tool = 'cloth' | 'knock' | 'step' | 'play'
export type Rule = 'lift' | 'behind' | 'quiet' | 'few' | 'toys'
export type Guest = 'yamaguchi' | 'ogawa' | 'hayashi'

export const TOOL_LIMIT = 2
export const RULE_LIMIT = 3
export const FLOOR_LIMIT = 3

export const NEWCOMER_IDS: Newcomer[] = ['azuki', 'shiratama', 'hachi', 'maru']
export const NEWCOMERS: Record<Newcomer, { name: string; look: string; came: string; seen: string; note: string }> = {
  azuki: { name: 'あずき', look: 'サビ猫。八歳くらい', came: '多くの猫と暮らしていた家から来た。',
    seen: 'ほかの猫の足音がすると、壁に背をつけて低く唸る。人とふたりになると、手からごはんを食べた。', note: 'ほかの猫がいると、壁に背をつける。人とふたりだと食べる' },
  shiratama: { name: 'しらたま', look: '白猫。三歳くらい', came: '駐車場で、車が近づいても動かなかったという。',
    seen: '戸を閉める音には振り向かない。床を軽くたたくと、顔を上げた。後ろから近づくと、跳び上がる。', note: '音に振り向かない。後ろから来られると驚く' },
  hachi: { name: 'はち', look: '白黒のハチワレ。一歳になる前', came: '物置で、きょうだいと一緒に見つかった。',
    seen: '人が部屋を出ると、戸の前で鳴く。ほかの猫のしっぽを見ると、追いかけずにいられない。', note: 'ひとりになると鳴く。しっぽを追いかける' },
  maru: { name: 'まる', look: '茶と白のぶち。十歳をこえている', came: '飼い主が施設に入り、一緒に行けなかった。',
    seen: '棚の上を見上げて、登らずに座る。日の当たる床が動くと、寝る場所も動く。', note: '高い所を見上げて、登らない。日の当たる床で寝る' },
}

export const ROOM_IDS: Room[] = ['sunny', 'wide', 'small']
export const ROOMS: Record<Room, { name: string; size: number; note: string }> = {
  sunny: { name: '日当たりの部屋', size: 2, note: '窓があり、昼まで床に日が当たる。人はあまり通らない' },
  wide: { name: '広い部屋', size: 2, note: '寝床は高い棚の上。世話の人がよく通る' },
  small: { name: '奥の小部屋', size: 1, note: '一匹だけの部屋。静かで、日は入らない' },
}

export const TOOL_IDS: Tool[] = ['cloth', 'knock', 'step', 'play']
export const TOOLS: Record<Tool, { name: string; note: string }> = {
  cloth: { name: '仕切りの布を掛ける', note: '同じ部屋でも、ほかの猫が見えなくなる' },
  knock: { name: '床をたたいてから近づく', note: '世話をする人みんなの約束にする' },
  step: { name: '棚に踏み台を付ける', note: '低い段をつないで、上まで歩けるようにする' },
  play: { name: '夕方に遊ぶ係を決める', note: '一日一回、疲れるまで付き合う' },
}

/** 一週間の様子。部屋と工夫の組み合わせで決まる */
export const WEEK = {
  azuki: { alone: 'ひとりの部屋で、ごはんを残さず食べた。', cloth: '仕切りの布の向こうで、足を伸ばして寝ていた。', trouble: '壁に背をつけたまま、夜も起きている。ほかの猫の姿が気になるようだ。' },
  shiratama: { fine: '戸の見える場所を選んで、丸くなっている。', knock: '床をたたくと、もう先に顔を上げて待っている。', passing: '世話の人が後ろを通るたび、跳び上がる。', hachi: '後ろから来るはちに、何度も驚いている。' },
  hachi: { together: '同じ部屋の猫が動くと、うれしそうについていく。', play: '夕方にたくさん遊んで、朝まで眠った。', trouble: '夜じゅう、戸の前で鳴いていた。' },
  maru: { sunny: '日の当たる床で、日と一緒に少しずつ動いていた。', step: '踏み台を一段ずつ登って、棚の上で寝ていた。', high: '高い棚を見上げて、下に座っている。', dark: '戸の前に座っている。日の当たる床を探しているようだ。', hachi: 'うとうとするたび、はちにしっぽを取られている。' },
}
export const WEEK_ALL = '四匹とも、それぞれの寝床で眠っている。夜の見回りが、短くなった。'
export const WEEK_LEFT = '気になる様子は、世話の記録に書いた。朝と夕方に、少し長くそばにいることにした。'

export const RULE_IDS: Rule[] = ['lift', 'behind', 'quiet', 'few', 'toys']
export const RULES: Record<Rule, string> = {
  lift: '抱き上げない',
  behind: '後ろから触らない',
  quiet: '小さな声で話す',
  few: '一度に入るのは四人まで',
  toys: 'おもちゃは、店の人と一緒に',
}
/** 店に出た日の様子。rule が貼ってあれば ok、なければ no */
export const FLOOR: Record<Newcomer, { rule: Rule; ok: string; no: string; rest: string }> = {
  azuki: { rule: 'few', ok: '人が少ない時だけ、棚の陰から出てきた。', no: '人の足が増えると、棚の陰から出てこなかった。', rest: '奥で休んだ。戸のガラス越しに、名前を聞いた人がいた。' },
  shiratama: { rule: 'behind', ok: 'みんなが前から手を出した。しらたまは、その匂いをゆっくり確かめた。', no: '後ろから背中を触られて、机の下へ飛びこんだ。', rest: '奥で休んだ。写真の前で、長く立っている人がいた。' },
  hachi: { rule: 'toys', ok: '順番に遊んでもらって、三人目の途中で眠った。', no: '鞄の紐も袖口も、おもちゃにしてしまった。', rest: '奥で休んだ。戸の下から、前足だけが出ていた。' },
  maru: { rule: 'lift', ok: '日の当たる席で寝ていた。隣の人は、本を一冊読み終えた。', no: '抱き上げられて、体をかたくした。', rest: '奥で休んだ。日が動くと、寝る場所も動いた。' },
}
export const QUIET_LINE = '声が小さいと、寝息まで聞こえた。'
export const FLOOR_FINE = '閉店の後、猫たちは水を飲んで、いつもの寝床へ戻った。'

export const GUEST_IDS: Guest[] = ['yamaguchi', 'ogawa', 'hayashi']
export const GUESTS: Record<Guest, { name: string; talk: string[] }> = {
  yamaguchi: { name: '山口さん', talk: ['「古い平屋に、ひとりです。昼は畑に出ています」', '「縁側があって、そこがいちばん暖かいんです」'] },
  ogawa: { name: '小川さん親子', talk: ['「家に、二歳の猫がいます。遊び相手を探しているみたいで」', '子どもは、壁の約束を声に出して読んでいた。「寝る部屋は二階だよ」'] },
  hayashi: { name: '林さん', talk: ['「夜勤なので、昼は寝ていて、夜は家を空けます」', '「静かな部屋です。呼び鈴も、切ってあるくらいで」'] },
}
/** go は迎える話が進む。rule があれば、その約束が貼ってあった時だけ。later は、もう少し会いに来てもらう */
export const TALKS: Record<Guest, Record<Newcomer, { rule?: Rule; go?: string; after?: string; later?: string }>> = {
  yamaguchi: {
    azuki: { go: '「うちは、ほかに誰もいませんよ」あずきは、差し出された手の匂いを長く嗅いだ。', after: '山口さんの家のあずきは、畑から戻る足音を覚えた。' },
    shiratama: { go: '「外に出たら、呼んでも聞こえないんですね」縁側に網を張り、戸を二重にすると決めてくれた。', after: '山口さんは、床を二回たたいてから部屋に入る。しらたまは、もう待っている。' },
    hachi: { later: '「昼のあいだ、ひとりで鳴くのはかわいそうだ」畑の休みに、また会いに来ることになった。' },
    maru: { go: '「段のない家です。私も、もう高い所は登りません」まるは、その横で寝てしまった。', after: '山口さんの家のまるは、縁側の日と一緒に、少しずつ動いている。' },
  },
  ogawa: {
    azuki: { later: '「うちには猫がいるから……」子どもは、戸のガラス越しに小さく手を振った。また会いに来るという。' },
    shiratama: { rule: 'behind', go: '「前から、だよね」子どもが床に座って待つと、しらたまが来た。家の猫とは、部屋を分けて始める。', after: '小川さんの家では、誰もが前から近づく。家の猫まで、そうしている。',
      later: '子どもが後ろから手を伸ばして、しらたまが驚いた。近づき方を覚えに、また来ることになった。' },
    hachi: { go: '「しっぽ、取られちゃうね」家の猫とは、戸越しの挨拶から始めることにした。', after: '小川さんの家では、二匹が順番に追いかけている。夜は、折り重なって寝る。' },
    maru: { rule: 'lift', go: '「だっこはしないんだよ」子どもが教えてくれた。寝床は、一階の窓辺に置くという。', after: '小川さんの家のまるは、一階の窓辺で、宿題が終わるのを待っている。',
      later: '子どもが抱き上げようとして、まるが体をかたくした。触り方を覚えに、また来ることになった。' },
  },
  hayashi: {
    azuki: { go: '「静かなのが好きなら、気が合いそうです」あずきは、初めて自分から膝の横に座った。', after: '林さんの家のあずきは、朝の帰りを玄関で待つ。それから、一緒に昼まで寝る。' },
    shiratama: { go: '「呼び鈴が鳴っても、起きないんですね。私より上手だ」帰った時は、灯りで知らせることにした。', after: '林さんが灯りを二回つけると、しらたまが廊下の奥から歩いてくる。' },
    hachi: { later: '「夜、ひとりにしてしまうな」夜勤のない月に、もう一度来ることになった。' },
    maru: { go: '「昼に日の当たる部屋があります。私は、寝てますけど」低い寝床を、窓の下に置くことにした。', after: '林さんの家のまるは、カーテンの端の、細い日なたで寝ている。' },
  },
}
export const NOT_TODAY = '今日は、猫の話だけをした。「また来ます」と言って、写真を一枚撮っていった。'

export const STORY = {
  spring: { title: '保護施設', lines: ['ひとりで預かれる数には、限りがあった。', '家の中に、人の暮らす場所と分けて、猫の部屋を三つつくった。', '十匹をこえるかもしれない。役所に相談して、届けを出した。'] },
  springLate: '季節がひとつ過ぎて、準備が整った。',
  stay: '先に来た猫たちは、棚の上から見ている。',
  bridge: { title: '会える場所がない', lines: ['施設の戸は、いつも閉まっている。猫が逃げないように。', '「中の子に、会えますか」戸の外で、そう聞かれることが増えた。', '写真だけでは、あの寝顔は伝わらない。'] },
  autumn: { title: '保護猫カフェ', lines: ['猫を見せる店には、登録が要る。動物の仕事をしてきた友人が、責任者になってくれた。', 'お茶を出すための許可も取った。台所と猫の部屋は、戸で分けた。', '猫が休む奥の部屋は、そのまま残した。', '看板を出した。保護猫カフェの開店だ。'] },
  finale: '夕方、店の電話が鳴らない日があった。困っている猫が、一匹もいなかった日かもしれない。',
  finaleEmpty: '猫のいない店で、お茶をいれた。いつか、この店が要らなくなる日のことを考えた。',
  waiting: '{name}は、まだ店にいる。会いに来る人が、少しずつ増えている。',
  next: '明日も、戸を開ける。',
}
