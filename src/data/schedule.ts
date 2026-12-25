import type { ApplicantId, CatId } from './types.ts'

export type FixedEvent =
  | { type: 'intro' }
  | { type: 'cat'; cat: CatId }
  | { type: 'interview'; applicant: ApplicantId }
  | { type: 'retest' }
  | { type: 'neighbor' }
  | { type: 'surgery' }
  | { type: 'rescue' }
  | { type: 'tabby' }
  | { type: 'preview' }
  | { type: 'payment' }

export const SCHEDULE: { day: number; events: FixedEvent[] }[] = [
  { day: 1, events: [{ type: 'intro' }, { type: 'cat', cat: 'mugi' }] },
  { day: 2, events: [{ type: 'interview', applicant: 'miura' }] },
  { day: 4, events: [{ type: 'cat', cat: 'kohaku' }] },
  { day: 5, events: [{ type: 'interview', applicant: 'saeki' }] },
  { day: 8, events: [{ type: 'cat', cat: 'sumi' }, { type: 'retest' }] },
  { day: 9, events: [{ type: 'neighbor' }] },
  { day: 10, events: [{ type: 'interview', applicant: 'mizuno' }] },
  { day: 12, events: [{ type: 'surgery' }] },
  { day: 14, events: [{ type: 'interview', applicant: 'noda' }] },
  { day: 18, events: [{ type: 'interview', applicant: 'kataoka' }] },
  { day: 20, events: [{ type: 'rescue' }] },
  { day: 24, events: [{ type: 'tabby' }] },
  { day: 27, events: [{ type: 'preview' }] },
  { day: 30, events: [{ type: 'payment' }] },
]

const dayOf = (type: FixedEvent['type']): number => SCHEDULE.find((d) => d.events.some((e) => e.type === type))!.day
export const RETEST_DAY = dayOf('retest')
export const RESCUE_DAY = dayOf('rescue')
export const PREVIEW_DAY = dayOf('preview')

export const DAYS = {
  report1: 3,
  report2: 7,
  formal: 10,
  hold: 7,
  selfAdoptFrom: 8,
  payment: 30,
} as const

export const LIMITS = { questions: 3, conditions: 2, careTurns: 3, tries: 3, nights: 2, capacity: 3 } as const
