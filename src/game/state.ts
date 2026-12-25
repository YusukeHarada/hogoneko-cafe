import type { ApplicantId, CareAct, CatId, ItemId, RescueChoice, TopicId } from '../data/types.ts'
import type { CatPlaces } from './rules.ts'

export interface Trial {
  id: number
  mode: 'trial' | 'foster'
  applicant: ApplicantId
  /** 先頭が面談で決めた猫。2匹で迎えた場合は2匹 */
  cats: CatId[]
  conditions: TopicId[]
  addedLater: TopicId | null
  item: ItemId
  startDay: number
  revealed: TopicId[]
  status: 'active' | 'formal' | 'returned' | 'foster'
}

export interface Interview {
  status: 'none' | 'open' | 'held' | 'done'
  asked: TopicId[]
  heldDay: number | null
}

export type Clue =
  | { kind: 'habit'; cat: CatId; act: CareAct; withoutMugi: boolean }
  | { kind: 'home'; cat: CatId; applicant: ApplicantId; topic: TopicId }

/** 面談に戻ってきた経路。first=最初の面談、home=家から返事、deadline=返事の期限 */
export type InterviewVia = 'first' | 'home' | 'deadline'

export type Scene =
  | { type: 'intro'; page: number }
  | { type: 'cat'; cat: CatId; picks: { act: CareAct; again: boolean; withoutMugi: boolean }[]; night: boolean }
  | { type: 'interview'; applicant: ApplicantId; step: 'form' | 'ask' | 'decide'; via: InterviewVia }
  | { type: 'sendoff'; applicant: ApplicantId; via: InterviewVia; mode: 'trial' | 'foster'; cat: CatId; conditions: TopicId[] }
  | { type: 'report'; trial: number; n: 1 | 2; stage: 'first' | 'afterVet'; notEating: boolean }
  | { type: 'formal'; trial: number }
  | { type: 'return'; trial: number }
  | { type: 'deadline'; applicant: ApplicantId }
  | { type: 'retest' }
  | { type: 'neighbor' }
  | { type: 'surgery' }
  | { type: 'rescue' }
  | { type: 'payment' }
  | { type: 'self'; cat: CatId; answers: number[] }
  | { type: 'notice'; title: string; lines: string[] }
  | { type: 'letters'; index: number }
  | { type: 'ending' }
  | { type: 'album' }

export interface GameState {
  version: 1
  day: number
  epilogue: boolean
  ledger: { day: number; label: string; amount: number }[]
  /** null は家の画面 */
  scene: Scene | null
  queue: Scene[]
  places: CatPlaces
  sumiKnown: boolean
  clues: Clue[]
  trials: Trial[]
  interviews: Record<ApplicantId, Interview>
  nightsLeft: number
  lastNight: number
  rescue: RescueChoice | null
  selfAnswers: number[] | null
  opened: boolean | null
}

export type Action =
  | { type: 'next' }
  | { type: 'care'; act: CareAct }
  | { type: 'ask'; topic: TopicId }
  | { type: 'step'; step: 'ask' | 'decide' }
  | { type: 'propose'; mode: 'trial' | 'foster'; cat: CatId; conditions: TopicId[] }
  | { type: 'back' }
  | { type: 'item'; item: ItemId }
  | { type: 'hold' }
  | { type: 'decline'; reason: number }
  | { type: 'lapse' }
  | { type: 'advice'; kind: 'watch' | 'condition' | 'vet' | 'pickup' }
  | { type: 'retest'; yes: boolean }
  | { type: 'rescue'; choice: RescueChoice }
  | { type: 'advanceDay' }
  | { type: 'night'; cat: CatId }
  | { type: 'reply'; applicant: ApplicantId }
  | { type: 'startSelf'; cat: CatId }
  | { type: 'selfAnswer'; index: number }
