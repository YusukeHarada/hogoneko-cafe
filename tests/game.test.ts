import { COINS, yen } from '../src/loop/data.ts'
import { CASE_IDS } from '../src/data/town.ts'
import { canMove, kinFor, movesOf } from '../src/game/town.ts'
import { finaleLines, fundOf, isDays, ready } from '../src/game/chapters.ts'
import { helpOf, optionsOf } from './shelter.ts'
import { describe, expect, it } from 'vitest'
import { CAT_IDS } from '../src/data/cats.ts'
import { GOODS_IDS, SPOT_IDS, type Layout } from '../src/data/rooms.ts'
import { dayOf, fixOf, place, settledBy } from '../src/game/arrange.ts'
import type { ApplicantId, CatId, TopicId } from '../src/data/types.ts'
import { APPLICANT_IDS, TOPIC_IDS } from '../src/data/applicants.ts'
import { MATCHES } from '../src/data/matches.ts'
import { MOMENTS } from '../src/data/moments.ts'
import { canNight, canRetest, canSelfAdopt, currentMoment, foundConcerns, knownCards, pairResult, heldApplicants, homeCats, money, newGame, offeredConditions, reportView, rescueChoices, step, trialRemaining } from '../src/game/engine.ts'
import { endingLines, letterFor, letterTargets } from '../src/game/letters.ts'
import { moneyAtDay30 } from '../src/game/rules.ts'
import { parseSave } from '../src/game/save.ts'
import type { Action, GameState } from '../src/game/state.ts'

/** 今の場面で選べる操作をすべて挙げる */
function options(s: GameState): Action[] {
  const next: Action[] = [{ type: 'next' }]
  const sc = s.scene
  if (!sc) return [
    { type: 'advanceDay' },
    ...(canNight(s) ? homeCats(s).map((cat): Action => ({ type: 'night', cat })) : []),
    ...heldApplicants(s).map((applicant): Action => ({ type: 'reply', applicant })),
    ...(canRetest(s) ? [{ type: 'retest', yes: true } as Action] : []),
    ...(canSelfAdopt(s) ? homeCats(s).map((cat): Action => ({ type: 'startSelf', cat })) : []),
  ]
  switch (sc.type) {
    case 'cat': return sc.showing === 'result' ? next : [
      ...(['wait', 'reach', 'watch'] as const).map((act): Action => ({ type: 'care', act })),
      ...(currentMoment(s, sc) === null ? next : []),
    ]
    case 'interview': {
      if (sc.step === 'form') return [{ type: 'step', step: 'ask' }]
      const iv = s.interviews[sc.applicant]
      const pairs = homeCats(s).flatMap((cat) => knownCards(s, cat).flatMap((card) => iv.asked.map((topic): Action => ({ type: 'pair', cat, card, topic }))))
        .filter((a) => step(s, a) !== s)
      if (sc.step === 'think') return [{ type: 'step', step: 'decide' }, ...pairs]
      if (sc.step === 'ask') return [{ type: 'step', step: 'think' }, { type: 'step', step: 'decide' },
        ...(iv.asked.length < 3 ? TOPIC_IDS.filter((t) => !iv.asked.includes(t)).map((topic): Action => ({ type: 'ask', topic })) : [])]
      return [
        ...homeCats(s).flatMap((cat): Action[] => {
          const t = offeredConditions(s, sc.applicant, cat).filter((c) => c.available).map((c) => c.concern.topic)
          const sets = [[], ...t.map((x) => [x]), ...t.flatMap((x, i) => t.slice(i + 1).map((y) => [x, y]))]
          return [...sets.map((conditions): Action => ({ type: 'propose', mode: 'trial', cat, conditions })),
            { type: 'propose', mode: 'foster', cat, conditions: [] }]
        }),
        ...(sc.via === 'deadline' ? [{ type: 'lapse' } as Action] : [{ type: 'hold' } as Action]),
        { type: 'decline', reason: 0 },
      ]
    }
    case 'sendoff': return (['blanket', 'scratcher', 'box'] as const).map((item) => ({ type: 'item', item }))
    case 'arrange': return sc.step === 'day' ? [...next, ...(sc.part === 2 && sc.tries === 0 ? [{ type: 'redo' } as Action] : [])]
      : [...next, ...(Object.keys(sc.layout).length > 1 ? [] : GOODS_IDS.flatMap((goods) => [...SPOT_IDS, null].map((spot): Action => ({ type: 'put', goods, spot }))).filter((a) => step(s, a) !== s))]
    case 'report': return sc.n === 2 ? next : reportView(s, sc).advice.map((kind) => ({ type: 'advice', kind }))
    case 'deadline': return [{ type: 'reply', applicant: sc.applicant }, { type: 'lapse' }]
    case 'retest': return [{ type: 'retest', yes: true }, { type: 'retest', yes: false }]
    case 'tabby': return [0, 1].map((index) => ({ type: 'tabby', index }))
    case 'rescue': return rescueChoices(s).map((choice) => ({ type: 'rescue', choice }))
    case 'later': {
      const l = s.later!
      if (isDays(sc.step)) return ready(l, sc.step) ? next : [...optionsOf(l.shelter), ...(l.shelter.day % 3 === 0 ? helpOf(l.shelter).slice(0, 4) : [])].map((x): Action => ({ type: 'shelter', do: x }))
      if (sc.step === 'town') return [...next, ...CASE_IDS.filter((id) => !l.town.cases[id].done && l.town.days > 0).map((id): Action => ({ type: 'openCase', id }))]
      if (sc.step === 'case') return [...next, ...movesOf(l.town, CASE_IDS[sc.index]).filter((m) => canMove(l.town, CASE_IDS[sc.index], m)).map((move): Action => ({ type: 'town', move })), ...kinFor(l.town, CASE_IDS[sc.index]).map(({ who }): Action => ({ type: 'kin', who }))]
      return next
    }
    case 'self': return [0, 1, 2].map((index) => ({ type: 'selfAnswer', index }))
    default: return next
  }
}

/** 決まった順番で選ぶための、種つきの数列（テスト専用） */
function sequence(seed: number) {
  let x = seed + 1
  return (n: number) => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor((x / 2147483648) * n) }
}

/** 台本：指定した操作があれば選び、なければ無難に進む。猫の様子は正しく読み、付ける条件には自分で気づく */
function play(script: {
  ask?: Partial<Record<ApplicantId, TopicId[]>>
  decide?: Partial<Record<ApplicantId, Action>>
  advice?: Action
  retest?: boolean
  selfAdopt?: CatId
  item?: 'blanket' | 'scratcher' | 'box'
}, until: (s: GameState) => boolean = (s) => s.scene?.type === 'ending') {
  let s = newGame()
  for (let i = 0; i < 500 && !until(s); i++) {
    const sc = s.scene
    let a: Action = options(s)[0]
    if (!sc && script.selfAdopt && canSelfAdopt(s)) a = { type: 'startSelf', cat: script.selfAdopt }
    if (sc?.type === 'interview') {
      const want = (script.ask?.[sc.applicant] ?? []).filter((t) => !s.interviews[sc.applicant].asked.includes(t))
      if (sc.step === 'ask') a = want[0] ? { type: 'ask', topic: want[0] } : { type: 'step', step: 'decide' }
      const plan = script.decide?.[sc.applicant]
      if (sc.step === 'ask' && !want[0] && plan?.type === 'propose' && plan.conditions.length > 0) a = { type: 'step', step: 'think' }
      if (sc.step === 'think') {
        a = { type: 'step', step: 'decide' }
        if (plan?.type === 'propose') {
          const topic = plan.conditions.find((t) => !foundConcerns(s, sc.applicant, plan.cat).some((c) => c.topic === t))
          const c = MATCHES[sc.applicant][plan.cat].concerns.find((x) => x.topic === topic)
          const card = c && knownCards(s, plan.cat).find((k) => c.cards.includes(k))
          if (c && card) a = { type: 'pair', cat: plan.cat, card, topic: c.topic }
        }
      }
      const say = script.decide?.[sc.applicant] ?? { type: 'decline', reason: 0 }
      // 物で整えることは、面談ではなく、相手の家で置く
      if (sc.step === 'decide') a = say.type === 'propose' ? { ...say, conditions: say.conditions.filter((t) => !fixOf(sc.applicant, say.cat, t)) } : say
    }
    if (sc?.type === 'cat' && sc.showing === 'cue') {
      const m = currentMoment(s, sc)
      a = m === null ? { type: 'next' } : { type: 'care', act: MOMENTS[sc.cat][m].right }
    }
    if (sc?.type === 'arrange' && sc.step === 'place') {
      const t = s.trials[sc.trial], plan = script.decide?.[t.applicant]
      const want = sc.visit ? t.revealed : plan?.type === 'propose' ? plan.conditions : []
      const f = want.map((x) => fixOf(t.applicant, t.cats[0], x)).find((x) => x && !(sc.layout[x.goods] && x.at.includes(sc.layout[x.goods]!)))
      a = f ? { type: 'put', goods: f.goods, spot: f.at[0] } : { type: 'next' }
    }
    if (sc?.type === 'sendoff') a = { type: 'item', item: script.item ?? 'blanket' }
    if (sc?.type === 'report' && sc.n === 1) a = script.advice && options(s).some((o) => JSON.stringify(o) === JSON.stringify(script.advice)) ? script.advice : { type: 'advice', kind: sc.notEating ? 'vet' : 'watch' }
    if (sc?.type === 'retest') a = { type: 'retest', yes: script.retest ?? false }
    if (sc?.type === 'rescue') a = { type: 'rescue', choice: 'wait' }
    const after = step(s, a)
    expect(after, `${JSON.stringify(sc)} で ${JSON.stringify(a)} が効かない`).not.toBe(s)
    s = after
  }
  expect(until(s)).toBe(true)
  return s
}
const trial = (cat: CatId, conditions: TopicId[] = []): Action => ({ type: 'propose', mode: 'trial', cat, conditions })

describe('通しで遊ぶ', () => {
  it('どの選択でも行き止まりにならず、お金と規則が合う（3000通り）', () => {
    const seen = new Set<string>()
    let late = 0, done = 0
    const funds = new Set<number>()
    for (let seed = 0; seed < 3000; seed++) {
      const pick = sequence(seed)
      let s = newGame()
      let n = 0
      // 第1章は3000通り、第2章からの続きは、そのうち200通り
      const stop = seed % 15 === 0 ? (x: GameState) => x.scene?.type === 'album' : (x: GameState) => x.scene?.type === 'later'
      while (!stop(s)) {
        if (n++ >= 3000) throw new Error(`seed ${seed}: 終わらない`)
        const all = options(s)
        // 家では日を進める方を選びやすくする
        const a = !s.scene && pick(2) === 0 ? all[0] : all[pick(all.length)]
        if (s.scene) seen.add(s.scene.type); else seen.add('home')
        const after = step(s, a)
        if (after === s) throw new Error(`seed ${seed}: ${JSON.stringify(s.scene)} で ${JSON.stringify(a)} が効かない`)
        // 途中で保存して読み直しても同じ
        const raw = JSON.stringify(after)
        if (JSON.stringify(parseSave(raw)) !== raw) throw new Error(`seed ${seed}: 保存して読むと変わる`)
        s = after
      }
      expect(s.day).toBeGreaterThanOrEqual(30)
      if (s.day > 30) late++
      expect(Object.values(s.places)).not.toContain('trial')
      const at30 = 230 + s.ledger.filter((l) => l.day <= 30).reduce((x, l) => x + l.amount, 0)
      expect(s.opened).toBe(at30 >= 200)
      funds.add(fundOf(s))
      expect(s.ledger.filter((l) => l.label === 'こはくの手術')).toHaveLength(1)
      for (const c of CAT_IDS) {
        const homes = s.trials.filter((t) => t.cats.includes(c) && t.status !== 'returned')
        expect(homes.length).toBe(['formal', 'foster'].includes(s.places[c]) ? 1 : 0)
      }
      for (const cat of letterTargets(s)) {
        const l = letterFor(s, cat)
        expect(l.body + l.reflection).not.toMatch(/undefined|null/)
        if (l.trial.status === 'formal') expect(trialRemaining(s, l.trial).count).toBeLessThanOrEqual(1)
      }
      expect(s.later!.shelter.season > 0 || s.later!.shelter.day > 0 || s.later!.shelter.coins === fundOf(s)).toBe(true)
      expect(finaleLines(s.later!).join('')).not.toMatch(/undefined|\{/)
      if (s.scene?.type === 'album') { done++; expect(s.later!.shelter).toMatchObject({ season: 2, phase: 'end' }); for (const x of s.later!.shelter.notes) expect(x.text).not.toMatch(/undefined|\{/) }
      expect(endingLines(s).join('')).not.toMatch(/undefined/)
    }
    expect([...seen].sort()).toEqual(['arrange', 'cat', 'deadline', 'ending', 'formal', 'home', 'interview', 'intro', 'later', 'letters', 'neighbor', 'notice', 'payment', 'preview', 'report', 'rescue', 'retest', 'return', 'self', 'sendoff', 'surgery', 'tabby'])
    expect(late).toBeGreaterThan(0)
    expect(done).toBe(200)
    // 第1章のやりくりで、施設の最初のお金が変わる。いちばん少なくても、始められる額がある
    expect(Math.min(...funds)).toBe(COINS.start)
    expect(funds.size).toBeGreaterThan(2)
    expect(Math.max(...funds)).toBeLessThanOrEqual(160)
  }, 300_000)

  it('第1章の残りが、施設の最初のお金になる。医療費は戻るので、治療をしても減らない', () => {
    const book = (...x: [string, number][]) => ({ ledger: x.map(([label, amount]) => ({ day: 1, label, amount })) }), base: [string, number][] = [['生活費と家賃', -20], ['こはくの手術', -3]]
    expect(fundOf(book(...base, ['家と預かり先の猫にかかるお金', -6]))).toBe(40)
    expect(fundOf(book(...base, ['家と預かり先の猫にかかるお金', -4], ['むぎの正式譲渡（費用負担の受け取り）', 2]))).toBe(80)
    expect(fundOf(book(...base, ['すみの再検査と薬', -10]))).toBe(fundOf(book(...base)))
    // 足りなくても、始められる額がある
    expect(fundOf(book(...base, ['むぎを引き取る', -10], ['家と預かり先の猫にかかるお金', -4]))).toBe(COINS.start)
    expect([yen(130), yen(0), yen(2)]).toEqual(['130,000円', '0円', '2,000円'])
  })
  it('同じ選択なら同じ結果になる', () => {
    const script = { decide: { miura: trial('mugi') } }
    expect(play(script)).toEqual(play(script))
  })

  it('検算表の、実際に遊べる場合と一致する', () => {
    const all = {
      ask: { miura: ['contact', 'home'], mizuno: ['home'], noda: ['future'] } as Partial<Record<ApplicantId, TopicId[]>>,
      decide: { miura: trial('mugi', ['contact', 'home']), mizuno: trial('sumi', ['home']), noda: trial('kohaku', ['future']) },
    }
    const none = play({})
    expect(money(none)).toBe(201)
    expect(money(play({ retest: true, ...all }))).toBe(203)
    // 再検査なしで送り出すと、報告の時に受診するので同じ203になる
    expect(money(play(all))).toBe(203)
    const self = { ...all, decide: { miura: all.decide.miura, noda: all.decide.noda }, selfAdopt: 'sumi' as const }
    expect(money(play(self))).toBe(moneyAtDay30({ retest: false, formal: 2, kept: 0, self: 1 }))
    expect(money(play({ ...self, retest: true }))).toBe(191)
    expect(money(play({ ...all, decide: { miura: all.decide.miura, noda: all.decide.noda }, retest: true }))).toBe(199)
  })
})

describe('個別の場面', () => {
  it('仕様書の文例どおりのお便りになる（むぎ、三浦さん）', () => {
    const s = play({ ask: { miura: ['contact', 'home'] }, decide: { miura: trial('mugi', ['contact', 'home']) } })
    const l = letterFor(s, 'mugi')
    expect(l.body).toBe('むぎは今も抱っこが嫌いです。でも、息子がトイレに入ると必ず前で待っています。「ぼくのこと、待ってるんだよ」と毎日自慢されます。もらった毛布は、端がもうぼろぼろです。')
    expect(l.reflection).toBe('「抱っこして寝たい」という話を聞き、触り方を約束してもらった。')
  })
  it('こはく、野田さん、試行錯誤中', () => {
    const s = play({ ask: { noda: ['future', 'household'] }, decide: { noda: trial('kohaku', ['future']) } })
    const l = letterFor(s, 'kohaku')
    expect(l.body).toContain('朝の5時に起こされております。遊び相手は、週末に来る娘の役目になりました。くたびれますが、家の中に音があるのは良いものです。')
    expect(l.reflection).toBe('走り回る子の相手が心配だと聞いていた。')
  })
  it('心配ごとが2つ残ると7日後に戻り、手がかりが増える', () => {
    const s = play({ decide: { miura: trial('mugi') } }, (x) => x.day === 9 && x.scene?.type === 'return')
    const back = step(s, { type: 'next' })
    expect(back.places.mugi).toBe('home')
    expect(back.clues.filter((c) => c.kind === 'home').map((c) => c.kind === 'home' && c.topic)).toEqual(['contact', 'home'])
  })
  it('3日後に条件を1つ足せば、正式譲渡になる', () => {
    const s = play({ decide: { miura: trial('mugi') }, advice: { type: 'advice', kind: 'condition' } })
    expect(s.places.mugi).toBe('formal')
  })
  it('3日後に「2匹で迎える」を足すと、もう1匹も行く', () => {
    const s = play({ decide: { saeki: trial('kohaku') }, advice: { type: 'advice', kind: 'condition' } })
    expect([s.places.kohaku, s.places.mugi]).toEqual(['formal', 'formal'])
    expect(letterFor(s, 'mugi').reflection).toBe('3日目の知らせを受けて、むぎと2匹で迎えてもらった。')
  })
  it('食べない報告は再検査なしのすみだけ。見守りは選べず、どれを選んでも受診する', () => {
    const at = play({ ask: { mizuno: ['home'] }, decide: { mizuno: trial('sumi') } }, (x) => x.scene?.type === 'report')
    if (at.scene?.type !== 'report') throw new Error()
    expect(at.scene.notEating).toBe(true)
    const { advice } = reportView(at, at.scene)
    expect(advice).toEqual(['vet', 'condition', 'pickup'])
    for (const kind of advice) {
      const after = step(at, { type: 'advice', kind })
      expect(after.sumiKnown).toBe(true)
      expect(money(at) - money(after)).toBe(10)
    }
  })
  it('12日目は、手術の後にこはくの正式譲渡', () => {
    const s = play({ decide: { miura: trial('kohaku') }, advice: { type: 'advice', kind: 'condition' } }, (x) => x.day === 12)
    expect(s.scene?.type).toBe('surgery')
    expect(s.queue.map((q) => q.type)).toEqual(['formal'])
  })
  it('質問していない話題の条件は選べない', () => {
    const s = play({}, (x) => x.scene?.type === 'interview' && x.scene.step === 'decide')
    expect(step(s, trial('mugi', ['contact']))).toBe(s)
  })
  it('様子に合う行動だけが癖につながる。外しても、同じ様子をもう一度見られる', () => {
    let s = play({}, (x) => x.scene?.type === 'cat')
    s = step(s, { type: 'care', act: 'watch' })
    expect(s.clues).toHaveLength(0)
    s = step(step(s, { type: 'next' }), { type: 'care', act: 'wait' })
    expect(s.clues).toEqual([{ kind: 'habit', cat: 'mugi', act: 'wait', withoutMugi: false }])
    s = step(step(s, { type: 'next' }), { type: 'care', act: 'reach' })
    expect(s.clues).toHaveLength(2)
    expect(step(s, { type: 'next' }).scene).toBeNull()
  })
  it('癖と話を重ねると、条件を付けられるようになる', () => {
    const start = play({ ask: { miura: ['contact', 'home', 'cost'] } }, (x) => x.scene?.type === 'interview' && x.scene.step === 'decide')
    expect(step(start, trial('mugi', ['contact']))).toBe(start)
    let s = step(start, { type: 'step', step: 'think' })
    s = step(s, { type: 'pair', cat: 'mugi', card: 'reach', topic: 'cost' })
    s = step(s, { type: 'pair', cat: 'mugi', card: 'wait', topic: 'contact' })
    s = step(s, { type: 'pair', cat: 'mugi', card: 'reach', topic: 'contact' })
    expect(s.interviews.miura.pairs.map((p) => p.result)).toEqual(['none', 'near', 'hit'])
    expect(step(s, { type: 'pair', cat: 'mugi', card: 'watch', topic: 'home' })).toBe(s)
    s = step(s, { type: 'step', step: 'decide' })
    expect(offeredConditions(s, 'miura', 'mugi').map((o) => o.concern.condition)).toEqual(['触り方を約束する'])
    expect(step(s, trial('mugi', ['contact'])).scene?.type).toBe('sendoff')
  })
  it('知らない癖と、聞いていない話は使えない', () => {
    const s = step(play({ ask: { saeki: ['absent'] } }, (x) => x.day === 5 && x.scene?.type === 'interview' && x.scene.step === 'decide'), { type: 'step', step: 'think' })
    expect(step(s, { type: 'pair', cat: 'sumi', card: 'wait', topic: 'absent' })).toBe(s)
    expect(step(s, { type: 'pair', cat: 'kohaku', card: 'paper', topic: 'future' })).toBe(s)
    expect(step(s, { type: 'pair', cat: 'kohaku', card: 'watch', topic: 'absent' })).not.toBe(s)
  })
  it('保留すると、一度だけ考え直せる', () => {
    let s = play({ ask: { miura: ['cost', 'absent', 'future'] } }, (x) => x.scene?.type === 'interview' && x.scene.step === 'decide')
    s = step(s, { type: 'step', step: 'think' })
    for (const topic of ['cost', 'absent', 'future'] as const) s = step(s, { type: 'pair', cat: 'mugi', card: 'reach', topic })
    expect(s.interviews.miura.triesLeft).toBe(0)
    s = step(step(step(s, { type: 'step', step: 'decide' }), { type: 'hold' }), { type: 'next' })
    s = step(s, { type: 'reply', applicant: 'miura' })
    expect(s.interviews.miura.triesLeft).toBe(3)
    s = step(step(s, { type: 'step', step: 'think' }), { type: 'pair', cat: 'mugi', card: 'wait', topic: 'cost' })
    s = step(step(step(s, { type: 'step', step: 'decide' }), { type: 'hold' }), { type: 'reply', applicant: 'miura' })
    expect(s.interviews.miura.triesLeft).toBe(2)
  })
  it('報告で条件を足すと、夜の時間を1回使う。残っていなければ選べない', () => {
    const at = play({ decide: { miura: trial('mugi') } }, (x) => x.scene?.type === 'report')
    const after = step(at, { type: 'advice', kind: 'condition' })
    expect(after.nightsLeft).toBe(at.nightsLeft - 1)
    const none = { ...at, nightsLeft: 0 }
    expect(step(none, { type: 'advice', kind: 'condition' })).toBe(none)
  })
  it('どの心配ごとにも、気づける札がある', () => {
    for (const a of APPLICANT_IDS) for (const cat of CAT_IDS) for (const c of MATCHES[a][cat].concerns) {
      expect(c.cards.length).toBeGreaterThan(0)
      for (const card of c.cards) expect(pairResult(a, cat, card, c.topic)).toBe('hit')
    }
    for (const cat of CAT_IDS) expect(new Set(MOMENTS[cat].map((m) => m.right)).size).toBe(3)
  })
  it('引き取りは8日目から。1匹だけ', () => {
    const early = play({}, (x) => x.scene === null && x.day === 5)
    expect(canSelfAdopt(early)).toBe(false)
    const s = play({ selfAdopt: 'mugi' })
    expect(s.places.mugi).toBe('self')
    expect(canSelfAdopt(s)).toBe(false)
  })
  it('保留は7日後が最後の機会', () => {
    const s = play({ decide: { miura: { type: 'hold' } } }, (x) => x.scene?.type === 'deadline')
    expect(s.day).toBe(9)
    const re = step(s, { type: 'reply', applicant: 'miura' })
    expect(step(re, { type: 'hold' })).toBe(re)
    expect(step(re, { type: 'lapse' }).interviews.miura.status).toBe('done')
  })
  it('満員なら電話の猫を受け入れられない', () => {
    const s = play({}, (x) => x.scene?.type === 'rescue')
    expect(step(s, { type: 'rescue', choice: 'accept' })).toBe(s)
  })
  it('模様替えは、届いた物だけ動かせて、先にある物とは入れ替わる', () => {
    const s = { ...newGame(), scene: null, queue: [] } as GameState
    const t = step(s, { type: 'decorate', item: 'box', cell: s.decor.tower })
    expect([t.decor.box, t.decor.tower]).toEqual([s.decor.tower, s.decor.box])
    expect({ ...t, decor: s.decor }).toEqual(s)
    expect(step(s, { type: 'decorate', item: 'counter', cell: 2 })).toBe(s)
    expect(step(s, { type: 'decorate', item: 'box', cell: 12 })).toBe(s)
    const { decor: _, ...old } = s
    expect(parseSave(JSON.stringify(old))?.decor).toEqual(s.decor)
  })
  it('すみの再検査は、見合わせた後でも、家にいる間は一度だけ受けられる', () => {
    const home = { ...newGame(), scene: null, queue: [] } as GameState
    expect(step(home, { type: 'retest', yes: true })).toBe(home)
    const s = { ...home, day: 10 }
    expect(canRetest({ ...s, places: { ...s.places, sumi: 'trial' } })).toBe(false)
    const t = step(s, { type: 'retest', yes: true })
    expect([t.sumiKnown, money(t) - money(s), t.scene?.type]).toEqual([true, -10, 'notice'])
    const back = step(t, { type: 'next' })
    expect(back.scene).toBeNull()
    expect(canRetest(back)).toBe(false)
  })
  it('預かりは3日後に一度だけ様子が届き、猫は戻らない。整えたことはお便りに残る', () => {
    const foster = (cat: CatId): Action => ({ type: 'propose', mode: 'foster', cat, conditions: [] })
    const at = play({ decide: { miura: foster('mugi') } }, (x) => x.scene?.type === 'report')
    expect(at.day).toBe(5)
    if (at.scene?.type !== 'report') throw new Error()
    expect(reportView(at, at.scene).advice).toEqual(['vet', 'watch', 'condition'])
    expect(step(at, { type: 'advice', kind: 'pickup' })).toBe(at)

    const watched = play({ decide: { miura: foster('mugi') } })
    expect([watched.places.mugi, watched.trials.length]).toEqual(['foster', 1])
    expect(letterFor(watched, 'mugi').body).toContain('まだあきらめきれないようです')
    const fixed = play({ decide: { miura: foster('mugi') }, advice: { type: 'advice', kind: 'condition' } })
    expect(letterFor(fixed, 'mugi').reflection).toBe('3日目の知らせを受けて、触り方を約束してもらった。正式な譲渡ではなく、預かりとして託した。')
    expect(letterFor(fixed, 'mugi').body).not.toContain('まだあきらめきれないようです')

    const two = play({ decide: { saeki: foster('kohaku') }, advice: { type: 'advice', kind: 'condition' } })
    expect([two.places.kohaku, two.places.mugi]).toEqual(['foster', 'foster'])
    const sick = play({ decide: { mizuno: foster('sumi') } }, (x) => x.scene?.type === 'report')
    expect(step(sick, { type: 'advice', kind: 'vet' }).sumiKnown).toBe(true)
  })
  it('保護依頼では、返事を待ってもらっている家にも声をかけられ、その後が結びに残る', () => {
    const until = (x: GameState) => x.scene?.type === 'rescue'
    expect(rescueChoices(play({}, until))).toEqual(['wait', 'foster'])
    const s = play({ decide: { noda: { type: 'hold' }, kataoka: { type: 'hold' } } }, until)
    expect(rescueChoices(s)).toEqual(['noda', 'kataoka', 'wait', 'foster'])
    let t = step(s, { type: 'rescue', choice: 'noda' })
    expect([t.interviews.noda.status, t.interviews.kataoka.status, money(t) - money(s)]).toEqual(['done', 'held', -2])
    while (t.scene?.type !== 'tabby') t = step(t, options(t)[0])
    expect(t.day).toBe(24)
    t = step(t, { type: 'tabby', index: 0 })
    expect(endingLines({ ...t, opened: true }).at(-1)).toContain('柱の爪跡')
    while (t.scene?.type !== 'preview') t = step(t, options(t)[0])
    expect(t.day).toBe(27)
  })
  it('壊れた保存は読まない', () => {
    for (const raw of [null, '', '{', 'null', '1', '{}', '{"version":3,"day":3}', '{"version":2}']) expect(parseSave(raw)).toBeNull()
    const g = newGame()
    expect(parseSave(JSON.stringify(g))).toEqual(g)
    expect(parseSave(JSON.stringify({ ...g, scene: { type: 'x' } }))).toBeNull()
    expect(parseSave(JSON.stringify({ ...g, places: { ...g.places, mugi: 'x' } }))).toBeNull()
  })
})

/** 荷物を三つまで置く、すべての置き方 */
const layouts: Layout[] = [{}, ...GOODS_IDS.flatMap((g) => SPOT_IDS.map((q): Layout => ({ [g]: q })))]
for (let n = 0; n < 2; n++) for (const l of [...layouts]) for (const g of GOODS_IDS) for (const q of SPOT_IDS) {
  if (Object.keys(l).length === n + 1 && !(g in l) && !Object.values(l).includes(q) && GOODS_IDS.indexOf(g) > Math.max(...Object.keys(l).map((k) => GOODS_IDS.indexOf(k as 'bed')))) layouts.push({ ...l, [g]: q })
}

describe('家を整える', () => {
  const pairs = APPLICANT_IDS.flatMap((a) => CAT_IDS.map((c) => [a, c] as const))
  it('どの家でも、整う置き方は二通り以上あり、どんな置き方でもよいわけではない', () => {
    expect(new Set(layouts.map((l) => JSON.stringify(l))).size).toBe(layouts.length)
    for (const [a, c] of pairs) {
      const all = MATCHES[a][c].concerns.filter((x) => fixOf(a, c, x.topic))
      if (all.length === 0) continue
      const good = layouts.filter((l) => settledBy(a, c, l).length === all.length)
      expect(good.length, `${a} ${c}`).toBeGreaterThan(20)
      expect(good.length / layouts.length, `${a} ${c}`).toBeLessThan(0.3)
    }
  })
  it('物で整うのは、整えられる心配ごとだけ。約束で整うものとは重ならない', () => {
    for (const [a, c] of pairs) for (const x of MATCHES[a][c].concerns) if (fixOf(a, c, x.topic)) { expect(x.condition).not.toBeNull(); expect(x.pairWith).toBeUndefined() }
  })
  it('どの置き方でも、朝昼夜の様子が必ず出る', () => {
    for (const [a, c] of pairs) for (const l of layouts) {
      const d = dayOf(a, c, l)
      expect(d.map((m) => m.part)).toEqual(['morning', 'noon', 'night'])
      for (const m of d) { expect(m.text.length, `${a} ${c} ${m.part}`).toBeGreaterThan(8); expect(m.text).not.toMatch(/\{|undefined/) }
    }
  })
  it('荷物は三つまで。物のある所に置くと入れ替わる', () => {
    const l: Layout = { fence: 'door', bed: 'rug', den: 'corner' }
    expect(place(l, 'tower', 'window')).toBeNull()
    expect(place(l, 'tower', 'rug')).toEqual({ fence: 'door', den: 'corner', tower: 'rug' })
    expect(place(l, 'bed', 'corner')).toEqual({ fence: 'door', bed: 'corner', den: 'rug' })
    expect(place(l, 'bed', null)).toEqual({ fence: 'door', den: 'corner' })
  })
  it('置き直せるのは一度だけ。整った置き方で、心配ごとが消える', () => {
    let s = play({ decide: { miura: trial('mugi') } }, (x) => x.scene?.type === 'arrange')
    const go = (a: Action) => { const n = step(s, a); expect(n).not.toBe(s); s = n }
    const watchDay = () => { for (let i = 0; i < 3; i++) if (!(s.scene?.type === 'arrange' && s.scene.step === 'day' && s.scene.part === 2)) go({ type: 'next' }) }
    watchDay(); go({ type: 'redo' }); go({ type: 'put', goods: 'fence', spot: 'path' }); watchDay()
    expect(step(s, { type: 'redo' })).toBe(s)
    expect(parseSave(JSON.stringify(s))).toEqual(s)
    go({ type: 'next' })
    expect(s.trials[0].conditions).toEqual(['home'])
    expect(s.trials[0].layout).toEqual({ fence: 'path' })
    expect(trialRemaining(s, s.trials[0]).concerns.map((c) => c.topic)).toEqual(['contact'])
  })
  it('整える遊びがなかった頃の記録も、続きから遊べる', () => {
    const s = play({ decide: { miura: trial('mugi') } }, (x) => x.scene?.type === 'report')
    const old = JSON.parse(JSON.stringify(s)); delete old.trials[0].layout
    expect(parseSave(JSON.stringify(old))!.trials[0].layout).toBeNull()
  })
})
