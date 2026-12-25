import { APPLICANTS } from '../data/applicants.ts'
import { CAT_IDS } from '../data/cats.ts'
import { arrived, cellAt, CELLS, FURNITURE, type FurnitureId } from '../data/furniture.ts'
import { MUTTERS, SHOP_STAGES } from '../data/texts.ts'
import { MOMENTS } from '../data/moments.ts'
import { FAMILIAR, FAMILIAR_REACTIONS, HABIT_REACTIONS, type Reaction } from '../data/reactions.ts'
import { CASE_IDS, type CaseId } from '../data/town.ts'
import { NEWCOMER_IDS, type Guest, type Newcomer, type Resident, type Room } from '../data/chapters.ts'
import { kinOn } from '../game/town.ts'
import { guestsOf, homes, inRoom, kinGuests, isCafe, isElder, openDay, staying, talk, week } from '../game/chapters.ts'
import type { ApplicantId, CatId } from '../data/types.ts'
import { currentMoment, reportView, trialById, trialRemaining, type CatScene } from '../game/engine.ts'
import { letterFor, letterTargets } from '../game/letters.ts'
import { goodsAt, dayOf, nestOf } from '../game/arrange.ts'
import { type GoodsId, type Layout, type SpotId } from '../data/rooms.ts'
import type { Look } from './CatArt.tsx'
import type { GameState, Trial } from '../game/state.ts'

/** 地面の座標 (x, y) と高さ z を、斜め上から見た画面の座標にする */
export const iso = (x: number, y: number, z = 0): [number, number] => [(x - y) * 0.866, (x + y) * 0.5 - z]

export type Spot = { kind: 'cat'; id: CatId } | { kind: 'house'; id: ApplicantId } | { kind: 'shop' } | { kind: 'decor'; held: FurnitureId | null; last: FurnitureId | null }
export type PersonId = 'miura1' | 'miura2' | 'miura3' | 'saeki' | 'mizuno' | 'noda1' | 'noda2' | 'kataoka1' | 'kataoka2' | 'neighbor' | 'friend' | 'guest1' | 'guest2' | 'takada' | 'sakaki' | 'mori' | 'yamaguchi' | 'ogawa1' | 'ogawa2' | 'hayashi' | 'nakano'
export type MarkIcon = 'letter' | 'phone' | 'coin' | 'home' | 'cloud'

export interface PlacedCat extends Reaction { cat: CatId; at: [number, number, number]; size: number; stamp: string; roam: boolean }
export interface PlacedNew { cat: Look; at: [number, number, number]; mood: Reaction['mood']; size: number }
export interface PlacedPerson { who: PersonId; at: [number, number]; talk: boolean }
export interface View {
  /** 見せたい範囲：中心と幅と高さ */
  box: [number, number, number, number]
  cats: PlacedCat[]
  people: PlacedPerson[]
  /** 第2章から後に来た猫。部屋にいる猫と、店に出ている猫 */
  newcomers: PlacedNew[]
  /** 町にいる、飼い主のいない猫 */
  strays: { cat: 'kiji' | 'sora'; at: [number, number]; mood: Reaction['mood'] }[]
  /** 猫の部屋の仕切りを描くか */
  rooms: boolean
  cafe: boolean
  /** 保護依頼のキジトラ。店の猫ではないので、触れても何も起きない */
  kiji: { at: P3; mood: Reaction['mood']; size: number } | null
  /** 屋根を外して中を見せる家 */
  open: ApplicantId | null
  /** 開いている家に置いてある物。placing は、置く場所を選べる時 */
  goods: Layout
  placing: boolean
  time: 'day' | 'evening' | 'night'
  mark: { icon: MarkIcon; at: [number, number] } | null
  /** 頭の上の吹き出し。言葉か、思い浮かべている猫 */
  says: { text?: string; cat?: CatId; at: [number, number] }[]
  labels: boolean
  dream: boolean
  carrier: boolean
}

export const HOUSE = 56
/** 家のいちばん奥の角。base は部屋の床の高さ */
export const LOTS: Record<ApplicantId, { x: number; y: number; base: number }> = {
  miura: { x: -148, y: 4, base: 0 },
  saeki: { x: -148, y: -148, base: 50 },
  noda: { x: 4, y: -148, base: 0 },
  mizuno: { x: 126, y: 250, base: 0 },
  kataoka: { x: 250, y: 126, base: 0 },
}
const FAMILY: Record<ApplicantId, PersonId[]> = {
  miura: ['miura1', 'miura2', 'miura3'], saeki: ['saeki'], mizuno: ['mizuno'], noda: ['noda1', 'noda2'], kataoka: ['kataoka1', 'kataoka2'],
}

/** 家の中の、物を置く所 */
export const SPOT_AT: Record<SpotId, [number, number]> = { door: [48, 14], path: [47, 41], rug: [29, 38], window: [9, 29], corner: [12, 10] }
/** 物に乗る、入る、そばに座る時の、猫のずれ */
const ON: Record<GoodsId, [number, number, number]> = { fence: [-14, 2, 0], den: [3, 11, 0], bed: [0, 1, 2], tower: [0, 0, 20], bowl: [-6, 7, 0] }

const SIZE = 0.34
type P3 = [number, number, number]
const IDLE: Record<CatId, P3> = { sumi: [15, 42, 34], kohaku: [62, 82, 0], mugi: [118, 78, 0] }
const REST: Record<CatId, P3> = { sumi: [15, 28, 34], kohaku: [54, 82, 0], mugi: [156, 66, 0] }
const PROPS: Record<Reaction['prop'], P3> = {
  room: [94, 62, 0], door: [122, 30, 0], shelf: [15, 52, 34], under: [20, 40, 0], bowl: [130, 78, 0], cord: [90, 84, 0], mugi: [84, 84, 0], blanket: [100, 72, 0],
}

const cam = (at: [number, number], w: number, h: number, up = 0): View['box'] => [at[0], at[1] - up, w, h]
const OVERVIEW: View['box'] = [0, 32, 380, 536]
const LIVING = cam(iso(88, 56), 262, 176, 22)
const SHOP = cam(iso(85, 141), 236, 158, 18)
const houseCam = (a: ApplicantId) => cam(iso(LOTS[a].x + HOUSE / 2, LOTS[a].y + HOUSE / 2, LOTS[a].base), 128, 120, 21)

const still = (mood: Reaction['mood'], prop: Reaction['prop'] = 'room'): Reaction => ({ mood, gesture: 'still', prop })

/** 猫と過ごす場面で、今の猫の姿 */
export function catPose(s: GameState, scene: CatScene): Reaction {
  const last = scene.turns.at(-1)
  if (scene.showing === 'cue' || !last) {
    const at = currentMoment(s, scene)
    return at === null ? FAMILIAR[scene.cat] : MOMENTS[scene.cat][at].pose
  }
  if (last.moment === null) return FAMILIAR_REACTIONS[scene.cat][last.act]
  return last.hit ? HABIT_REACTIONS[scene.cat][last.act] : MOMENTS[scene.cat][last.moment].miss
}

/** 店の準備がどこまで進んだか（0〜3） */
export const shopStage = (day: number): number => SHOP_STAGES.filter((x) => x.day <= day).length - 1

export function houseStatus(s: GameState, a: ApplicantId): { text: string; trial: Trial | null } {
  const trial = s.trials.find((x) => x.applicant === a && x.status !== 'returned') ?? null
  const text = trial ? { active: 'トライアル中', foster: '預かり中', formal: '家族になった', returned: '' }[trial.status]
    : s.rescue === a ? '預かり中' : s.interviews[a].status === 'held' ? '返事を待っている' : ''
  return { text, trial }
}

export function viewOf(s: GameState, ui: { title?: boolean; spot?: Spot | null; imagined?: CatId | null } = {}): View {
  const home = CAT_IDS.filter((c) => s.places[c] === 'home' || s.places[c] === 'self')
  const tabbyHome = s.rescue === 'noda' || s.rescue === 'kataoka' ? s.rescue : null
  const base: View = { newcomers: [], strays: [], rooms: false, cafe: false, kiji: s.rescue === 'accept' ? { at: [42, 62, 0], mood: s.tabby === null ? 'wary' : 'relaxed', size: 0.3 } : null, box: LIVING, cats: [], people: [], open: null, goods: {}, placing: false, time: 'day', mark: null, says: [], labels: false, dream: false, carrier: false }
  const put = (cat: CatId, r: Reaction, at: P3, stamp = '', size = SIZE): PlacedCat => ({ cat, ...r, at, size, stamp, roam: false })
  const feature = (cat: CatId, r: Reaction, stamp = '') => put(cat, r, PROPS[r.prop], stamp)
  const resting = (except: CatId[] = []) => home.filter((c) => !except.includes(c)).map((c) => put(c, still('relaxed'), REST[c]))
  const idle = (roam: boolean) => home.map((c): PlacedCat => ({ ...put(c, still(c === 'sumi' ? 'relaxed' : 'normal'), IDLE[c]), roam: roam && c !== 'sumi' }))
  // お気に入りの物がある所へ、猫が来る
  const visit = (f: FurnitureId, c: PlacedCat): PlacedCat => {
    const [x, y] = cellAt(s.decor[f])
    return { ...c, at: [x, y + 1, f === 'tower' ? 31 : f === 'cushion' ? 3 : 2], mood: f === 'cushion' ? 'normal' : 'relaxed', roam: false, size: f === 'box' ? 0.27 : 0.3 }
  }
  const favorite = (c: CatId) => arrived(s.day).find((f) => FURNITURE[f].fan === c)
  const free = Array.from({ length: CELLS }, (_, i) => i).filter((i) => !Object.values(s.decor).includes(i))
  const layoutOf = (a: ApplicantId): Layout => s.trials.find((t) => t.applicant === a && t.status !== 'returned')?.layout ?? {}
  const inside = (a: ApplicantId, cats: CatId[], r: Reaction, on?: { spot: SpotId; goods: GoodsId | null } | null): PlacedCat[] => cats.map((c, i) => {
    const { x, y, base: z } = LOTS[a]
    const shift = (i - (cats.length - 1) / 2) * 20
    const layout = layoutOf(a)
    // 気に入った所があればそこに、なければ空いている所にいる
    const nest = on === undefined ? nestOf(a, c, layout) : on
    const [gx, gy] = nest ? SPOT_AT[nest.spot] : Object.keys(layout).length ? SPOT_AT[(['rug', 'path', 'window'] as const).find((q) => !goodsAt(layout, q)) ?? 'rug'] : [31, 31]
    // 柵のそばでは、部屋の内側に座る
    const [ox, oy, oz] = !nest?.goods ? [0, 0, 0] : nest.goods === 'fence' && (nest.spot === 'window' || nest.spot === 'corner') ? [14, 2, 0] : ON[nest.goods]
    return put(c, r, [x + gx + ox + shift, y + gy + oy - shift, z + (cats.length > 1 && nest?.goods === 'tower' && i > 0 ? 0 : oz)], '', 0.26)
  })
  const visitors = (a: ApplicantId, talk: boolean): PlacedPerson[] => {
    const spots: [number, number][] = [[98, 30], [144, 36], [122, 68]]
    return FAMILY[a].map((who, i) => ({ who, at: spots[i], talk: talk && i === 0 }))
  }
  const atHouse = (a: ApplicantId, cats: CatId[], r: Reaction): View => ({ ...base, box: houseCam(a), open: a, goods: layoutOf(a), cats: [...idle(false), ...inside(a, cats, r)], ...(tabbyHome === a ? { kiji: { at: [LOTS[a].x + 31, LOTS[a].y + 31, LOTS[a].base], mood: 'normal' as const, size: 0.26 } } : {}) })
  const above = (a: ApplicantId, h: number): [number, number] => iso(LOTS[a].x + HOUSE / 2, LOTS[a].y + HOUSE / 2, LOTS[a].base + h)

  const scene = s.scene
  // 表紙には、遊んでくれた人の家の二匹もいる
  if (ui.title) return { ...base, box: OVERVIEW, cats: idle(true), newcomers: [{ cat: 'gin', at: [126, 30, 0], mood: 'normal', size: 0.3 }, { cat: 'chacha', at: [156, 66, 2], mood: 'relaxed', size: 0.3 }] }

  if (!scene) {
    const cats = idle(true).map((c) => { const f = favorite(c.cat); return f && (s.day + CAT_IDS.indexOf(c.cat)) % 2 === 0 ? visit(f, c) : c })
    const v: View = { ...base, box: OVERVIEW, cats, labels: true }
    const spot = ui.spot
    if (!spot) return v
    if (spot.kind === 'decor') return { ...v, box: SHOP, labels: false, cats: idle(false).map((c) => (spot.last && spot.held === null && favorite(c.cat) === spot.last ? visit(spot.last, c) : c)) }
    if (spot.kind === 'shop') return { ...v, box: SHOP, labels: false }
    if (spot.kind === 'cat') return { ...v, box: cam(iso(...(cats.find((c) => c.cat === spot.id)?.at ?? IDLE[spot.id])), 190, 130, 16), labels: false }
    const { trial } = houseStatus(s, spot.id)
    if (spot.id === tabbyHome) return { ...v, ...atHouse(tabbyHome, [], still('normal')), cats: v.cats }
    return trial ? { ...v, ...atHouse(spot.id, trial.cats, still('normal')), cats: [...v.cats, ...inside(spot.id, trial.cats, still('normal'))] }
      : { ...v, box: cam(above(spot.id, 0), 170, 140, 20), labels: false }
  }

  if (scene.type === 'later' || (scene.type === 'album' && s.later)) return laterView(s, base, free, home, put)

  switch (scene.type) {
    case 'intro': return { ...base, box: scene.page === 0 ? [0, -20, 460, 420] : scene.page === 1 ? SHOP : LIVING, time: scene.page === 0 ? 'evening' : 'day', cats: idle(false) }

    case 'cat': {
      const r = catPose(s, scene)
      const last = scene.turns.at(-1)
      const stamp = `${scene.turns.length}${scene.showing}`
      const alone = r.prop === 'mugi' && scene.showing === 'result' && last?.withoutMugi
      const cat = feature(scene.cat, alone ? { ...r, prop: 'blanket' } : r, stamp)
      const withMugi = r.prop === 'mugi' && !alone
      const [x, y] = iso(...cat.at)
      return {
        ...base, time: scene.night ? 'night' : 'day', box: cam([x, y], withMugi ? 170 : 148, 104, 20),
        cats: [...resting(withMugi ? [scene.cat, 'mugi'] : [scene.cat]), ...(withMugi ? [put('mugi', still('asleep'), [105, 63, 0])] : []), cat],
      }
    }

    case 'interview': {
      const a = scene.applicant
      if (scene.step === 'think' && ui.imagined) return { ...atHouse(a, [ui.imagined], still('normal')), dream: true, mark: { icon: 'cloud', at: above(a, 48) } }
      const wish = APPLICANTS[a].wish
      const here = s.places[wish] === 'home'
      return {
        ...base, people: visitors(a, scene.step === 'ask'), says: [scene.step === 'ask' ? { text: s.interviews[a].asked.length ? MUTTERS.answered : MUTTERS.ask, at: iso(98, 30, 61) } : { cat: wish, at: iso(98, 30, 61) }],
        cats: [...resting(here ? [wish] : []), ...(here ? [put(wish, still(wish === 'sumi' ? 'wary' : 'normal'), [78, 66, 0])] : [])],
      }
    }

    case 'sendoff': return { ...base, people: visitors(scene.applicant, false), carrier: true, cats: [...resting([scene.cat]), put(scene.cat, still('normal'), [72, 58, 0])] }

    case 'arrange': {
      const t = trialById(s, scene.trial)
      const a = t.applicant
      const v = { ...atHouse(a, [], still('normal')), goods: scene.layout, placing: scene.step === 'place' }
      const { x, y, base: z } = LOTS[a]
      if (scene.step === 'place') {
        // 置く間、猫はキャリーのそばで見ている
        return { ...v, cats: [...idle(false), ...t.cats.map((c, i) => put(c, still('wary'), [x + 52 + i * 12, y + 60 - i * 26, i ? 0 : z], '', 0.24))] }
      }
      const m = dayOf(a, t.cats[0], scene.layout)[scene.part]
      const mood: Reaction['mood'] = !m.calm ? 'wary' : m.part === 'night' && m.goods ? 'asleep' : m.part === 'morning' ? 'normal' : 'relaxed'
      return { ...v, time: m.part === 'night' ? 'night' : 'day', cats: [...idle(false), ...inside(a, t.cats, still(mood), m.spot ? { spot: m.spot, goods: m.goods } : { spot: (['rug', 'path', 'window'] as const).find((q) => !goodsAt(scene.layout, q)) ?? 'rug', goods: null })] }
    }

    case 'report': {
      const { trial, concern } = reportView(s, scene)
      const mood = scene.n === 2 ? (concern ? 'normal' : 'relaxed') : scene.stage === 'afterVet' ? 'normal' : 'wary'
      return { ...atHouse(trial.applicant, trial.cats, still(mood)), mark: { icon: 'letter', at: above(trial.applicant, 48) } }
    }

    case 'formal': {
      const t = trialById(s, scene.trial)
      const { x, y } = LOTS[t.applicant]
      const spots: [number, number][] = [[HOUSE + 12, 28], [HOUSE + 6, -10], [20, HOUSE + 18]]
      return {
        ...atHouse(t.applicant, t.cats, still('relaxed')), box: cam(iso(x + 40, y + 34, LOTS[t.applicant].base * 0.6), 156, 124, 12), mark: { icon: 'home', at: above(t.applicant, 48) }, says: [{ text: MUTTERS.formal, at: iso(x + spots[0][0], y + spots[0][1], 61) }],
        people: FAMILY[t.applicant].map((who, i) => ({ who, at: [x + spots[i][0], y + spots[i][1]], talk: i === 0 })),
      }
    }

    case 'return': {
      const cats = trialById(s, scene.trial).cats
      return { ...base, carrier: true, cats: [...resting(cats), ...cats.map((c, i) => put(c, still('relaxed', 'blanket'), [96 - i * 30, 62 + i * 30, 0]))] }
    }

    case 'deadline': return { ...base, box: cam(above(scene.applicant, 0), 170, 140, 20), cats: idle(false), mark: { icon: 'phone', at: above(scene.applicant, 74) } }
    case 'neighbor': return { ...base, time: 'evening', box: cam(iso(122, 34), 180, 124, 30), people: [{ who: 'neighbor', at: [128, 24], talk: true }], says: [{ text: MUTTERS.neighbor, at: iso(128, 24, 61) }], cats: resting() }
    case 'retest': return { ...base, carrier: true, cats: [...resting(['sumi']), feature('sumi', still('normal'))] }
    case 'surgery': return { ...base, time: 'night', box: cam(iso(...PROPS.blanket), 160, 108, 16), cats: [...resting(['kohaku']), feature('kohaku', still('asleep', 'blanket'))] }
    case 'rescue': return { ...base, box: cam(iso(58, 18), 180, 120, 24), mark: { icon: 'phone', at: iso(62, 14, 58) }, cats: resting() }
    case 'tabby': return tabbyHome ? { ...atHouse(tabbyHome, [], still('normal')), mark: { icon: 'letter', at: above(tabbyHome, 48) } }
      : { ...base, cats: resting(), ...(base.kiji ? { box: cam(iso(...base.kiji.at), 170, 120, 16) } : { box: cam(iso(58, 18), 180, 120, 24), mark: { icon: 'letter' as const, at: iso(62, 14, 58) } }) }
    case 'preview': return { ...base, box: SHOP, people: [{ who: 'neighbor', at: cellAt(free[0]), talk: true }, { who: 'guest1', at: cellAt(free[1]), talk: false }, { who: 'guest2', at: cellAt(free[2]), talk: false }],
      cats: idle(false).map((c) => (s.places[c.cat] === 'home' ? visit(favorite(c.cat)!, c) : c)) }
    case 'payment': return { ...base, box: cam(iso(58, 18), 180, 120, 24), mark: { icon: 'coin', at: iso(62, 14, 58) }, cats: resting() }
    case 'self': return { ...base, people: [{ who: 'friend', at: [124, 42], talk: true }], cats: [...resting([scene.cat]), put(scene.cat, still('normal'), [80, 64, 0])] }

    case 'letters': {
      const l = letterFor(s, letterTargets(s)[scene.index])
      const settled = l.trial.status === 'formal' && trialRemaining(s, l.trial).count === 0
      return { ...atHouse(l.trial.applicant, l.trial.cats, still(settled ? 'asleep' : 'relaxed')), mark: { icon: 'letter', at: above(l.trial.applicant, 48) } }
    }

    case 'ending': return s.opened
      ? { ...base, box: SHOP, people: [{ who: 'guest1', at: cellAt(free[0]), talk: false }, { who: 'guest2', at: cellAt(free[1]), talk: false }], says: [{ text: MUTTERS.guest, at: iso(...cellAt(free[0]), 61) }],
        cats: idle(false).map((c) => (c.cat === 'mugi' && s.places.mugi === 'home' ? { ...c, at: [...cellAt(free[3]), 0] } : c)) }
      : { ...base, time: 'evening', cats: idle(false) }
    case 'album': return { ...base, box: OVERVIEW, time: 'night', labels: true, cats: home.map((c) => put(c, still('asleep'), REST[c])) }
    default: return { ...base, cats: resting() }
  }
}

const ROOM_SPOTS: Record<Room, P3[]> = { sunny: [[46, 50, 0], [46, 92, 0]], wide: [[88, 48, 0], [88, 92, 0]], small: [[143, 66, 0]] }
const SHELF_SPOTS: P3[] = [[15, 24, 34], [15, 44, 34], [15, 64, 34], [15, 82, 34]]
const GUEST_LOOKS: Record<Guest, PersonId[]> = { yamaguchi: ['yamaguchi'], ogawa: ['ogawa1', 'ogawa2'], hayashi: ['hayashi'], sakaki: ['sakaki'], nakano: ['nakano'] }
/** 相談のある場所。家の壁に隠れない所にする */
const CASE_SPOTS: Record<CaseId, { at: [number, number]; who: PersonId; strays: [number, number][] }> = {
  many: { at: [122, -84], who: 'takada', strays: [[96, -90], [146, -78], [158, -94]] },
  park: { at: [-84, 128], who: 'sakaki', strays: [[-82, 108], [-72, 150], [-106, 144], [-120, 162]] },
  lease: { at: [214, 60], who: 'mori', strays: [] },
  lost: { at: [52, 214], who: 'neighbor', strays: [[28, 220]] },
}

/** 第2章と第3章。先に来た猫は棚の上に、新しい猫は部屋か店にいる */
function laterView(s: GameState, plain: View, free: number[], home: CatId[], put: (c: CatId, r: Reaction, at: P3, stamp?: string, size?: number) => PlacedCat): View {
  const l = s.later!
  const scene = s.scene!
  const step = scene.type === 'later' ? scene.step : 'album'
  const index = scene.type === 'later' ? scene.index : 0
  const cafe = step === 'album' || isCafe(step)
  const night = step === 'album'
  const shown = step === 'reply' ? l.guests[guestsOf(l)[index]] : undefined
  // 相談が落ち着いた所では、外の猫が少なくなる
  const strays: View['strays'] = !l.town ? [] : CASE_IDS.flatMap((id) => { const all = CASE_SPOTS[id].strays; const d = l.town!.cases[id].done; return (d === 'deep' ? (id === 'park' ? all.slice(0, 2) : []) : all).map((at, i) => ({ cat: i % 2 ? 'sora' as const : 'kiji' as const, at, mood: d === 'deep' ? 'relaxed' as const : 'normal' as const })) })
  // 棚の上に残っている猫。家が決まった猫と、今紹介している猫は除く
  const upstairs = home.filter((c) => c !== shown && !homes(l).some((h) => h.cat === c))
  const base: View = {
    ...plain, rooms: true, cafe, box: LIVING, cats: upstairs.map((c, i) => put(c, still('relaxed'), SHELF_SPOTS[i], '', 0.26)),
    kiji: l.elders.includes('kiji') && shown !== 'kiji' && staying(l).includes('kiji') ? { at: SHELF_SPOTS[upstairs.length], mood: 'relaxed', size: 0.25 } : null,
  }
  const notes = step === 'week1' || step === 'week2' ? week(l) : step === 'open' ? openDay(l) : []
  const mood = (cat: Newcomer): Reaction['mood'] => { const n = notes.find((x) => x.cat === cat); return night ? 'asleep' : n ? (n.calm ? 'relaxed' : 'wary') : 'normal' }
  const settled = homes(l).map((h) => h.cat)
  const resting = (out: Resident[] = []): PlacedNew[] => (Object.keys(ROOM_SPOTS) as Room[]).flatMap((r) =>
    inRoom(l, r).map((cat, i) => ({ cat, at: ROOM_SPOTS[r][i], mood: mood(cat), size: 0.29 }))).filter((c) => !out.includes(c.cat) && !settled.includes(c.cat))
  const kinAt = (id: CaseId): PlacedPerson[] => { const k = l.town && kinOn(l.town, id); return k ? FAMILY[k.who].slice(0, 2).map((who, i) => ({ who, at: [CASE_SPOTS[id].at[0] - 20 - i * 15, CASE_SPOTS[id].at[1] + 22 + i * 15], talk: false })) : [] }
  const seat = (i: number): P3 => [...cellAt(free[i % free.length]), 0]
  const guests = (talkers: PersonId[]): PlacedPerson[] => talkers.map((who, i) => ({ who, at: cellAt(free[i]), talk: i === 0 }))

  switch (step) {
    case 'meet': {
      const at: P3 = [92, 66, 0]
      return { ...base, carrier: true, box: cam(iso(...at), 150, 108, 18), newcomers: [{ cat: NEWCOMER_IDS[index], at, mood: index === 0 ? 'wary' : 'normal', size: SIZE }] }
    }
    case 'town': case 'townend': return { ...base, box: OVERVIEW, strays, newcomers: resting(), people: CASE_IDS.filter((id) => l.town!.cases[id].done === null || step === 'townend').map((id) => ({ who: CASE_SPOTS[id].who, at: CASE_SPOTS[id].at, talk: false })) }
    case 'case': {
      const id = CASE_IDS[index]
      const spot = CASE_SPOTS[id]
      return { ...base, box: cam(iso(...spot.at), 170, 140, 36), strays, newcomers: resting(), people: [{ who: spot.who, at: spot.at, talk: !l.town!.cases[id].done }, ...kinAt(id)], ...(l.town!.cases[id].looked || l.town!.cases[id].rushed || l.town!.cases[id].done ? {} : { mark: { icon: 'phone' as const, at: iso(...spot.at, 78) } }) }
    }
    case 'bridge': return { ...base, box: cam(iso(122, 34), 190, 130, 30), people: [{ who: 'neighbor', at: [128, 20], talk: true }], newcomers: resting().filter((c) => c.at[0] < 116) }
    case 'autumn': case 'rules': return { ...base, box: SHOP, newcomers: resting() }
    case 'floor': case 'open': {
      const people = step === 'open' ? guests([...kinGuests(l).map((a) => FAMILY[a][0]), 'guest1' as const, 'guest2' as const].slice(0, 2)) : []
      return { ...base, box: SHOP, people, newcomers: [...resting(l.floor), ...l.floor.map((cat, i) => ({ cat, at: seat(i + 2), mood: mood(cat), size: 0.29 }))] }
    }
    case 'guest': case 'reply': {
      const guest = guestsOf(l)[index]
      const out = shown && shown !== 'none' ? shown : null
      const near = GUEST_LOOKS[guest].length
      return { ...base, box: SHOP, people: guests(GUEST_LOOKS[guest]), newcomers: [...resting(out ? [out] : []), ...(out ? [{ cat: out, at: seat(near), mood: talk(l, guest, out).after ? 'relaxed' as const : 'normal' as const, size: SIZE }] : [])] }
    }
    case 'finale': return { ...base, box: SHOP, time: 'evening', people: guests(['guest1']), newcomers: staying(l).filter((c) => !isElder(c)).map((cat, i) => ({ cat, at: seat(i + 1), mood: 'relaxed', size: 0.29 })) }
    case 'album': return { ...base, box: OVERVIEW, time: 'night', labels: true, strays, newcomers: resting() }
    default: return { ...base, newcomers: resting() }
  }
}
