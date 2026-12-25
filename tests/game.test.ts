import { describe, expect, it } from 'vitest'
import { TOPIC_IDS } from '../src/data/applicants.ts'
import { CAT_IDS } from '../src/data/cats.ts'
import type { ApplicantId, CatId, TopicId } from '../src/data/types.ts'
import { canNight, canSelfAdopt, heldApplicants, homeCats, money, newGame, offeredConditions, reportView, step, trialRemaining } from '../src/game/engine.ts'
import { endingLines, letterFor, letterTargets } from '../src/game/letters.ts'
import { hasRoom, moneyAtDay30 } from '../src/game/rules.ts'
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
    ...(canSelfAdopt(s) ? homeCats(s).map((cat): Action => ({ type: 'startSelf', cat })) : []),
  ]
  switch (sc.type) {
    case 'cat': return sc.picks.length >= 2 ? next : (['wait', 'reach', 'watch'] as const).map((act) => ({ type: 'care', act }))
    case 'interview': {
      if (sc.step === 'form') return [{ type: 'step', step: 'ask' }]
      const iv = s.interviews[sc.applicant]
      if (sc.step === 'ask') return [{ type: 'step', step: 'decide' },
        ...(iv.asked.length < 3 ? TOPIC_IDS.filter((t) => !iv.asked.includes(t)).map((topic): Action => ({ type: 'ask', topic })) : [])]
      return [
        ...homeCats(s).flatMap((cat): Action[] => {
          const t = offeredConditions(s, sc.applicant, cat).filter((c) => c.available).map((c) => c.topic)
          const sets = [[], ...t.map((x) => [x]), ...t.flatMap((x, i) => t.slice(i + 1).map((y) => [x, y]))]
          return [...sets.map((conditions): Action => ({ type: 'propose', mode: 'trial', cat, conditions })),
            { type: 'propose', mode: 'foster', cat, conditions: [] }]
        }),
        ...(sc.via === 'deadline' ? [{ type: 'lapse' } as Action] : [{ type: 'hold' } as Action]),
        { type: 'decline', reason: 0 },
      ]
    }
    case 'sendoff': return (['blanket', 'scratcher', 'box'] as const).map((item) => ({ type: 'item', item }))
    case 'report': return sc.n === 2 ? next : reportView(s, sc).advice.map((kind) => ({ type: 'advice', kind }))
    case 'deadline': return [{ type: 'reply', applicant: sc.applicant }, { type: 'lapse' }]
    case 'retest': return [{ type: 'retest', yes: true }, { type: 'retest', yes: false }]
    case 'rescue': return (hasRoom(s.places) ? ['accept', 'wait', 'foster'] as const : ['wait', 'foster'] as const).map((choice) => ({ type: 'rescue', choice }))
    case 'self': return [0, 1, 2].map((index) => ({ type: 'selfAnswer', index }))
    default: return next
  }
}

/** 決まった順番で選ぶための、種つきの数列（テスト専用） */
function sequence(seed: number) {
  let x = seed + 1
  return (n: number) => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor((x / 2147483648) * n) }
}

/** 台本：指定した操作があれば選び、なければ無難に進む */
function play(script: {
  ask?: Partial<Record<ApplicantId, TopicId[]>>
  decide?: Partial<Record<ApplicantId, Action>>
  advice?: Action
  retest?: boolean
  selfAdopt?: CatId
  item?: 'blanket' | 'scratcher' | 'box'
}, until: (s: GameState) => boolean = (s) => s.scene?.type === 'album') {
  let s = newGame()
  for (let i = 0; i < 500 && !until(s); i++) {
    const sc = s.scene
    let a: Action = options(s)[0]
    if (!sc && script.selfAdopt && canSelfAdopt(s)) a = { type: 'startSelf', cat: script.selfAdopt }
    if (sc?.type === 'interview') {
      const want = (script.ask?.[sc.applicant] ?? []).filter((t) => !s.interviews[sc.applicant].asked.includes(t))
      if (sc.step === 'ask') a = want[0] ? { type: 'ask', topic: want[0] } : { type: 'step', step: 'decide' }
      if (sc.step === 'decide') a = script.decide?.[sc.applicant] ?? { type: 'decline', reason: 0 }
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
    let late = 0
    for (let seed = 0; seed < 3000; seed++) {
      const pick = sequence(seed)
      let s = newGame()
      let n = 0
      while (s.scene?.type !== 'album') {
        if (n++ >= 400) throw new Error(`seed ${seed}: 終わらない`)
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
      expect(endingLines(s).join('')).not.toMatch(/undefined/)
    }
    expect([...seen].sort()).toEqual(['cat', 'deadline', 'ending', 'formal', 'home', 'interview', 'intro', 'letters', 'neighbor', 'notice', 'payment', 'report', 'rescue', 'retest', 'return', 'self', 'sendoff', 'surgery'])
    expect(late).toBeGreaterThan(0)
  }, 60000)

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
    const s = play({ ask: { miura: ['contact'] }, decide: { miura: trial('kohaku', ['contact']) } }, (x) => x.day === 12)
    expect(s.scene?.type).toBe('surgery')
    expect(s.queue.map((q) => q.type)).toEqual(['formal'])
  })
  it('質問していない話題の条件は選べない', () => {
    const s = play({}, (x) => x.scene?.type === 'interview' && x.scene.step === 'decide')
    expect(step(s, trial('mugi', ['contact']))).toBe(s)
  })
  it('質問した話題には必ず条件が並び、付けられるのは2つまで', () => {
    const s = play({ ask: { miura: ['contact', 'home', 'cost'] } }, (x) => x.scene?.type === 'interview' && x.scene.step === 'decide')
    expect(offeredConditions(s, 'miura', 'mugi').map((o) => o.name)).toEqual(['触り方を約束する', '玄関前に柵を付ける', 'かかりつけの病院を先に決める'])
    expect(offeredConditions(s, 'miura', 'sumi').map((o) => o.topic)).toEqual(['contact', 'home', 'cost'])
    expect(step(s, trial('mugi', ['contact', 'home', 'cost']))).toBe(s)
    expect(step(s, trial('mugi', ['contact', 'cost'])).scene?.type).toBe('sendoff')
  })
  it('1回の場面で選べるのは2回', () => {
    let s = play({}, (x) => x.scene?.type === 'cat')
    s = step(step(s, { type: 'care', act: 'wait' }), { type: 'care', act: 'reach' })
    expect(step(s, { type: 'care', act: 'watch' })).toBe(s)
    expect(s.clues).toHaveLength(2)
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
  it('壊れた保存は読まない', () => {
    for (const raw of [null, '', '{', 'null', '1', '{}', '{"version":2,"day":3}', '{"version":1}']) expect(parseSave(raw)).toBeNull()
    const g = newGame()
    expect(parseSave(JSON.stringify(g))).toEqual(g)
    expect(parseSave(JSON.stringify({ ...g, scene: { type: 'x' } }))).toBeNull()
    expect(parseSave(JSON.stringify({ ...g, places: { ...g.places, mugi: 'x' } }))).toBeNull()
  })
})
