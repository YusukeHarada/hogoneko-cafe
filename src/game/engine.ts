import { ARRANGE, REDO } from '../data/rooms.ts'
import { fixOf, place, settledBy } from './arrange.ts'
import { arrived, CELLS, defaultDecor, FURNITURE_IDS } from '../data/furniture.ts'
import { APPLICANT_IDS, APPLICANTS } from '../data/applicants.ts'
import { CARE_LABELS, CAT_IDS, CATS } from '../data/cats.ts'
import { MATCHES } from '../data/matches.ts'
import { MOMENTS } from '../data/moments.ts'
import { MEDICAL, MONEY } from '../data/money.ts'
import { DAYS, LIMITS, RETEST_DAY, SCHEDULE } from '../data/schedule.ts'
import {
  DECLINE_REASONS, INTRO, REPORT, RESCUE, RETEST, SELF_DONE, SELF_QUESTIONS, TABBY,
} from '../data/texts.ts'
import type { ApplicantId, CardId, CareAct, CatId, Concern, RescueChoice, TopicId } from '../data/types.ts'
import { goOn, newLater, stepLater, type LaterAction } from './chapters.ts'
import { letterTargets } from './letters.ts'
import {
  canOpen, conditionAvailable, hasRoom, keepCost, outcomeOf, remainingConcerns, revealedConcern,
} from './rules.ts'
import type { Action, Clue, GameState, Interview, Pair, Scene, Trial } from './state.ts'

const CARE_ACTS = Object.keys(CARE_LABELS) as CareAct[]

// ---- 参照 ----

export const money = (s: GameState): number => s.ledger.reduce((sum, l) => sum + l.amount, MONEY.start as number)
export const homeCats = (s: GameState): CatId[] => CAT_IDS.filter((c) => s.places[c] === 'home')
export const trialById = (s: GameState, id: number): Trial => s.trials.find((t) => t.id === id)!
export const heldApplicants = (s: GameState): ApplicantId[] =>
  APPLICANT_IDS.filter((a) => s.interviews[a].status === 'held')
export const canSelfAdopt = (s: GameState): boolean =>
  s.day >= DAYS.selfAdoptFrom && s.selfAnswers === null && homeCats(s).length > 0
/** 今日の夜の時間がまだ使えるか。猫と過ごすのにも、訪ねて整えるのにも使う */
export const eveningFree = (s: GameState): boolean => s.nightsLeft > 0 && s.lastNight !== s.day
export const canNight = (s: GameState): boolean =>
  eveningFree(s) && homeCats(s).length > 0

export function trialRemaining(s: GameState, t: Trial) {
  return remainingConcerns(t.applicant, t.cats[0], t.conditions, s.sumiKnown)
}

// ---- 猫と過ごす ----

export type CatScene = Extract<Scene, { type: 'cat' }>
const knows = (s: GameState, cat: CatId, act: CareAct): boolean =>
  s.clues.some((c) => c.kind === 'habit' && c.cat === cat && c.act === act)

/** 今の猫の様子。癖を全部知っていれば null */
export function currentMoment(s: GameState, scene: CatScene): number | null {
  const all = MOMENTS[scene.cat]
  const last = scene.turns.at(-1)
  const from = last && last.moment !== null ? last.moment : 0
  for (let i = 0; i < all.length; i++) {
    const at = (from + i) % all.length
    if (!knows(s, scene.cat, all[at].right)) return at
  }
  return null
}

// ---- 癖と話を重ねる ----

/** 考える時に使える札。見つけた癖と、書類 */
export const knownCards = (s: GameState, cat: CatId): CardId[] =>
  [...CARE_ACTS.filter((a) => knows(s, cat, a)), 'paper']

export function cardText(s: GameState, cat: CatId, card: CardId): string {
  if (card === 'paper') return CATS[cat].paperCard
  const c = s.clues.find((x) => x.kind === 'habit' && x.cat === cat && x.act === card)
  return (c?.kind === 'habit' && c.withoutMugi && CATS[cat].habitWithoutMugi?.[card]) || CATS[cat].habits[card]
}

export function pairResult(applicant: ApplicantId, cat: CatId, card: CardId, topic: TopicId): Pair['result'] {
  const c = MATCHES[applicant][cat].concerns.find((x) => x.topic === topic)
  return !c ? 'none' : c.cards.includes(card) ? 'hit' : 'near'
}

/** この猫について気づいた心配ごと */
export const foundConcerns = (s: GameState, applicant: ApplicantId, cat: CatId): Concern[] =>
  MATCHES[applicant][cat].concerns.filter((c) =>
    s.interviews[applicant].pairs.some((p) => p.result === 'hit' && p.cat === cat && p.topic === c.topic))

/** 家に行って、物の置き方で整える心配ごとのうち、気づいているもの */
export const foundFixes = (s: GameState, applicant: ApplicantId, cat: CatId): Concern[] => foundConcerns(s, applicant, cat).filter((c) => fixOf(applicant, cat, c.topic))

/** 面談で選べる条件。自分で気づいた心配ごとに対応するものだけ */
export function offeredConditions(s: GameState, applicant: ApplicantId, cat: CatId): { concern: Concern; available: boolean }[] {
  return foundConcerns(s, applicant, cat).filter((c) => c.condition !== null && !fixOf(applicant, cat, c.topic))
    .map((concern) => ({ concern, available: conditionAvailable(concern, s.places) }))
}

/** 付けた条件の名前 */
export const conditionName = (t: Trial, topic: TopicId): string =>
  MATCHES[t.applicant][t.cats[0]].concerns.find((c) => c.topic === topic)?.condition ?? ''

export type ReportScene = Extract<Scene, { type: 'report' }>

/** 報告に出す心配ごとと、選べる助言 */
export function reportView(s: GameState, scene: ReportScene) {
  const t = trialById(s, scene.trial)
  const concern = revealedConcern(trialRemaining(s, t).concerns, s.places)
  const addable = concern !== null && conditionAvailable(concern, s.places) ? concern : null
  return {
    trial: t,
    concern,
    addable,
    canVisit: eveningFree(s),
    advice: scene.n === 2 ? [] : ([
      ...(scene.notEating || scene.stage === 'first' ? ['vet' as const] : []),
      ...(scene.notEating ? [] : ['watch' as const]),
      ...(addable && eveningFree(s) ? ['condition' as const] : []),
      ...(t.status === 'foster' ? [] : ['pickup' as const]),
    ]),
  }
}

// ---- 進行 ----

export function newGame(): GameState {
  const interviews = Object.fromEntries(
    APPLICANT_IDS.map((a) => [a, { status: 'none', asked: [], heldDay: null, pairs: [], triesLeft: LIMITS.tries, rethought: false } satisfies Interview]),
  ) as unknown as GameState['interviews']
  return enterDay({
    version: 3, day: 0, epilogue: false, ledger: [], scene: null, queue: [],
    places: { mugi: 'home', sumi: 'home', kohaku: 'home' },
    sumiKnown: false, clues: [], trials: [], interviews,
    nightsLeft: LIMITS.nights, lastNight: 0, rescue: null, tabby: null, selfAnswers: null, opened: null, decor: defaultDecor(), later: null,
  }, 1)
}

const activeTrials = (s: GameState) => s.trials.filter((t) => t.status === 'active')
const fosterTrials = (s: GameState) => s.trials.filter((t) => t.status === 'foster')

/** 次に出来事のある日。なければ null */
export function nextEventDay(s: GameState): number | null {
  const days = [
    ...SCHEDULE.map((d) => d.day),
    ...activeTrials(s).flatMap((t) => [t.startDay + DAYS.report1, t.startDay + DAYS.report2, t.startDay + DAYS.formal]),
    ...fosterTrials(s).map((t) => t.startDay + DAYS.report1),
    ...heldApplicants(s).map((a) => s.interviews[a].heldDay! + DAYS.hold),
  ].filter((d) => d > s.day)
  return days.length > 0 ? Math.min(...days) : null
}

function enterDay(s: GameState, day: number): GameState {
  const active = activeTrials(s)
  const reports: Scene[] = []
  const formals: { scene: Scene; kohaku: boolean }[] = []
  const returns: Scene[] = []
  for (const t of active) {
    const passed = day - t.startDay
    const rest = trialRemaining(s, t)
    if (passed === DAYS.report1) {
      reports.push({ type: 'report', trial: t.id, n: 1, stage: 'first', notEating: rest.illness })
    } else if (passed === DAYS.report2) {
      if (outcomeOf(rest.count) === 'return') returns.push({ type: 'return', trial: t.id })
      else reports.push({ type: 'report', trial: t.id, n: 2, stage: 'first', notEating: false })
    } else if (passed === DAYS.formal) {
      formals.push({ scene: { type: 'formal', trial: t.id }, kohaku: t.cats.includes('kohaku') })
    }
  }
  // 預かりは、3日後に一度だけ様子が届く
  for (const t of fosterTrials(s)) {
    if (day - t.startDay === DAYS.report1) reports.push({ type: 'report', trial: t.id, n: 1, stage: 'first', notEating: trialRemaining(s, t).illness })
  }
  const deadlines: Scene[] = heldApplicants(s)
    .filter((a) => s.interviews[a].heldDay! + DAYS.hold === day)
    .map((applicant) => ({ type: 'deadline', applicant }))
  const fixed: Scene[] = (SCHEDULE.find((d) => d.day === day)?.events ?? []).map((e): Scene => {
    switch (e.type) {
      case 'intro': return { type: 'intro', page: 0 }
      case 'cat': return { type: 'cat', cat: e.cat, turns: [], showing: 'cue', night: false }
      case 'interview': return { type: 'interview', applicant: e.applicant, step: 'form', via: 'first' }
      default: return { type: e.type }
    }
  })
  // 手術の日だけは、こはくの正式譲渡を手術の後にする
  const surgeryToday = fixed.some((f) => f.type === 'surgery')
  const before = formals.filter((f) => !(surgeryToday && f.kohaku)).map((f) => f.scene)
  const after = formals.filter((f) => surgeryToday && f.kohaku).map((f) => f.scene)
  return proceed({ ...s, day, queue: [...reports, ...before, ...returns, ...deadlines, ...fixed, ...after] })
}

/** 次の場面へ。待っている場面がなければ家へ戻る */
function proceed(s: GameState): GameState {
  const [head, ...rest] = s.queue
  if (!head) {
    if (s.opened === null) return { ...s, scene: null }
    // 支払いの後は、残ったトライアルの報告だけを見せて結びへ
    const next = nextEventDay(s)
    if (next !== null) return enterDay({ ...s, scene: null }, next)
    return { ...s, epilogue: true, scene: letterTargets(s).length > 0 ? { type: 'letters', index: 0 } : { type: 'ending' } }
  }
  const t: GameState = { ...s, queue: rest }
  if (head.type === 'cat' && s.places[head.cat] !== 'home') {
    const home = s.trials.find((x) => x.cats.includes(head.cat) && x.status !== 'returned')
    const name = CATS[head.cat].name
    return { ...t, scene: { type: 'notice', title: `${name}のいない日`, lines: [
      `${name}は${home ? APPLICANTS[home.applicant].name + 'の家' : '別の部屋'}にいる。`, '空いた寝床を、日に当てて干した。',
    ] } }
  }
  if (head.type === 'retest' && (s.sumiKnown || !['home', 'foster'].includes(s.places.sumi))) return proceed(t)
  if (head.type === 'tabby' && s.rescue === null) return proceed(t)
  if (head.type === 'interview') {
    return { ...t, scene: head, interviews: { ...s.interviews, [head.applicant]: { ...s.interviews[head.applicant], status: 'open' } } }
  }
  return { ...t, scene: head }
}

// ---- 部品 ----

const notice = (s: GameState, title: string, lines: string[]): GameState => ({ ...s, scene: { type: 'notice', title, lines } })
const pay = (s: GameState, label: string, amount: number): GameState =>
  amount === 0 ? s : { ...s, ledger: [...s.ledger, { day: s.day, label, amount }] }
const setPlaces = (s: GameState, cats: CatId[], place: GameState['places'][CatId]): GameState =>
  ({ ...s, places: { ...s.places, ...Object.fromEntries(cats.map((c) => [c, place])) } })
const patchTrial = (s: GameState, id: number, patch: Partial<Trial>): GameState =>
  ({ ...s, trials: s.trials.map((t) => (t.id === id ? { ...t, ...patch } : t)) })
const setInterview = (s: GameState, a: ApplicantId, patch: Partial<Interview>): GameState =>
  ({ ...s, interviews: { ...s.interviews, [a]: { ...s.interviews[a], ...patch } } })
const sameClue = (a: Clue, b: Clue): boolean =>
  a.cat === b.cat && (a.kind === 'habit'
    ? b.kind === 'habit' && a.act === b.act
    : b.kind === 'home' && a.applicant === b.applicant && a.topic === b.topic)
const addClue = (s: GameState, clue: Clue): GameState =>
  s.clues.some((c) => sameClue(c, clue)) ? s : { ...s, clues: [...s.clues, clue] }
const learnSumi = (s: GameState): GameState =>
  s.sumiKnown ? s : { ...pay(s, MEDICAL.retest, MONEY.retest), sumiKnown: true }
const addTopic = (list: TopicId[], topic: TopicId | undefined): TopicId[] =>
  topic && !list.includes(topic) ? [...list, topic] : list

function bringHome(s: GameState, t: Trial, topics: TopicId[]): GameState {
  let next = setPlaces(patchTrial(s, t.id, { status: 'returned' }), t.cats, 'home')
  for (const topic of topics) next = addClue(next, { kind: 'home', cat: t.cats[0], applicant: t.applicant, topic })
  return next
}

function clueText(applicant: ApplicantId, cat: CatId, topic: TopicId): string {
  return MATCHES[applicant][cat].concerns.find((c) => c.topic === topic)!.clue
}
export { clueText }

/** 選べない操作は、状態をそのまま返す */
export function step(s: GameState, a: Action): GameState {
  const scene = s.scene
  if (scene === null) return stepHome(s, a)

  switch (scene.type) {
    case 'intro':
      if (a.type !== 'next') return s
      return scene.page + 1 < INTRO.length ? { ...s, scene: { type: 'intro', page: scene.page + 1 } } : proceed(s)

    case 'cat': {
      const moment = currentMoment(s, scene)
      if (a.type === 'next') {
        if (scene.showing === 'cue') return moment === null ? proceed(s) : s
        const done = scene.turns.length >= LIMITS.careTurns || (moment === null && scene.turns.at(-1)!.moment !== null)
        return done ? proceed(s) : { ...s, scene: { ...scene, showing: 'cue' } }
      }
      if (a.type !== 'care' || scene.showing !== 'cue') return s
      const hit = moment !== null && MOMENTS[scene.cat][moment].right === a.act
      const withoutMugi = s.places.mugi !== 'home'
      const next = hit ? addClue(s, { kind: 'habit', cat: scene.cat, act: a.act, withoutMugi }) : s
      return { ...next, scene: { ...scene, showing: 'result', turns: [...scene.turns, { moment, act: a.act, hit, withoutMugi }] } }
    }

    case 'interview': return stepInterview(s, scene, a)

    case 'sendoff': {
      if (a.type === 'back') return { ...s, scene: { type: 'interview', applicant: scene.applicant, step: 'decide', via: scene.via } }
      if (a.type !== 'item') return s
      const pairs = MATCHES[scene.applicant][scene.cat].concerns
        .filter((c) => scene.conditions.includes(c.topic) && c.pairWith).map((c) => c.pairWith!)
      const cats = [scene.cat, ...pairs]
      const foster = scene.mode === 'foster'
      const trial: Trial = {
        id: s.trials.length, mode: scene.mode, applicant: scene.applicant, cats, conditions: scene.conditions,
        addedLater: null, item: a.item, startDay: s.day, revealed: [], status: foster ? 'foster' : 'active', layout: null,
      }
      let next = setPlaces({ ...s, trials: [...s.trials, trial] }, cats, foster ? 'foster' : 'trial')
      next = setInterview(next, scene.applicant, { status: 'done' })
      const names = cats.map((c) => CATS[c].name).join('と')
      if (!foster) return { ...next, scene: { type: 'arrange', trial: trial.id, step: 'place', part: 0, tries: 0, layout: {}, visit: false, vet: false } }
      return notice(next, `${names}を送り出す`, [`キャリーの戸を閉める前に、${names}の名前を呼んだ。`, `${names}は、預かり先へ出かけていった。`])
    }

    case 'arrange': return stepArrange(s, scene, a)

    case 'report': return stepReport(s, scene, a)

    case 'formal': {
      if (a.type !== 'next') return s
      const t = trialById(s, scene.trial)
      let next = setPlaces(patchTrial(s, t.id, { status: 'formal' }), t.cats, 'formal')
      for (const c of t.cats) next = pay(next, `${CATS[c].name}の正式譲渡（費用負担の受け取り）`, MONEY.formal)
      return proceed(next)
    }

    case 'return': {
      if (a.type !== 'next') return s
      const t = trialById(s, scene.trial)
      return proceed(bringHome(s, t, trialRemaining(s, t).concerns.map((c) => c.topic)))
    }

    case 'deadline':
      if (a.type === 'reply') {
        return reopen(s, scene.applicant, 'deadline')
      }
      return a.type === 'lapse' ? lapse(s, scene.applicant) : s

    case 'retest':
      if (a.type !== 'retest') return s
      return notice(a.yes ? learnSumi(s) : s, 'すみの再検査', [a.yes ? RETEST.yes : RETEST.no])

    case 'surgery':
      return a.type === 'next' ? proceed(pay(s, MEDICAL.surgery, MONEY.surgery)) : s

    case 'rescue': {
      if (a.type !== 'rescue' || !rescueChoices(s).includes(a.choice)) return s
      const asked = a.choice === 'noda' || a.choice === 'kataoka' ? a.choice : null
      let next = a.choice === 'accept' ? pay(s, MEDICAL.rescue, MONEY.rescue) : asked ? pay(s, MEDICAL.check, MONEY.rescue) : s
      if (asked) next = setInterview(next, asked, { status: 'done' })
      return notice({ ...next, rescue: a.choice }, '保護依頼の電話', [RESCUE.results[a.choice]])
    }

    case 'tabby': {
      const reply = s.rescue && a.type === 'tabby' ? TABBY[s.rescue].replies[a.index] : undefined
      return reply && a.type === 'tabby' ? notice({ ...s, tabby: a.index }, 'キジトラのその後', [reply.text]) : s
    }

    case 'payment': {
      if (a.type !== 'next') return s
      const next = pay(pay(s, '生活費と家賃', MONEY.living), '家と預かり先の猫にかかるお金', keepCost(s.places))
      return proceed({ ...next, opened: canOpen(money(next)) })
    }

    case 'self': {
      if (a.type === 'back' && scene.answers.length === 0) return proceed(s)
      if (a.type !== 'selfAnswer' || !SELF_QUESTIONS[scene.answers.length]?.answers[a.index]) return s
      const answers = [...scene.answers, a.index]
      if (answers.length < SELF_QUESTIONS.length) return { ...s, scene: { ...scene, answers } }
      const name = CATS[scene.cat].name
      const next = pay(setPlaces({ ...s, selfAnswers: answers }, [scene.cat], 'self'), `${name}を引き取る`, MONEY.selfAdopt)
      const last = SELF_QUESTIONS[answers.length - 1].answers[a.index].reply
      return notice(next, `${name}と暮らす`, [last, SELF_DONE, `${name}は、うちの猫になった。`])
    }

    case 'neighbor':
    case 'preview':
    case 'notice':
      return a.type === 'next' ? proceed(s) : s

    case 'letters':
      if (a.type !== 'next') return s
      return scene.index + 1 < letterTargets(s).length
        ? { ...s, scene: { type: 'letters', index: scene.index + 1 } } : { ...s, scene: { type: 'ending' } }
    // 前の記録は第1章の後の「記録」で終わっているので、そこからも続けられる
    case 'ending':
    case 'album':
      if (a.type === 'next' && s.later) { const on = goOn(s.later); return on ? { ...s, later: on.later, scene: on.to } : s }
      return a.type === 'next' && s.later === null ? { ...s, later: newLater(s, kinOf(s)), scene: { type: 'later', step: 'spring', index: 0 } } : s
    case 'later': {
      const r = s.later && stepLater(s.later, scene, a as LaterAction)
      return r ? { ...s, later: r.later, scene: r.to === 'end' ? { type: 'album' } : r.to } : s
    }
  }
}

/** 保護依頼への答え。返事を待ってもらっている家があれば、声をかけられる */
export const rescueChoices = (s: GameState): RescueChoice[] => [
  ...(['noda', 'kataoka'] as const).filter((a) => s.interviews[a].status === 'held'),
  ...(hasRoom(s.places) ? ['accept' as const] : []), 'wait', 'foster',
]

function lapse(s: GameState, applicant: ApplicantId): GameState {
  return notice(setInterview(s, applicant, { status: 'done' }), `${APPLICANTS[applicant].name}からの連絡`, [APPLICANTS[applicant].lapse])
}

/** 保留した返事をする。1回だけ、もう一度考え直せる */
function reopen(s: GameState, applicant: ApplicantId, via: 'home' | 'deadline'): GameState {
  const next = s.interviews[applicant].rethought ? s
    : setInterview(s, applicant, { triesLeft: LIMITS.tries, rethought: true })
  return { ...next, scene: { type: 'interview', applicant, step: 'decide', via } }
}

/** 8日目に見合わせても、すみが家にいれば後から受けられる */
export const canRetest = (s: GameState): boolean =>
  s.scene === null && !s.sumiKnown && s.day >= RETEST_DAY && s.places.sumi === 'home'

function stepHome(s: GameState, a: Action): GameState {
  if (a.type === 'decorate') {
    if (!arrived(s.day).includes(a.item) || !Number.isInteger(a.cell) || a.cell < 0 || a.cell >= CELLS || s.decor[a.item] === a.cell) return s
    // 先に物があれば、場所を入れ替える
    const other = FURNITURE_IDS.find((f) => s.decor[f] === a.cell)
    return { ...s, decor: { ...s.decor, ...(other ? { [other]: s.decor[a.item] } : {}), [a.item]: a.cell } }
  }
  switch (a.type) {
    case 'advanceDay': return enterDay(s, nextEventDay(s)!)
    case 'night':
      if (!canNight(s) || s.places[a.cat] !== 'home') return s
      return { ...s, nightsLeft: s.nightsLeft - 1, lastNight: s.day, scene: { type: 'cat', cat: a.cat, turns: [], showing: 'cue', night: true } }
    case 'reply':
      if (s.interviews[a.applicant].status !== 'held') return s
      return reopen(s, a.applicant, 'home')
    case 'retest': return a.yes && canRetest(s) ? notice(learnSumi(s), 'すみの再検査', [RETEST.yes]) : s
    case 'startSelf':
      if (!canSelfAdopt(s) || s.places[a.cat] !== 'home') return s
      return { ...s, scene: { type: 'self', cat: a.cat, answers: [] } }
    default: return s
  }
}

function stepInterview(s: GameState, scene: Extract<Scene, { type: 'interview' }>, a: Action): GameState {
  const { applicant, via } = scene
  const iv = s.interviews[applicant]
  const person = APPLICANTS[applicant]
  switch (a.type) {
    case 'step': return { ...s, scene: { ...scene, step: a.step } }
    case 'ask':
      if (scene.step !== 'ask' || iv.asked.length >= LIMITS.questions || iv.asked.includes(a.topic)) return s
      return setInterview(s, applicant, { asked: [...iv.asked, a.topic] })
    case 'pair': {
      if (scene.step !== 'think' || iv.triesLeft <= 0 || s.places[a.cat] !== 'home') return s
      if (!iv.asked.includes(a.topic) || !knownCards(s, a.cat).includes(a.card)) return s
      // 気づいた後の話や、同じ組は選び直せない
      if (iv.pairs.some((p) => p.cat === a.cat && p.topic === a.topic && (p.result === 'hit' || p.card === a.card))) return s
      const result = pairResult(applicant, a.cat, a.card, a.topic)
      return setInterview(s, applicant, { triesLeft: iv.triesLeft - 1, pairs: [...iv.pairs, { cat: a.cat, card: a.card, topic: a.topic, result }] })
    }
    case 'propose': {
      if (scene.step !== 'decide' || s.places[a.cat] !== 'home') return s
      const allowed = offeredConditions(s, applicant, a.cat).filter((c) => c.available).map((c) => c.concern.topic)
      const conditions = a.mode === 'foster' ? [] : [...new Set(a.conditions)]
      if (conditions.length > LIMITS.conditions || conditions.some((c) => !allowed.includes(c))) return s
      return { ...s, scene: { type: 'sendoff', applicant, via, mode: a.mode, cat: a.cat, conditions } }
    }
    case 'hold':
      if (scene.step !== 'decide' || via === 'deadline') return s
      if (via === 'home') return proceed(s)
      return notice(setInterview(s, applicant, { status: 'held', heldDay: s.day }), '返事を待ってもらう', [
        person.hold, `${s.day + DAYS.hold}日目まで待ってもらえる。その間に猫の手がかりが増えれば、もう一度考え直せる。`,
      ])
    case 'decline': {
      const d = DECLINE_REASONS[a.reason]
      if (scene.step !== 'decide' || !d) return s
      return notice(setInterview(s, applicant, { status: 'done' }), '今回は見送る', [`「${d.reason}」と、理由を話した。${d.path}`, person.decline])
    }
    case 'lapse':
      return scene.step === 'decide' && via === 'deadline' ? lapse(s, applicant) : s
    default: return s
  }
}

/** 第1章で会った家族。猫を迎えたかどうかは問わない */
export const kinOf = (s: GameState): ApplicantId[] => APPLICANT_IDS.filter((a) => s.interviews[a].status !== 'none')

/** 荷物を置く、一日を見守る、一度だけ置き直す */
function stepArrange(s: GameState, scene: Extract<Scene, { type: 'arrange' }>, a: Action): GameState {
  const t = trialById(s, scene.trial)
  if (scene.step === 'place') {
    if (a.type === 'next') return { ...s, scene: { ...scene, step: 'day', part: 0 } }
    const layout = a.type === 'put' ? place(scene.layout, a.goods, a.spot) : null
    return layout ? { ...s, scene: { ...scene, layout } } : s
  }
  const last = scene.part === 2
  if (a.type === 'redo') return last && scene.tries < REDO ? { ...s, scene: { ...scene, step: 'place', part: 0, tries: scene.tries + 1 } } : s
  if (a.type !== 'next') return s
  if (!last) return { ...s, scene: { ...scene, part: scene.part + 1 } }
  // 約束してもらったことと、置き方で整ったことを合わせる
  const settled = settledBy(t.applicant, t.cats[0], scene.layout)
  const promised = t.conditions.filter((c) => (scene.visit && t.layout === null) || !fixOf(t.applicant, t.cats[0], c))
  const added = scene.visit ? settled.find((c) => !t.conditions.includes(c)) ?? null : null
  const next = patchTrial(s, t.id, { layout: scene.layout, conditions: [...new Set([...promised, ...settled])], addedLater: added ?? t.addedLater })
  const names = t.cats.map((c) => CATS[c].name).join('と')
  const fill = (x: string) => x.replace('{name}', names)
  return scene.visit ? notice(next, `${APPLICANTS[t.applicant].name}の家で`, [REPORT.condition, ...(scene.vet ? [REPORT.vetByApplicant] : [])])
    : notice(next, `${names}を送り出す`, [fill(ARRANGE.leave), fill(ARRANGE.start)])
}

function stepReport(s: GameState, scene: ReportScene, a: Action): GameState {
  const { trial, concern, addable, advice } = reportView(s, scene)
  const revealed = addTopic(trial.revealed, concern?.topic)
  const title = `${APPLICANTS[trial.applicant].name}からの知らせ`
  const seen = patchTrial(s, trial.id, { revealed })
  if (scene.n === 2) return a.type === 'next' ? proceed(seen) : s
  if (a.type !== 'advice' || !(advice as string[]).includes(a.kind)) return s

  switch (a.kind) {
    case 'watch': return notice(seen, title, [REPORT.watch])
    case 'vet':
      // 受診の後に、もう一度だけ助言を選べる
      return { ...(scene.notEating ? learnSumi(seen) : seen), scene: { ...scene, stage: 'afterVet', notEating: false } }
    case 'condition': {
      const c = addable!
      if (fixOf(trial.applicant, trial.cats[0], c.topic)) {
        const visited: GameState = { ...(scene.notEating ? learnSumi(seen) : seen), nightsLeft: s.nightsLeft - 1, lastNight: s.day }
        return { ...visited, scene: { type: 'arrange', trial: trial.id, step: 'place', part: 0, tries: 0, layout: trial.layout ?? {}, visit: true, vet: scene.notEating } }
      }
      const cats = c.pairWith ? [...trial.cats, c.pairWith] : trial.cats
      let next: GameState = { ...seen, nightsLeft: s.nightsLeft - 1, lastNight: s.day }
      next = patchTrial(next, trial.id, { conditions: [...trial.conditions, c.topic], addedLater: c.topic, cats })
      if (c.pairWith) next = setPlaces(next, [c.pairWith], trial.status === 'foster' ? 'foster' : 'trial')
      const lines = [REPORT.condition, `条件を足した：${c.condition}`]
      if (scene.notEating) { next = learnSumi(next); lines.push(REPORT.vetByApplicant) }
      return notice(next, title, lines)
    }
    case 'pickup': {
      let next = bringHome(seen, trial, concern ? [concern.topic] : [])
      const lines = [REPORT.pickup, APPLICANTS[trial.applicant].returning]
      if (scene.notEating) { next = learnSumi(next); lines.push(REPORT.vetAtPickup) }
      if (concern) lines.push(REPORT.homeAgain, `手がかり帳：${concern.clue}`)
      return notice(next, title, lines)
    }
  }
}
