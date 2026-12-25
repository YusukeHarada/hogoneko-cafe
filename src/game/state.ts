import type { Later, LaterAction, LaterScene } from './chapters.ts'
import type { ApplicantId, CardId, CareAct, CatId, ItemId, RescueChoice, TopicId } from '../data/types.ts'
import type { Decor, FurnitureId } from '../data/furniture.ts'
import type { CatPlaces } from './rules.ts'
import type { GoodsId, Layout, SpotId } from '../data/rooms.ts'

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
  /** 相手の家に置いた物。整える遊びがなかった頃の記録では null */
  layout: Layout | null
}

/** 癖と話を重ねた記録。hit=気づいた、near=話は合っているが札が違う、none=ぶつからない */
export interface Pair {
  cat: CatId
  card: CardId
  topic: TopicId
  result: 'hit' | 'near' | 'none'
}

/** 猫と過ごした時の1回分。moment が null なら、癖を全部知った後 */
export interface Turn {
  moment: number | null
  act: CareAct
  hit: boolean
  withoutMugi: boolean
}

export interface Interview {
  status: 'none' | 'open' | 'held' | 'done'
  asked: TopicId[]
  heldDay: number | null
  pairs: Pair[]
  triesLeft: number
  /** 保留の後、考え直す機会をもう使ったか */
  rethought: boolean
}

export type Clue =
  | { kind: 'habit'; cat: CatId; act: CareAct; withoutMugi: boolean }
  | { kind: 'home'; cat: CatId; applicant: ApplicantId; topic: TopicId }

/** 面談に戻ってきた経路。first=最初の面談、home=家から返事、deadline=返事の期限 */
export type InterviewVia = 'first' | 'home' | 'deadline'

export type Scene =
  | { type: 'intro'; page: number }
  | { type: 'cat'; cat: CatId; turns: Turn[]; showing: 'cue' | 'result'; night: boolean }
  | { type: 'interview'; applicant: ApplicantId; step: 'form' | 'ask' | 'think' | 'decide'; via: InterviewVia }
  | { type: 'sendoff'; applicant: ApplicantId; via: InterviewVia; mode: 'trial' | 'foster'; cat: CatId; conditions: TopicId[] }
  /** 相手の家を整える。visit は、知らせの後に夜訪ねた時。tries は、置き直した回数 */
  | { type: 'arrange'; trial: number; step: 'place' | 'day'; part: number; tries: number; layout: Layout; visit: boolean; vet: boolean }
  | { type: 'report'; trial: number; n: 1 | 2; stage: 'first' | 'afterVet'; notEating: boolean }
  | { type: 'formal'; trial: number }
  | { type: 'return'; trial: number }
  | { type: 'deadline'; applicant: ApplicantId }
  | { type: 'retest' }
  | { type: 'neighbor' }
  | { type: 'surgery' }
  | { type: 'rescue' }
  | { type: 'tabby' }
  | { type: 'preview' }
  | { type: 'payment' }
  | { type: 'self'; cat: CatId; answers: number[] }
  | { type: 'notice'; title: string; lines: string[] }
  | { type: 'letters'; index: number }
  | { type: 'ending' }
  | { type: 'album' }
  | LaterScene

export interface GameState {
  version: 3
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
  /** キジトラの知らせへの返し */
  tabby: number | null
  selfAnswers: number[] | null
  opened: boolean | null
  /** 店の物の置き場所。結果には関係しない */
  decor: Decor
  /** 第2章から後。始まるまでは null */
  later: Later | null
}

export type Action =
  | { type: 'next' }
  | { type: 'care'; act: CareAct }
  | { type: 'ask'; topic: TopicId }
  | { type: 'step'; step: 'ask' | 'think' | 'decide' }
  | { type: 'pair'; cat: CatId; card: CardId; topic: TopicId }
  | { type: 'propose'; mode: 'trial' | 'foster'; cat: CatId; conditions: TopicId[] }
  | { type: 'back' }
  | { type: 'item'; item: ItemId }
  | { type: 'put'; goods: GoodsId; spot: SpotId | null }
  | { type: 'redo' }
  | { type: 'hold' }
  | { type: 'decline'; reason: number }
  | { type: 'lapse' }
  | { type: 'advice'; kind: 'watch' | 'condition' | 'vet' | 'pickup' }
  | { type: 'retest'; yes: boolean }
  | { type: 'rescue'; choice: RescueChoice }
  | { type: 'tabby'; index: number }
  | Exclude<LaterAction, { type: 'next' }>
  | { type: 'decorate'; item: FurnitureId; cell: number }
  | { type: 'advanceDay' }
  | { type: 'night'; cat: CatId }
  | { type: 'reply'; applicant: ApplicantId }
  | { type: 'startSelf'; cat: CatId }
  | { type: 'selfAnswer'; index: number }
