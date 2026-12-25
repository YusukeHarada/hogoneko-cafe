import { APPLICANTS } from '../data/applicants.ts'
import { CAT_IDS } from '../data/cats.ts'
import { MATCHES } from '../data/matches.ts'
import { COMPANION_LETTER, ENDING, FOSTER_REFLECTION, TABBY } from '../data/texts.ts'
import type { CatId } from '../data/types.ts'
import { NEST, ROOMS_OF } from '../data/rooms.ts'
import { nestOf } from './arrange.ts'
import { remainingConcerns } from './rules.ts'
import type { GameState, Trial } from './state.ts'

export interface Letter {
  cat: CatId
  trial: Trial
  body: string
  reflection: string
  /** 相手の家に置いた物の、その後 */
  nest: string | null
}

export const placedTrial = (s: GameState, cat: CatId): Trial | undefined =>
  s.trials.find((t) => t.cats.includes(cat) && (t.status === 'formal' || t.status === 'foster'))

/** お便りが届く猫 */
export const letterTargets = (s: GameState): CatId[] => CAT_IDS.filter((c) => placedTrial(s, c))

export function letterFor(s: GameState, cat: CatId): Letter {
  const trial = placedTrial(s, cat)!
  const person = APPLICANTS[trial.applicant]
  const main = MATCHES[trial.applicant][trial.cats[0]]
  const own = MATCHES[trial.applicant][cat]
  // お便りは受診後のことなので、病状の心配はここでは見ない
  const left = remainingConcerns(trial.applicant, trial.cats[0], trial.conditions, true).concerns
  const companion = cat !== trial.cats[0]

  const nest = trial.layout && nestOf(trial.applicant, cat, trial.layout)

  let opening: string
  if (companion) opening = COMPANION_LETTER[cat]
  else if (trial.status === 'foster') opening = person.fosterLetter + (left[0]?.ongoing ?? '')
  else opening = left[0]?.ongoing ?? main.settled ?? ''
  return { cat, trial, body: opening + own.habit + person.items[trial.item], reflection: reflect(s, trial, companion), nest: nest && NEST[nest.goods].replace('{where}', ROOMS_OF[trial.applicant].spots[nest.spot].name) }
}

function reflect(s: GameState, trial: Trial, companion: boolean): string {
  const asked = s.interviews[trial.applicant].asked
  const heard = APPLICANTS[trial.applicant].heard
  const concerns = MATCHES[trial.applicant][trial.cats[0]].concerns
  const isDone = (topic: string) => (trial.conditions as string[]).includes(topic)
  if (trial.status === 'foster') {
    const added = concerns.find((x) => x.topic === trial.addedLater)
    if (added) return `3日目の知らせを受けて、${added.done}。${FOSTER_REFLECTION}`
    const c = concerns.find((x) => asked.includes(x.topic))
    return c ? `${heard[c.topic]}聞いていた。${FOSTER_REFLECTION}` : FOSTER_REFLECTION
  }
  const byCondition = (c: (typeof concerns)[number]) =>
    trial.addedLater === c.topic ? `3日目の知らせを受けて、${c.done}。`
      : asked.includes(c.topic) && heard[c.topic] ? `${heard[c.topic]}聞き、${c.done}。` : `一日そばで見守って、${c.done}。`
  if (companion) return byCondition(concerns.find((c) => c.pairWith)!)

  const left = concerns.filter((c) => !isDone(c.topic))
  const done = concerns.filter((c) => isDone(c.topic))
  if (left.length === 0) return byCondition(done[0])
  if (asked.includes(left[0].topic)) return `${heard[left[0].topic]}聞いていた。`
  if (done.length > 0) return byCondition(done[0])
  return `${left[0].label}のことは、暮らし始めてからの知らせで分かった。`
}

export function endingLines(s: GameState): string[] {
  const lines = [...(s.opened ? ENDING.opened : ENDING.delayed)]
  if (s.places.mugi === 'home') lines.push(s.opened ? ENDING.mugiOpened : ENDING.mugiDelayed)
  if (s.places.sumi === 'home') lines.push(ENDING.sumi)
  if (s.places.kohaku === 'home') lines.push(ENDING.kohaku)
  const self = CAT_IDS.find((c) => s.places[c] === 'self')
  if (self) lines.push(ENDING.self[self])
  if (s.rescue) lines.push(ENDING.rescue[s.rescue] + (s.tabby === null ? '' : TABBY[s.rescue].replies[s.tabby].after))
  return lines
}
